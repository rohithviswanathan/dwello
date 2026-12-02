import { Router } from "express";

import {
  createProperty,
  getMyProperties,
  getPropertyById,
  updateProperty,
  deleteProperty,
  getPublicProperties,
  publishProperty,
  archiveProperty,
  unarchiveProperty,
  getPropertyImagesController,
  deletePropertyImageController,
  setPrimaryPropertyImageController,
  reorderPropertyImagesController,
} from "../controllers/property.controller";

import {
  createPropertyImageSignaturesController,
  finalizePropertyImageUploadsController,
  cleanupDirectPropertyImageUploadsController,
} from "../controllers/property-image-upload.controller";

import {
  authenticate,
  requireRole,
  optionalAuthenticate,
} from "../middleware/auth.middleware";

import { UserRole } from "../generated/prisma/enums";
import { validateUuidParams } from "../middleware/validate-uuid.middleware";

const router = Router();

// Public property listings
router.get("/", getPublicProperties);

// Create property
router.post("/", authenticate, requireRole(UserRole.LANDLORD), createProperty);

// Landlord's properties
router.get(
  "/my-properties",
  authenticate,
  requireRole(UserRole.LANDLORD),
  getMyProperties,
);

// Generate signed Cloudinary upload signatures
router.post(
  "/:propertyId/images/signatures",
  authenticate,
  requireRole(UserRole.LANDLORD),
  validateUuidParams("propertyId"),
  createPropertyImageSignaturesController,
);

// Finalize direct Cloudinary uploads and save image records
router.post(
  "/:propertyId/images/complete",
  authenticate,
  requireRole(UserRole.LANDLORD),
  validateUuidParams("propertyId"),
  finalizePropertyImageUploadsController,
);

// Clean up uploaded Cloudinary assets if the upload process fails
router.post(
  "/:propertyId/images/cleanup",
  authenticate,
  requireRole(UserRole.LANDLORD),
  validateUuidParams("propertyId"),
  cleanupDirectPropertyImageUploadsController,
);

// Publish property
router.patch(
  "/:propertyId/publish",
  authenticate,
  requireRole(UserRole.LANDLORD),
  validateUuidParams("propertyId"),
  publishProperty,
);

// Archive property
router.patch(
  "/:propertyId/archive",
  authenticate,
  requireRole(UserRole.LANDLORD),
  validateUuidParams("propertyId"),
  archiveProperty,
);

// Unarchive property
router.patch(
  "/:propertyId/unarchive",
  authenticate,
  requireRole(UserRole.LANDLORD),
  validateUuidParams("propertyId"),
  unarchiveProperty,
);

// Get single property
router.get(
  "/:propertyId",
  optionalAuthenticate,
  validateUuidParams("propertyId"),
  getPropertyById,
);

// Get property images
router.get(
  "/:propertyId/images",
  optionalAuthenticate,
  validateUuidParams("propertyId"),
  getPropertyImagesController,
);

// Delete property image
router.delete(
  "/:propertyId/images/:imageId",
  authenticate,
  requireRole(UserRole.LANDLORD),
  validateUuidParams("propertyId", "imageId"),
  deletePropertyImageController,
);

// Set primary property image
router.patch(
  "/:propertyId/images/:imageId/primary",
  authenticate,
  requireRole(UserRole.LANDLORD),
  validateUuidParams("propertyId", "imageId"),
  setPrimaryPropertyImageController,
);

// Reorder property images
router.patch(
  "/:propertyId/images/reorder",
  authenticate,
  requireRole(UserRole.LANDLORD),
  validateUuidParams("propertyId"),
  reorderPropertyImagesController,
);

// Update property
router.put(
  "/:propertyId",
  authenticate,
  requireRole(UserRole.LANDLORD),
  validateUuidParams("propertyId"),
  updateProperty,
);

// Delete property
router.delete(
  "/:propertyId",
  authenticate,
  requireRole(UserRole.LANDLORD),
  validateUuidParams("propertyId"),
  deleteProperty,
);

export default router;
