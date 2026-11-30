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

export interface Enquiry {
  id: string;
  propertyId: string;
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

function mapEnquiryStatus(status: string): EnquiryStatus {
  switch (status.toUpperCase()) {
    case "ACCEPTED":
      return "accepted";
    case "REJECTED":
      return "rejected";
    default:
      return "pending";
  }
}

function mapEnquiry(
  enquiry: any,
  role: "tenant" | "landlord",
  currentUser: any,
): Enquiry {
  const property = enquiry.property ?? {};
  const images = Array.isArray(property.images) ? property.images : [];

  const primaryImage =
    images.find((image: any) => image.isPrimary)?.url ?? images[0]?.url ?? "";

  const tenant = enquiry.tenant ?? {};
  const landlord = property.landlord ?? {};

  return {
    id: enquiry.id,
    propertyId: enquiry.propertyId,
    propertyTitle: property.title ?? "Property",
    propertyLocation: property.address ?? "",
    city: property.city ?? "",
    propertyImage: primaryImage,
    rent: Number(property.rent ?? 0),

    tenantName:
      tenant.name ?? (role === "tenant" ? currentUser?.name : "") ?? "Tenant",

    tenantEmail:
      tenant.email ?? (role === "tenant" ? currentUser?.email : "") ?? "",

    tenantPhone: tenant.phone ?? undefined,
    tenantAvatarUrl: tenant.avatarUrl ?? undefined,

    landlordName: landlord.name ?? undefined,
    landlordAvatarUrl: landlord.avatarUrl ?? undefined,

    message: enquiry.message ?? "",
    submittedAt: enquiry.createdAt ?? enquiry.updatedAt ?? "",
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

      const mappedEnquiries = (response ?? []).map((enquiry: any) =>
        mapEnquiry(enquiry, role, user),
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

        // Reload the tenant's enquiries to obtain the complete property data.
        await refreshEnquiries();
      } catch (err) {
        const message = getErrorMessage(err);
        setError(message);
        throw new Error(message);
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
                }
              : enquiry,
          ),
        );
      } catch (err) {
        const message = getErrorMessage(err);
        setError(message);
        throw new Error(message);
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
