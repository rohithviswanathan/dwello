import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  createEnquiry as createEnquiryRequest,
  getMyEnquiries,
  getReceivedEnquiries,
  updateEnquiryStatus as updateEnquiryStatusRequest,
} from "../services/enquiryService";

import { useAuth } from "./AuthContext";

export type EnquiryStatus = "pending" | "accepted" | "rejected";

export interface EnquiryImage {
  id: string;
  url: string;
  publicId?: string;
  isPrimary: boolean;
  sortOrder?: number;
  propertyId?: string;
  createdAt?: string;
}

export interface EnquiryProperty {
  id: string;
  title: string;
  description?: string;
  address: string;
  city: string;
  state?: string;
  pincode?: string;
  rent: number;
  deposit?: number;
  bedrooms?: number;
  bathrooms?: number;
  areaSqFt?: number;
  propertyType?: string;
  furnishing?: string;
  images: EnquiryImage[];
  landlord?: {
    id?: string;
    name?: string;
    avatarUrl?: string | null;
  };
}

export interface Enquiry {
  id: string;
  propertyId: string;

  // Complete property data returned by the backend.
  property: EnquiryProperty;

  // Flattened fields retained for existing page compatibility.
  propertyTitle: string;
  propertyLocation: string;
  city: string;
  propertyImage: string;
  rent: number;

  tenantName: string;
  tenantEmail: string;
  tenantPhone?: string;
  tenantAvatarUrl?: string;

  landlordName?: string;
  landlordAvatarUrl?: string;

  message: string;
  submittedAt: string;
  updatedAt: string;
  status: EnquiryStatus;
}

export interface CreateEnquiryData {
  propertyId: string;
  message: string;
}

type EnquiryUpdateStatus = "accepted" | "rejected";

interface EnquiriesContextValue {
  enquiries: Enquiry[];
  isLoading: boolean;
  error: string | null;
  addEnquiry: (data: CreateEnquiryData) => Promise<void>;
  updateEnquiryStatus: (
    enquiryId: string,
    status: EnquiryUpdateStatus,
  ) => Promise<void>;
  getEnquiryById: (enquiryId: string) => Enquiry | undefined;
  refreshEnquiries: () => Promise<void>;
}

const EnquiriesContext = createContext<EnquiriesContextValue | undefined>(
  undefined,
);

interface EnquiriesProviderProps {
  children: ReactNode;
}

interface EnquiryApiImage {
  id?: string;
  url?: string;
  publicId?: string;
  isPrimary?: boolean;
  sortOrder?: number;
  propertyId?: string;
  createdAt?: string;
}

interface EnquiryApiProperty {
  id?: string;
  title?: string;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  rent?: number | string;
  deposit?: number | string;
  bedrooms?: number;
  bathrooms?: number;
  areaSqFt?: number;
  propertyType?: string;
  furnishing?: string;
  images?: EnquiryApiImage[];
  landlord?: {
    id?: string;
    name?: string;
    avatarUrl?: string | null;
  };
}

interface EnquiryApiResponse {
  id: string;
  propertyId: string;
  message?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  property?: EnquiryApiProperty;
  tenant?: {
    id?: string;
    name?: string;
    email?: string;
    phone?: string | null;
    avatarUrl?: string | null;
  };
}

interface CurrentUserInfo {
  name?: string;
  email?: string;
}

function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string;
          };
        };
      }
    ).response;

    if (response?.data?.message) {
      return response.data.message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

function mapEnquiryStatus(status?: string): EnquiryStatus {
  switch (status?.toUpperCase()) {
    case "ACCEPTED":
      return "accepted";
    case "REJECTED":
      return "rejected";
    default:
      return "pending";
  }
}

function mapEnquiry(
  enquiry: EnquiryApiResponse,
  role: "tenant" | "landlord",
  currentUser: CurrentUserInfo,
): Enquiry {
  const apiProperty = enquiry.property ?? {};

  const images: EnquiryImage[] = (apiProperty.images ?? []).map(
    (image, index) => ({
      id: image.id ?? `image-${index}`,
      url: image.url ?? "",
      publicId: image.publicId,
      isPrimary: image.isPrimary ?? false,
      sortOrder: image.sortOrder,
      propertyId: image.propertyId,
      createdAt: image.createdAt,
    }),
  );

  const primaryImage =
    images.find((image) => image.isPrimary)?.url ?? images[0]?.url ?? "";

  const property: EnquiryProperty = {
    id: apiProperty.id ?? enquiry.propertyId,
    title: apiProperty.title ?? "Property",
    description: apiProperty.description,
    address: apiProperty.address ?? "",
    city: apiProperty.city ?? "",
    state: apiProperty.state,
    pincode: apiProperty.pincode,
    rent: Number(apiProperty.rent ?? 0),
    deposit:
      apiProperty.deposit !== undefined
        ? Number(apiProperty.deposit)
        : undefined,
    bedrooms: apiProperty.bedrooms,
    bathrooms: apiProperty.bathrooms,
    areaSqFt: apiProperty.areaSqFt,
    propertyType: apiProperty.propertyType,
    furnishing: apiProperty.furnishing,
    images,
    landlord: apiProperty.landlord
      ? {
          id: apiProperty.landlord.id,
          name: apiProperty.landlord.name,
          avatarUrl: apiProperty.landlord.avatarUrl,
        }
      : undefined,
  };

  const tenant = enquiry.tenant ?? {};
  const landlord = property.landlord;

  const submittedAt = enquiry.createdAt ?? enquiry.updatedAt ?? "";
  const updatedAt = enquiry.updatedAt ?? submittedAt;

  return {
    id: enquiry.id,
    propertyId: enquiry.propertyId,

    // Nested backend property data.
    property,

    // Flattened compatibility fields.
    propertyTitle: property.title,
    propertyLocation: property.address,
    city: property.city,
    propertyImage: primaryImage,
    rent: property.rent,

    tenantName:
      tenant.name ??
      (role === "tenant" ? currentUser.name : undefined) ??
      "Tenant",

    tenantEmail:
      tenant.email ?? (role === "tenant" ? currentUser.email : undefined) ?? "",

    tenantPhone: tenant.phone ?? undefined,
    tenantAvatarUrl: tenant.avatarUrl ?? undefined,

    landlordName: landlord?.name,
    landlordAvatarUrl: landlord?.avatarUrl ?? undefined,

    message: enquiry.message ?? "",
    submittedAt,
    updatedAt,
    status: mapEnquiryStatus(enquiry.status),
  };
}

export function EnquiriesProvider({ children }: EnquiriesProviderProps) {
  const { user, isLoading: isAuthLoading } = useAuth();

  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const role = user?.role;

  const refreshEnquiries = useCallback(async () => {
    if (!user || (role !== "tenant" && role !== "landlord")) {
      setEnquiries([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response =
        role === "landlord"
          ? await getReceivedEnquiries()
          : await getMyEnquiries();

      const mappedEnquiries = (response ?? []).map(
        (enquiry: EnquiryApiResponse) => mapEnquiry(enquiry, role, user),
      );

      setEnquiries(mappedEnquiries);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [user, role]);

  useEffect(() => {
    if (isAuthLoading) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- Start account-scoped API loading after auth restoration.
    void refreshEnquiries();
  }, [isAuthLoading, refreshEnquiries]);

  const addEnquiry = useCallback(
    async (data: CreateEnquiryData) => {
      if (!user || user.role !== "tenant") {
        throw new Error("Only tenant accounts can send enquiries.");
      }

      setError(null);

      try {
        await createEnquiryRequest(data.propertyId, {
          message: data.message,
        });

        await refreshEnquiries();
      } catch (err) {
        const message = getErrorMessage(err);
        setError(message);
        throw new Error(message, { cause: err });
      }
    },
    [user, refreshEnquiries],
  );

  const updateEnquiryStatus = useCallback(
    async (enquiryId: string, status: EnquiryUpdateStatus) => {
      if (!user || user.role !== "landlord") {
        throw new Error("Only landlords can update enquiry statuses.");
      }

      const existingEnquiry = enquiries.find(
        (enquiry) => enquiry.id === enquiryId,
      );

      if (!existingEnquiry) {
        throw new Error("Enquiry not found.");
      }

      if (existingEnquiry.status !== "pending") {
        throw new Error("Only pending enquiries can be updated.");
      }

      setError(null);

      try {
        const updatedEnquiry = await updateEnquiryStatusRequest(
          enquiryId,
          status.toUpperCase() as "ACCEPTED" | "REJECTED",
        );

        setEnquiries((current) =>
          current.map((enquiry) =>
            enquiry.id === enquiryId
              ? {
                  ...enquiry,
                  status: mapEnquiryStatus(updatedEnquiry.status),
                  updatedAt: updatedEnquiry.updatedAt ?? enquiry.updatedAt,
                }
              : enquiry,
          ),
        );
      } catch (err) {
        const message = getErrorMessage(err);
        setError(message);
        throw new Error(message, { cause: err });
      }
    },
    [user, enquiries],
  );

  const getEnquiryById = useCallback(
    (enquiryId: string) =>
      enquiries.find((enquiry) => enquiry.id === enquiryId),
    [enquiries],
  );

  return (
    <EnquiriesContext.Provider
      value={{
        enquiries,
        isLoading,
        error,
        addEnquiry,
        updateEnquiryStatus,
        getEnquiryById,
        refreshEnquiries,
      }}
    >
      {children}
    </EnquiriesContext.Provider>
  );
}

export function useEnquiries() {
  const context = useContext(EnquiriesContext);

  if (!context) {
    throw new Error("useEnquiries must be used within an EnquiriesProvider");
  }

  return context;
}
