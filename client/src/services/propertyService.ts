import api from "./api";

// ======================================================
// TYPES
// ======================================================

export type PropertyStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface PropertyImage {
  id: string;
  url: string;
  publicId: string | null;
  isPrimary: boolean;
  sortOrder: number;
  propertyId: string;
  createdAt: string;
}

export interface PropertyLandlord {
  id: string;
  name: string;
  avatarUrl?: string | null;
  createdAt?: string;
}

export interface PropertyCounts {
  enquiries: number;
  favorites: number;
}

export interface Property {
  id: string;
  title: string;
  description: string;
  propertyType: string;
  furnishing: string;
  rent: number | string;
  deposit: number | string;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  address: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
  availableFrom: string;
  status: PropertyStatus;
  landlordId: string;
  createdAt: string;
  updatedAt: string;
  images: PropertyImage[];
  landlord?: PropertyLandlord;
  _count?: PropertyCounts;
}

export interface CreatePropertyData {
  title: string;
  description: string;
  propertyType: string;
  furnishing: string;
  rent: number;
  deposit: number;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  address: string;
  city: string;
  state: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
  availableFrom: string;
}

export type UpdatePropertyData = Partial<CreatePropertyData>;

export interface PropertyFilters {
  page?: number;
  limit?: number;
  keyword?: string;
  city?: string;
  propertyType?: string;
  furnishing?: string;
  bedrooms?: number;
  bathrooms?: number;
  minRent?: number;
  maxRent?: number;
  minArea?: number;
  maxArea?: number;
  availableBefore?: string;
  sort?: "newest" | "rent_asc" | "rent_desc";
}

export interface PropertyPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface PropertyResponse {
  success: boolean;
  message?: string;
  property: Property;
}

interface PropertiesResponse {
  success: boolean;
  count: number;
  properties: Property[];
}

interface PublicPropertiesResponse extends PropertiesResponse {
  pagination: PropertyPagination;
}

interface PropertyImagesResponse {
  success: boolean;
  count: number;
  data: PropertyImage[];
}

interface PropertyImageResponse {
  success: boolean;
  message?: string;
  data: PropertyImage;
}

interface UploadImagesResponse {
  success: boolean;
  message?: string;
  data: PropertyImage[];
}

interface CloudinaryUploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  publicId: string;
  signature: string;
  uploadUrl: string;
}

interface UploadSignaturesResponse {
  success: boolean;
  data: CloudinaryUploadSignature[];
}

interface CloudinaryUploadResponse {
  public_id?: string;
  error?: {
    message?: string;
  };
}

const MAX_PROPERTY_IMAGE_SIZE = 10 * 1024 * 1024;

const ALLOWED_PROPERTY_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

// ======================================================
// PROPERTY CRUD
// ======================================================

export async function createProperty(
  data: CreatePropertyData,
): Promise<Property> {
  const response = await api.post<PropertyResponse>("/properties", data);

  if (!response.data.property) {
    throw new Error("Invalid property creation response from server.");
  }

  return response.data.property;
}

export async function getMyProperties(): Promise<Property[]> {
  const response = await api.get<PropertiesResponse>(
    "/properties/my-properties",
  );

  if (!Array.isArray(response.data.properties)) {
    throw new Error("Invalid landlord properties response from server.");
  }

  return response.data.properties;
}

export async function getPublicProperties(
  filters: PropertyFilters = {},
): Promise<{
  properties: Property[];
  pagination: PropertyPagination;
}> {
  const response = await api.get<PublicPropertiesResponse>("/properties", {
    params: filters,
  });

  if (!Array.isArray(response.data.properties) || !response.data.pagination) {
    throw new Error("Invalid public properties response from server.");
  }

  return {
    properties: response.data.properties,
    pagination: response.data.pagination,
  };
}

export async function getPropertyById(id: string): Promise<Property> {
  const response = await api.get<PropertyResponse>(`/properties/${id}`);

  if (!response.data.property) {
    throw new Error("Property not found.");
  }

  return response.data.property;
}

export async function updateProperty(
  id: string,
  data: UpdatePropertyData,
): Promise<Property> {
  const response = await api.put<PropertyResponse>(`/properties/${id}`, data);

  if (!response.data.property) {
    throw new Error("Invalid property update response from server.");
  }

  return response.data.property;
}

export async function deleteProperty(id: string): Promise<void> {
  await api.delete(`/properties/${id}`);
}

// ======================================================
// PROPERTY STATUS
// ======================================================

async function updatePropertyStatus(
  id: string,
  action: "publish" | "archive" | "unarchive",
): Promise<Property> {
  const response = await api.patch<PropertyResponse>(
    `/properties/${id}/${action}`,
  );

  if (!response.data.property) {
    throw new Error(`Unable to ${action} property.`);
  }

  return response.data.property;
}

export function publishProperty(id: string): Promise<Property> {
  return updatePropertyStatus(id, "publish");
}

export function archiveProperty(id: string): Promise<Property> {
  return updatePropertyStatus(id, "archive");
}

export function unarchiveProperty(id: string): Promise<Property> {
  return updatePropertyStatus(id, "unarchive");
}

// ======================================================
// PROPERTY IMAGES
// ======================================================

export async function getPropertyImages(
  propertyId: string,
): Promise<PropertyImage[]> {
  const response = await api.get<PropertyImagesResponse>(
    `/properties/${propertyId}/images`,
  );

  if (!Array.isArray(response.data.data)) {
    throw new Error("Invalid property images response from server.");
  }

  return response.data.data;
}

// ======================================================
// DIRECT CLOUDINARY IMAGE UPLOAD
// ======================================================

export async function uploadPropertyImages(
  propertyId: string,
  files: File[],
): Promise<PropertyImage[]> {
  if (files.length === 0) {
    return [];
  }

  if (files.length > 10) {
    throw new Error("A maximum of 10 images can be uploaded at once.");
  }

  // Validate selected files before requesting signatures.
  for (const file of files) {
    if (!ALLOWED_PROPERTY_IMAGE_TYPES.has(file.type)) {
      throw new Error(
        `${file.name}: Only JPEG, PNG and WebP images are allowed.`,
      );
    }

    if (file.size <= 0 || file.size > MAX_PROPERTY_IMAGE_SIZE) {
      throw new Error(`${file.name}: Image size must not exceed 10 MB.`);
    }
  }

  // Step 1: Request signed upload details from our backend.
  const signatureResponse = await api.post<UploadSignaturesResponse>(
    `/properties/${propertyId}/images/signatures`,
    {
      count: files.length,
    },
  );

  const signatures = signatureResponse.data.data;

  if (!Array.isArray(signatures) || signatures.length !== files.length) {
    throw new Error("Invalid image upload signatures received from server.");
  }

  const uploadedPublicIds: string[] = [];

  try {
    // Step 2: Upload directly to Cloudinary in small batches.
    const uploadBatchSize = 3;

    for (
      let batchStart = 0;
      batchStart < files.length;
      batchStart += uploadBatchSize
    ) {
      const batchFiles = files.slice(batchStart, batchStart + uploadBatchSize);
      const results = await Promise.allSettled(
        batchFiles.map(async (file, batchIndex) => {
          const signature = signatures[batchStart + batchIndex];
          const formData = new FormData();

          formData.append("file", file);
          formData.append("api_key", signature.apiKey);
          formData.append("timestamp", String(signature.timestamp));
          formData.append("public_id", signature.publicId);
          formData.append("overwrite", "false");
          formData.append("signature", signature.signature);

          const uploadResponse = await fetch(signature.uploadUrl, {
            method: "POST",
            body: formData,
          });

          if (uploadResponse.ok) {
            uploadedPublicIds.push(signature.publicId);
          }

          let uploadData: CloudinaryUploadResponse;

          try {
            uploadData =
              (await uploadResponse.json()) as CloudinaryUploadResponse;
          } catch {
            throw new Error(
              `Cloudinary returned an invalid response while uploading ${file.name}.`,
            );
          }

          if (!uploadResponse.ok) {
            throw new Error(
              uploadData.error?.message ||
                `Unable to upload ${file.name} to Cloudinary.`,
            );
          }

          if (uploadData.public_id !== signature.publicId) {
            throw new Error(
              `Cloudinary returned an unexpected image reference for ${file.name}.`,
            );
          }

        }),
      );

      const failedUpload = results.find(
        (result): result is PromiseRejectedResult =>
          result.status === "rejected",
      );

      if (failedUpload) {
        throw failedUpload.reason;
      }
    }

    // Step 3: Ask the backend to verify the uploaded assets
    // and save their metadata in Neon.
    const finalizeResponse = await api.post<UploadImagesResponse>(
      `/properties/${propertyId}/images/complete`,
      {
        publicIds: uploadedPublicIds,
      },
    );

    if (!Array.isArray(finalizeResponse.data.data)) {
      throw new Error("Invalid image upload response from server.");
    }

    return finalizeResponse.data.data;
  } catch (error) {
    // Step 4: Best-effort cleanup of assets that were uploaded
    // but not successfully finalized.
    if (uploadedPublicIds.length > 0) {
      try {
        await api.post(`/properties/${propertyId}/images/cleanup`, {
          publicIds: uploadedPublicIds,
        });
      } catch (cleanupError) {
        console.error(
          "Unable to clean up unfinalized Cloudinary uploads:",
          cleanupError,
        );
      }
    }

    throw error;
  }
}

// ======================================================
// DELETE PROPERTY IMAGE
// ======================================================

export async function deletePropertyImage(
  propertyId: string,
  imageId: string,
): Promise<void> {
  await api.delete(`/properties/${propertyId}/images/${imageId}`);
}

// ======================================================
// SET PRIMARY PROPERTY IMAGE
// ======================================================

export async function setPrimaryPropertyImage(
  propertyId: string,
  imageId: string,
): Promise<PropertyImage> {
  const response = await api.patch<PropertyImageResponse>(
    `/properties/${propertyId}/images/${imageId}/primary`,
  );

  if (!response.data.data) {
    throw new Error("Unable to update the primary property image.");
  }

  return response.data.data;
}

// ======================================================
// REORDER PROPERTY IMAGES
// ======================================================

export async function reorderPropertyImages(
  propertyId: string,
  imageIds: string[],
): Promise<PropertyImage[]> {
  const response = await api.patch<{
    success: boolean;
    count: number;
    data: PropertyImage[];
  }>(`/properties/${propertyId}/images/reorder`, {
    imageIds,
  });

  if (!Array.isArray(response.data.data)) {
    throw new Error("Unable to reorder property images.");
  }

  return response.data.data;
}
