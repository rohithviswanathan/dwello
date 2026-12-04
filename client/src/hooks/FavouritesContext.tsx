import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "./AuthContext";
import { useListings, type Listing } from "./ListingsContext";

import {
  getMyFavorites,
  addFavorite as apiAddFavorite,
  removeFavorite as apiRemoveFavorite,
  type FavoriteProperty,
} from "../services/favoriteService";

interface FavoritesContextValue {
  favoriteIds: string[];
  favoriteProperties: FavoriteProperty[];
  isFavorite: (propertyId: string) => boolean;
  toggleFavorite: (propertyId: string) => Promise<void>;
  removeFavorite: (propertyId: string) => Promise<void>;
  clearFavorites: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
  refreshFavorites: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(
  undefined,
);

interface FavoritesProviderProps {
  children: ReactNode;
}

function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const apiError = error as {
      response?: { data?: { message?: string } };
    };

    if (apiError.response?.data?.message) {
      return apiError.response.data.message;
    }
  }

  if (error instanceof Error) return error.message;

  return "Something went wrong while updating favorites.";
}

function mapListingToFavoriteProperty(listing: Listing): FavoriteProperty {
  return {
    id: listing.id,
    title: listing.title,
    description: listing.description,
    address: listing.location,
    city: listing.city,
    state: listing.state,
    pincode: listing.pincode,
    rent: listing.rent,
    deposit: listing.deposit,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    areaSqFt: listing.area,
    propertyType: listing.propertyType,
    furnishing: listing.furnishing,
    status: "PUBLISHED",
    images: listing.images,
    landlord: listing.landlord,
    _count: listing._count,
  };
}

export function FavoritesProvider({ children }: FavoritesProviderProps) {
  const { user, isLoading: authLoading } = useAuth();
  const { getListingById } = useListings();

  const [favoriteProperties, setFavoriteProperties] = useState<
    FavoriteProperty[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inFlightRequests = useRef<Set<string>>(new Set());
  const isTenant = user?.role === "tenant";
  const userId = user?.id;

  const favoriteIds = favoriteProperties.map((property) => property.id);

  const refreshFavorites = useCallback(async () => {
    if (!userId || user?.role !== "tenant") {
      setFavoriteProperties([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const favorites = await getMyFavorites();
      setFavoriteProperties(favorites.map((favorite) => favorite.property));
    } catch (err) {
      setError(getErrorMessage(err));
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [userId, user?.role]);

  useEffect(() => {
    let mounted = true;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- Clear account-scoped data before loading the active tenant.
    setFavoriteProperties([]);
    setError(null);

    if (authLoading) {
      return () => {
        mounted = false;
      };
    }

    if (!isTenant || !userId) {
      setIsLoading(false);

      return () => {
        mounted = false;
      };
    }

    async function loadFavorites() {
      setIsLoading(true);

      try {
        const favorites = await getMyFavorites();

        if (mounted) {
          setFavoriteProperties(favorites.map((favorite) => favorite.property));
        }
      } catch (err) {
        if (mounted) setError(getErrorMessage(err));
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    void loadFavorites();

    return () => {
      mounted = false;
    };
  }, [authLoading, isTenant, userId]);

  const isFavorite = useCallback(
    (propertyId: string) => isTenant && favoriteIds.includes(propertyId),
    [favoriteIds, isTenant],
  );

  const toggleFavorite = useCallback(
    async (propertyId: string) => {
      if (!isTenant || !propertyId) return;
      if (inFlightRequests.current.has(propertyId)) return;

      inFlightRequests.current.add(propertyId);
      setError(null);

      const currentlyFavorite = favoriteIds.includes(propertyId);
      const cachedFavorite =
        favoriteProperties.find((property) => property.id === propertyId) ??
        (() => {
          const listing = getListingById(propertyId);
          return listing ? mapListingToFavoriteProperty(listing) : undefined;
        })();

      if (currentlyFavorite) {
        setFavoriteProperties((current) =>
          current.filter((property) => property.id !== propertyId),
        );
      } else if (cachedFavorite) {
        setFavoriteProperties((current) =>
          current.some((property) => property.id === propertyId)
            ? current
            : [cachedFavorite, ...current],
        );
      }

      try {
        if (currentlyFavorite) {
          await apiRemoveFavorite(propertyId);
        } else {
          await apiAddFavorite(propertyId);

          if (!cachedFavorite) {
            await refreshFavorites();
          }
        }
      } catch (err) {
        const status =
          typeof err === "object" && err !== null && "response" in err
            ? (err as { response?: { status?: number } }).response?.status
            : undefined;

        if (
          (currentlyFavorite && status === 404) ||
          (!currentlyFavorite && status === 409)
        ) {
          return;
        }

        setFavoriteProperties((current) => {
          if (!currentlyFavorite) {
            return current.filter((property) => property.id !== propertyId);
          }

          if (
            !cachedFavorite ||
            current.some((property) => property.id === propertyId)
          ) {
            return current;
          }

          return [cachedFavorite, ...current];
        });
        setError(getErrorMessage(err));
      } finally {
        inFlightRequests.current.delete(propertyId);
      }
    },
    [favoriteIds, favoriteProperties, getListingById, isTenant, refreshFavorites],
  );

  const removeFavorite = useCallback(
    async (propertyId: string) => {
      if (!isTenant || !propertyId) return;
      if (inFlightRequests.current.has(propertyId)) return;

      inFlightRequests.current.add(propertyId);
      setError(null);

      const favorite =
        favoriteProperties.find((property) => property.id === propertyId) ??
        (() => {
          const listing = getListingById(propertyId);
          return listing ? mapListingToFavoriteProperty(listing) : undefined;
        })();

      setFavoriteProperties((current) =>
        current.filter((property) => property.id !== propertyId),
      );

      try {
        await apiRemoveFavorite(propertyId);
      } catch (err) {
        const status =
          typeof err === "object" && err !== null && "response" in err
            ? (err as { response?: { status?: number } }).response?.status
            : undefined;

        if (status === 404) {
          return;
        }

        if (favorite) {
          setFavoriteProperties((current) =>
            current.some((property) => property.id === propertyId)
              ? current
              : [favorite, ...current],
          );
        }
        setError(getErrorMessage(err));
      } finally {
        inFlightRequests.current.delete(propertyId);
      }
    },
    [favoriteProperties, getListingById, isTenant],
  );

  const clearFavorites = useCallback(async () => {
    if (!isTenant || favoriteIds.length === 0) return;

    setIsLoading(true);
    setError(null);

    try {
      const results = await Promise.allSettled(
        favoriteIds.map((id) => apiRemoveFavorite(id)),
      );

      await refreshFavorites();

      if (results.some((result) => result.status === "rejected")) {
        setError(
          "Some favorites could not be removed. Your list has been refreshed.",
        );
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [favoriteIds, isTenant, refreshFavorites]);

  return (
    <FavoritesContext.Provider
      value={{
        favoriteIds,
        favoriteProperties,
        isFavorite,
        toggleFavorite,
        removeFavorite,
        clearFavorites,
        isLoading,
        error,
        refreshFavorites,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);

  if (!context) {
    throw new Error("useFavorites must be used within a FavoritesProvider");
  }

  return context;
}
