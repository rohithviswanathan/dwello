import type { Response, NextFunction } from "express";

import { prisma } from "../lib/prisma";
import type { AuthenticatedRequest } from "../middleware/auth.middleware";

import {
  createPropertyImageUploadSignature,
  verifyPropertyCloudinaryImage,
  deleteDirectUploadedPropertyImage,
} from "../services/cloudinary-direct-upload.service";

const MAX_IMAGES_PER_PROPERTY = 10;

const getPropertyId = (req: AuthenticatedRequest): string | undefined => {
  const value = req.params.propertyId;
  return Array.isArray(value) ? value[0] : value;
};

const getOwnedProperty = async (propertyId: string, landlordId: string) => {
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: { id: true, landlordId: true },
  });

  if (!property) {
    return { error: "not_found" as const };
  }

  if (property.landlordId !== landlordId) {
    return { error: "forbidden" as const };
  }

  return { property };
};

export const createPropertyImageSignaturesController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const propertyId = getPropertyId(req);
    const landlordId = req.user?.id;
    const count = req.body?.count;

    if (!propertyId || !landlordId) {
      res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
      return;
    }

    if (
      !Number.isInteger(count) ||
      count < 1 ||
      count > MAX_IMAGES_PER_PROPERTY
    ) {
      res.status(400).json({
        success: false,
        message: "Select between 1 and 10 images.",
      });
      return;
    }

    const ownership = await getOwnedProperty(propertyId, landlordId);

    if ("error" in ownership) {
      if (ownership.error === "not_found") {
        res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      } else {
        res.status(403).json({
          success: false,
          message: "You are not authorized to manage this property.",
        });
      }

      return;
    }

    const existingCount = await prisma.propertyImage.count({
      where: { propertyId },
    });

    if (existingCount + count > MAX_IMAGES_PER_PROPERTY) {
      res.status(400).json({
        success: false,
        message: `A property can have a maximum of ${MAX_IMAGES_PER_PROPERTY} images.`,
      });
      return;
    }

    const signatures = Array.from({ length: count }, () =>
      createPropertyImageUploadSignature(propertyId),
    );

    res.status(200).json({
      success: true,
      data: signatures,
    });
  } catch (error) {
    next(error);
  }
};

export const finalizePropertyImageUploadsController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const verifiedAssets: Awaited<
    ReturnType<typeof verifyPropertyCloudinaryImage>
  >[] = [];

  try {
    const propertyId = getPropertyId(req);
    const landlordId = req.user?.id;
    const publicIds: unknown = req.body?.publicIds;

    if (!propertyId || !landlordId) {
      res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
      return;
    }

    if (
      !Array.isArray(publicIds) ||
      publicIds.length < 1 ||
      publicIds.length > MAX_IMAGES_PER_PROPERTY ||
      !publicIds.every(
        (id): id is string =>
          typeof id === "string" && id.length > 0 && id.length <= 500,
      ) ||
      new Set(publicIds).size !== publicIds.length
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid uploaded image references.",
      });
      return;
    }

    const ownership = await getOwnedProperty(propertyId, landlordId);

    if ("error" in ownership) {
      if (ownership.error === "not_found") {
        res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      } else {
        res.status(403).json({
          success: false,
          message: "You are not authorized to manage this property.",
        });
      }

      return;
    }

    const existingImages = await prisma.propertyImage.findMany({
      where: { propertyId },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        sortOrder: true,
        isPrimary: true,
      },
    });

    if (existingImages.length + publicIds.length > MAX_IMAGES_PER_PROPERTY) {
      res.status(400).json({
        success: false,
        message: `A property can have a maximum of ${MAX_IMAGES_PER_PROPERTY} images.`,
      });
      return;
    }

    const alreadySaved = await prisma.propertyImage.findMany({
      where: {
        propertyId,
        publicId: { in: publicIds },
      },
      select: { publicId: true },
    });

    if (alreadySaved.length > 0) {
      res.status(409).json({
        success: false,
        message: "One or more images have already been added.",
      });
      return;
    }

    const verificationBatchSize = 3;

    for (
      let batchStart = 0;
      batchStart < publicIds.length;
      batchStart += verificationBatchSize
    ) {
      const batchPublicIds = publicIds.slice(
        batchStart,
        batchStart + verificationBatchSize,
      );
      const verificationResults = await Promise.allSettled(
        batchPublicIds.map((publicId) =>
          verifyPropertyCloudinaryImage(publicId, propertyId),
        ),
      );

      verifiedAssets.push(
        ...verificationResults.flatMap((result) =>
          result.status === "fulfilled" ? [result.value] : [],
        ),
      );

      const failedVerification = verificationResults.find(
        (result): result is PromiseRejectedResult =>
          result.status === "rejected",
      );

      if (failedVerification) {
        throw failedVerification.reason;
      }
    }

    const createdImages = await prisma.$transaction(async (tx) => {
      const currentImages = await tx.propertyImage.findMany({
        where: { propertyId },
        orderBy: { sortOrder: "asc" },
        select: {
          sortOrder: true,
          isPrimary: true,
        },
      });

      if (
        currentImages.length + verifiedAssets.length >
        MAX_IMAGES_PER_PROPERTY
      ) {
        throw new Error("PROPERTY_IMAGE_LIMIT_REACHED");
      }

      const nextSortOrder =
        currentImages.length > 0
          ? Math.max(...currentImages.map((image) => image.sortOrder)) + 1
          : 0;

      const hasPrimaryImage = currentImages.some((image) => image.isPrimary);

      await tx.propertyImage.createMany({
        data: verifiedAssets.map((image, index) => ({
          propertyId,
          url: image.url,
          publicId: image.publicId,
          isPrimary: !hasPrimaryImage && index === 0,
          sortOrder: nextSortOrder + index,
        })),
      });

      return tx.propertyImage.findMany({
        where: {
          propertyId,
          publicId: {
            in: verifiedAssets.map((image) => image.publicId),
          },
        },
        orderBy: { sortOrder: "asc" },
      });
    });

    res.status(201).json({
      success: true,
      message: "Property images uploaded successfully.",
      data: createdImages,
    });
  } catch (error) {
    if (verifiedAssets.length > 0) {
      const cleanupResults = await Promise.allSettled(
        verifiedAssets.map((image) =>
          deleteDirectUploadedPropertyImage(image.publicId),
        ),
      );

      cleanupResults.forEach((result) => {
        if (result.status === "rejected") {
          console.error("Failed to clean up Cloudinary asset:", result.reason);
        }
      });
    }

    if (
      error instanceof Error &&
      error.message === "PROPERTY_IMAGE_LIMIT_REACHED"
    ) {
      res.status(409).json({
        success: false,
        message: `A property can have a maximum of ${MAX_IMAGES_PER_PROPERTY} images.`,
      });
      return;
    }

    next(error);
  }
};

export const cleanupDirectPropertyImageUploadsController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const propertyId = getPropertyId(req);
    const landlordId = req.user?.id;
    const publicIds: unknown = req.body?.publicIds;

    if (!propertyId || !landlordId) {
      res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
      return;
    }

    if (
      !Array.isArray(publicIds) ||
      publicIds.length < 1 ||
      publicIds.length > MAX_IMAGES_PER_PROPERTY ||
      !publicIds.every(
        (id): id is string =>
          typeof id === "string" &&
          id.length > 0 &&
          id.length <= 500 &&
          id.startsWith(`dwello/properties/${propertyId}/`),
      ) ||
      new Set(publicIds).size !== publicIds.length
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid uploaded image references.",
      });
      return;
    }

    const ownership = await getOwnedProperty(propertyId, landlordId);

    if ("error" in ownership) {
      if (ownership.error === "not_found") {
        res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      } else {
        res.status(403).json({
          success: false,
          message: "You are not authorized to manage this property.",
        });
      }

      return;
    }

    // Never delete images that have already been saved in the database.
    const savedImages = await prisma.propertyImage.findMany({
      where: {
        propertyId,
        publicId: { in: publicIds },
      },
      select: { publicId: true },
    });

    const savedPublicIds = new Set(savedImages.map((image) => image.publicId));

    const unsavedPublicIds = publicIds.filter(
      (publicId) => !savedPublicIds.has(publicId),
    );

    const results = await Promise.allSettled(
      unsavedPublicIds.map((publicId) =>
        deleteDirectUploadedPropertyImage(publicId),
      ),
    );

    const failedCount = results.filter(
      (result) => result.status === "rejected",
    ).length;

    if (failedCount > 0) {
      console.error(`Failed to clean up ${failedCount} Cloudinary asset(s).`);

      res.status(502).json({
        success: false,
        message: "Some uploaded images could not be cleaned up.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Unfinalized uploaded images cleaned up successfully.",
    });
  } catch (error) {
    next(error);
  }
};
