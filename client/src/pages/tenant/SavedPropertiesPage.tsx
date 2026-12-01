import { useMemo } from "react";
import { Bookmark, Heart, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";

import Button from "../../components/ui/Button";
import Pagination from "../../components/ui/Pagination";
import PropertyGrid from "../../components/property/PropertyGrid";
import type { PropertyCardData } from "../../components/property/PropertyCard";
import { useFavorites } from "../../hooks/FavouritesContext";
import useMobileCardPagination from "../../hooks/useMobileCardPagination";

export default function SavedPropertiesPage() {
  const {
    favoriteProperties,
    isFavorite,
    toggleFavorite,
    clearFavorites,
    isLoading,
    error,
    refreshFavorites,
  } = useFavorites();

  const savedProperties = useMemo<PropertyCardData[]>(
    () =>
      favoriteProperties.map((property) => {
        const primaryImage =
          property.images.find((image) => image.isPrimary) ??
          property.images[0];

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
          status: "available",
        };
      }),
    [favoriteProperties],
  );
  const {
    visibleItems: visibleSavedProperties,
    pagination: savedPropertiesPagination,
  } = useMobileCardPagination(savedProperties);

  return (
    <main className="min-h-[70vh] bg-canvas">
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-8 sm:py-8 lg:py-10">
      <div className="mb-7 flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:items-end sm:text-left">
        <div className="max-sm:flex max-sm:flex-col max-sm:items-center">
          <div className="mb-2 flex items-center justify-center gap-2 sm:justify-start">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-light text-brand">
                <Bookmark size={17} />
              </span>

              <span className="text-sm font-semibold text-brand">
                Your collection
              </span>
            </div>

            <h1 className="font-display text-xl font-semibold text-ink sm:text-4xl">
              Saved properties
            </h1>

            <p className="mt-2 pt-1 text-sm text-muted sm:text-base">
              Keep track of the homes you love and revisit them anytime.
            </p>
          </div>

          <div className="flex items-center justify-center gap-3">
            <span className="inline-flex items-center rounded-full bg-brand-light px-3 py-1.5 text-sm font-semibold text-brand">
              {savedProperties.length} saved
            </span>

            {savedProperties.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Trash2 size={15} />}
                onClick={() => void clearFavorites()}
                disabled={isLoading}
              >
                Clear all
              </Button>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
          >
            <p>{error}</p>

            <button
              type="button"
              onClick={() => void refreshFavorites()}
              className="shrink-0 font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <p className="text-sm font-medium text-muted">
              Loading your saved properties...
            </p>
          </div>
        ) : savedProperties.length > 0 ? (
          <>
            <PropertyGrid
              properties={visibleSavedProperties}
              columns={3}
              loading={false}
              isFavorite={isFavorite}
              onFavoriteToggle={toggleFavorite}
              emptyTitle="No saved properties"
              emptyDescription="Save properties using the heart icon to keep them here."
            />
            {savedPropertiesPagination && (
              <div className="mt-5 flex justify-center">
                <Pagination {...savedPropertiesPagination} />
              </div>
            )}
          </>
        ) : (
          <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-white px-6 py-12 text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-light text-brand">
              <Heart size={29} strokeWidth={1.7} />
            </div>

            <h2 className="font-display text-2xl font-semibold text-ink">
              Nothing saved yet
            </h2>

            <p className="mt-2 max-w-sm pt-2 text-sm leading-6 text-muted">
              Found a property you like? Tap the heart icon on any listing and
              it will show up here.
            </p>

            <Link to="/properties" className="mt-6">
              <Button size="md">Explore properties</Button>
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
