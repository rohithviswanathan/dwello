import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { PropertyCardData } from "../components/property/PropertyCard";
import { useAuth } from "./AuthContext";

import {
  archiveProperty,
  createProperty,
  deleteProperty as deletePropertyRequest,
  getMyProperties,
  getPublicProperties,
  publishProperty,
  unarchiveProperty,
  updateProperty as updatePropertyRequest,
  type CreatePropertyData,
  type Property,
  type PropertyStatus,
  type UpdatePropertyData,
} from "../services/propertyService";

// ======================================================
// TYPES
// ======================================================

export type ListingStatus = "available" | "draft" | "archived";

export type Listing = Omit<PropertyCardData, "status"> & {
  status: ListingStatus;
  galleryImages: string[];

  description: string;
  deposit: number;

  state: string;
  pincode: string;

  latitude: number | null;
  longitude: number | null;

  availableFrom: string;

  landlordId: string;

  createdAt: string;
  updatedAt: string;

  images: Property["images"];
  landlord?: Property["landlord"];
  _count?: Property["_count"];
};

type NewListing = CreatePropertyData;

interface ListingsContextType {
  listings: Listing[];
  myListings: Listing[];

  isLoading: boolean;
  error: string | null;

  addListing: (listing: NewListing) => Promise<Listing>;

  updateListing: (id: string, updates: UpdatePropertyData) => Promise<Listing>;

  updateListingStatus: (id: string, status: ListingStatus) => Promise<Listing>;

  deleteListing: (id: string) => Promise<void>;
  updateListingImages: (id: string, images: Property["images"]) => void;

  getListingById: (id: string) => Listing | undefined;

  refreshListings: () => Promise<void>;
  refreshMyListings: () => Promise<void>;
}

// ======================================================
// CONTEXT
// ======================================================

const ListingsContext = createContext<ListingsContextType | undefined>(
  undefined,
);

// ======================================================
// PROPERTY MAPPER
// ======================================================

function mapPropertyStatus(status: PropertyStatus): ListingStatus {
  switch (status) {
    case "DRAFT":
      return "draft";

    case "PUBLISHED":
      return "available";

    case "ARCHIVED":
      return "archived";

    default:
      return "draft";
  }
}

function mapPropertyToListing(property: Property): Listing {
  const primaryImage =
    property.images?.find((image) => image.isPrimary) ?? property.images?.[0];

  return {
    id: property.id,

    title: property.title,

    location: property.address,
    city: property.city,

    rent: Number(property.rent),

    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    area: property.areaSqFt,

    propertyType: property.propertyType,
    furnishing: property.furnishing,

    image: primaryImage?.url ?? "",
    galleryImages:
      property.images
        ?.slice()
        .sort(
          (a, b) =>
            Number(b.isPrimary) - Number(a.isPrimary) ||
            a.sortOrder - b.sortOrder,
        )
        .map((image) => image.url) ?? [],

    status: mapPropertyStatus(property.status),

    description: property.description,
    deposit: Number(property.deposit),

    state: property.state,
    pincode: property.pincode,

    latitude: property.latitude,
    longitude: property.longitude,

    availableFrom: property.availableFrom,

    landlordId: property.landlordId,

    createdAt: property.createdAt,
    updatedAt: property.updatedAt,

    images: property.images ?? [],

    landlord: property.landlord,
    _count: property._count,
  };
}

// ======================================================
// PROVIDER
// ======================================================

export function ListingsProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: isAuthLoading } = useAuth();

  const [listings, setListings] = useState<Listing[]>([]);
  const [myListings, setMyListings] = useState<Listing[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ----------------------------------------------------
  // FETCH PUBLIC PROPERTIES
  // ----------------------------------------------------

  const refreshListings = useCallback(async () => {
    const firstPage = await getPublicProperties({
      page: 1,
      limit: 50,
      sort: "newest",
    });

    const properties = [...firstPage.properties];
    const pageBatchSize = 5;

    // Load subsequent pages in small parallel batches rather than waiting on
    // each request sequentially.
    for (
      let firstPageInBatch = 2;
      firstPageInBatch <= firstPage.pagination.totalPages;
      firstPageInBatch += pageBatchSize
    ) {
      const pageNumbers = Array.from(
        {
          length: Math.min(
            pageBatchSize,
            firstPage.pagination.totalPages - firstPageInBatch + 1,
          ),
        },
        (_, index) => firstPageInBatch + index,
      );

      const results = await Promise.all(
        pageNumbers.map((page) =>
          getPublicProperties({
            page,
            limit: 50,
            sort: "newest",
          }),
        ),
      );

      properties.push(...results.flatMap((result) => result.properties));
    }

    setListings(properties.map(mapPropertyToListing));
  }, []);

  // ----------------------------------------------------
  // FETCH LANDLORD PROPERTIES
  // ----------------------------------------------------

  const refreshMyListings = useCallback(async () => {
    const properties = await getMyProperties();

    setMyListings(properties.map(mapPropertyToListing));
  }, []);

  // ----------------------------------------------------
  // INITIAL DATA FETCH
  // ----------------------------------------------------

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    let isMounted = true;

    const loadListings = async () => {
      setIsLoading(true);
      setError(null);
      setMyListings([]);

      try {
        const requests: Promise<void>[] = [refreshListings()];

        if (user?.role === "landlord") {
          requests.push(refreshMyListings());
        } else {
          setMyListings([]);
        }

        await Promise.all(requests);
      } catch (err) {
        console.error("Unable to load properties:", err);

        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Unable to load properties.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadListings();

    return () => {
      isMounted = false;
    };
  }, [isAuthLoading, user?.id, user?.role, refreshListings, refreshMyListings]);

  // ----------------------------------------------------
  // CREATE PROPERTY
  // ----------------------------------------------------

  const addListing = useCallback(
    async (listing: NewListing): Promise<Listing> => {
      const property = await createProperty(listing);

      const newListing = mapPropertyToListing(property);

      setMyListings((current) => [
        newListing,
        ...current.filter((item) => item.id !== newListing.id),
      ]);

      return newListing;
    },
    [],
  );

  // ----------------------------------------------------
  // UPDATE PROPERTY
  // ----------------------------------------------------

  const updateListing = useCallback(
    async (id: string, updates: UpdatePropertyData): Promise<Listing> => {
      const property = await updatePropertyRequest(id, updates);

      const updatedListing = mapPropertyToListing(property);

      setMyListings((current) =>
        current.map((item) => (item.id === id ? updatedListing : item)),
      );

      setListings((current) =>
        current.map((item) => (item.id === id ? updatedListing : item)),
      );

      return updatedListing;
    },
    [],
  );

  // ----------------------------------------------------
  // UPDATE PROPERTY STATUS
  // ----------------------------------------------------

  const updateListingStatus = useCallback(
    async (id: string, status: ListingStatus): Promise<Listing> => {
      const existingListing = myListings.find((listing) => listing.id === id);

      let property: Property;

      if (status === "available") {
        property = await publishProperty(id);
      } else if (!existingListing) {
        throw new Error("Property not found in your listings.");
      } else if (status === "archived") {
        property = await archiveProperty(id);
      } else if (status === "draft") {
        if (existingListing.status === "draft") {
          return existingListing;
        }

        if (existingListing.status !== "archived") {
          throw new Error(
            "Only archived properties can be restored to drafts.",
          );
        }

        property = await unarchiveProperty(id);
      } else {
        throw new Error(
          "This property status is not supported by the backend.",
        );
      }

      const updatedListing = mapPropertyToListing(property);

      setMyListings((current) => [
        updatedListing,
        ...current.filter((item) => item.id !== id),
      ]);

      if (updatedListing.status === "available") {
        setListings((current) => [
          updatedListing,
          ...current.filter((item) => item.id !== id),
        ]);
      } else {
        setListings((current) => current.filter((item) => item.id !== id));
      }

      return updatedListing;
    },
    [myListings],
  );

  // ----------------------------------------------------
  // DELETE PROPERTY
  // ----------------------------------------------------

  const deleteListing = useCallback(async (id: string): Promise<void> => {
    await deletePropertyRequest(id);

    setMyListings((current) => current.filter((item) => item.id !== id));

    setListings((current) => current.filter((item) => item.id !== id));
  }, []);

  const updateListingImages = useCallback(
    (id: string, images: Property["images"]) => {
      const appendImages = (listing: Listing): Listing => {
        const allImages = [...listing.images, ...images].sort(
          (a, b) =>
            Number(b.isPrimary) - Number(a.isPrimary) ||
            a.sortOrder - b.sortOrder,
        );
        const primaryImage = allImages[0];

        return {
          ...listing,
          images: allImages,
          image: primaryImage?.url ?? "",
          galleryImages: allImages.map((image) => image.url),
        };
      };

      setMyListings((current) =>
        current.map((listing) =>
          listing.id === id ? appendImages(listing) : listing,
        ),
      );

      setListings((current) =>
        current.map((listing) =>
          listing.id === id ? appendImages(listing) : listing,
        ),
      );
    },
    [],
  );

  // ----------------------------------------------------
  // GET PROPERTY BY ID
  // ----------------------------------------------------

  const getListingById = useCallback(
    (id: string): Listing | undefined => {
      return (
        myListings.find((listing) => listing.id === id) ??
        listings.find((listing) => listing.id === id)
      );
    },
    [listings, myListings],
  );

  // ----------------------------------------------------
  // CONTEXT VALUE
  // ----------------------------------------------------

  return (
    <ListingsContext.Provider
      value={{
        listings,
        myListings,

        isLoading,
        error,

        addListing,
        updateListing,
        updateListingStatus,
        deleteListing,
        updateListingImages,

        getListingById,

        refreshListings,
        refreshMyListings,
      }}
    >
      {children}
    </ListingsContext.Provider>
  );
}

// ======================================================
// HOOK
// ======================================================

export function useListings() {
  const context = useContext(ListingsContext);

  if (!context) {
    throw new Error("useListings must be used within a ListingsProvider");
  }

  return context;
}
