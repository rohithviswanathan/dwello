import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_FORMATS = new Set(["jpg", "jpeg", "png", "webp"]);

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const PROPERTY_IMAGES_FOLDER = "dwello/properties";

export interface PropertyImageUploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  publicId: string;
  signature: string;
  uploadUrl: string;
}

export interface VerifiedCloudinaryImage {
  publicId: string;
  url: string;
  width: number;
  height: number;
  bytes: number;
  format: string;
}

export const createPropertyImageUploadSignature = (
  propertyId: string,
): PropertyImageUploadSignature => {
  const config = cloudinary.config();

  if (!config.cloud_name || !config.api_key || !config.api_secret) {
    throw new Error("Cloudinary is not configured correctly.");
  }

  const timestamp = Math.floor(Date.now() / 1000);

  // The server generates the ID. The client cannot choose its upload path.
  const publicId = `${PROPERTY_IMAGES_FOLDER}/${propertyId}/${randomUUID()}`;

  const signedParams = {
    timestamp,
    public_id: publicId,
    overwrite: false,
  };

  const signature = cloudinary.utils.api_sign_request(
    signedParams,
    config.api_secret,
  );

  return {
    cloudName: config.cloud_name,
    apiKey: config.api_key,
    timestamp,
    publicId,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloud_name}/image/upload`,
  };
};

export const verifyPropertyCloudinaryImage = async (
  publicId: string,
  propertyId: string,
): Promise<VerifiedCloudinaryImage> => {
  const expectedPrefix = `${PROPERTY_IMAGES_FOLDER}/${propertyId}/`;

  if (
    !publicId.startsWith(expectedPrefix) ||
    publicId.length <= expectedPrefix.length
  ) {
    throw new Error("Invalid property image reference.");
  }

  // Retrieve authoritative asset metadata from Cloudinary.
  const asset = (await cloudinary.api.resource(publicId, {
    resource_type: "image",
    type: "upload",
  })) as {
    public_id: string;
    secure_url: string;
    format: string;
    width: number;
    height: number;
    bytes: number;
  };

  if (asset.public_id !== publicId) {
    throw new Error("Cloudinary asset verification failed.");
  }

  if (!ALLOWED_FORMATS.has(asset.format.toLowerCase())) {
    throw new Error("Only JPEG, PNG and WebP images are allowed.");
  }

  if (
    !Number.isFinite(asset.bytes) ||
    asset.bytes <= 0 ||
    asset.bytes > MAX_FILE_SIZE
  ) {
    throw new Error("Image size must not exceed 10 MB.");
  }

  if (
    !Number.isFinite(asset.width) ||
    !Number.isFinite(asset.height) ||
    asset.width <= 0 ||
    asset.height <= 0
  ) {
    throw new Error("Invalid image dimensions.");
  }

  // Only download from Cloudinary's trusted delivery domain.
  const imageUrl = new URL(asset.secure_url);

  if (
    imageUrl.protocol !== "https:" ||
    imageUrl.hostname !== "res.cloudinary.com"
  ) {
    throw new Error("Invalid Cloudinary image URL.");
  }

  const response = await fetch(imageUrl);

  if (!response.ok) {
    throw new Error("Unable to verify the uploaded image.");
  }

  const declaredLength = Number(response.headers.get("content-length"));

  if (declaredLength > MAX_FILE_SIZE) {
    throw new Error("Image size must not exceed 10 MB.");
  }

  const buffer = Buffer.from(await response.arrayBuffer());

  if (buffer.length === 0 || buffer.length > MAX_FILE_SIZE) {
    throw new Error("Invalid image size.");
  }

  // Check the actual file signature, not the browser-provided MIME type.
  const { fileTypeFromBuffer } = await import("file-type");
  const detectedType = await fileTypeFromBuffer(buffer);

  if (!detectedType || !ALLOWED_MIME_TYPES.has(detectedType.mime)) {
    throw new Error(
      "The uploaded file is not a valid JPEG, PNG or WebP image.",
    );
  }

  return {
    publicId: asset.public_id,
    url: asset.secure_url,
    width: asset.width,
    height: asset.height,
    bytes: buffer.length,
    format: asset.format,
  };
};

export const deleteDirectUploadedPropertyImage = async (
  publicId: string,
): Promise<boolean> => {
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });

  return result.result === "ok";
};
