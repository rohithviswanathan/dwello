import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowDownUp, SlidersHorizontal } from "lucide-react";

import SearchBar from "../../components/property/SearchBar";
import FilterPanel, {
  type PropertyFilters,
} from "../../components/property/FilterPanel";
import PropertyGrid from "../../components/property/PropertyGrid";
import Pagination from "../../components/ui/Pagination";
import Badge from "../../components/ui/Badge";

import { useFavorites } from "../../hooks/FavouritesContext";
import { useListings } from "../../hooks/ListingsContext";
import { useAuth } from "../../hooks/AuthContext";

const PAGE_SIZE = 6;
const MOBILE_PAGE_SIZE = 1;

const DEFAULT_FILTERS: PropertyFilters = {
  minRent: "",
  maxRent: "",
  propertyType: "",
  bedrooms: "",
  bathrooms: "",
  furnishing: "",
};

type SortOption = "recommended" | "rent-low" | "rent-high" | "area";

export default function PropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState(
    () => searchParams.get("search") ?? "",
  );

  const { user } = useAuth();
  const isLandlord = user?.role === "landlord";

  const [isMobile, setIsMobile] = useState(() =>
    window.matchMedia("(max-width: 639px)").matches,
  );
  const [draftFilters, setDraftFilters] =
    useState<PropertyFilters>(DEFAULT_FILTERS);

  const [appliedFilters, setAppliedFilters] =
    useState<PropertyFilters>(DEFAULT_FILTERS);

  const [sortBy, setSortBy] = useState<SortOption>("recommended");
  const [currentPage, setCurrentPage] = useState(1);
  const resultsRef = useRef<HTMLElement>(null);
  const pageSize = isMobile ? MOBILE_PAGE_SIZE : PAGE_SIZE;

  useEffect(() => {
    const search = searchParams.get("search") ?? "";
    setSearchValue(search);
    setCurrentPage(1);
  }, [searchParams]);

  useEffect(() => {
    const mobileBreakpoint = window.matchMedia("(max-width: 639px)");
    const updateIsMobile = (event: MediaQueryListEvent) => {
      setIsMobile(event.matches);
    };

    mobileBreakpoint.addEventListener("change", updateIsMobile);
    return () =>
      mobileBreakpoint.removeEventListener("change", updateIsMobile);
  }, []);

  const { isFavorite, toggleFavorite } = useFavorites();

  const { listings, isLoading, error } = useListings();

  // Only published and available listings should appear to tenants.
  const publishedProperties = useMemo(
    () => listings.filter((property) => property.status === "available"),
    [listings],
  );

  // Location suggestions are generated from actual listing data.
  const suggestions = useMemo(() => {
    const query = searchValue.trim().toLowerCase();

    const locations = Array.from(
      new Set(
        publishedProperties.flatMap((property) => [
          property.location,
          property.city,
        ]),
      ),
    );

    return locations
      .filter((location) => location.toLowerCase().includes(query))
      .slice(0, 5)
      .map((location) => ({
        label: location,
        description: "Property location",
      }));
  }, [publishedProperties, searchValue]);

  // Search, filtering and sorting use backend listings.
  const filteredProperties = useMemo(() => {
    const query = searchValue.trim().toLowerCase();

    const filtered = publishedProperties.filter((property) => {
      const matchesSearch =
        !query ||
        property.title.toLowerCase().includes(query) ||
        property.location.toLowerCase().includes(query) ||
        property.city.toLowerCase().includes(query);

      const rent = Number(property.rent) || 0;
      const bedrooms = Number(property.bedrooms) || 0;
      const bathrooms = Number(property.bathrooms) || 0;

      const matchesMinRent =
        !appliedFilters.minRent || rent >= Number(appliedFilters.minRent);

      const matchesMaxRent =
        !appliedFilters.maxRent || rent <= Number(appliedFilters.maxRent);

      const matchesType =
        !appliedFilters.propertyType ||
        property.propertyType === appliedFilters.propertyType;

      const matchesBedrooms =
        !appliedFilters.bedrooms ||
        (appliedFilters.bedrooms === "5+"
          ? bedrooms >= 5
          : bedrooms === Number(appliedFilters.bedrooms));

      const matchesBathrooms =
        !appliedFilters.bathrooms ||
        (appliedFilters.bathrooms === "4+"
          ? bathrooms >= 4
          : bathrooms === Number(appliedFilters.bathrooms));

      const matchesFurnishing =
        !appliedFilters.furnishing ||
        property.furnishing === appliedFilters.furnishing;

      return (
        matchesSearch &&
        matchesMinRent &&
        matchesMaxRent &&
        matchesType &&
        matchesBedrooms &&
        matchesBathrooms &&
        matchesFurnishing
      );
    });

    switch (sortBy) {
      case "rent-low":
        return [...filtered].sort((a, b) => Number(a.rent) - Number(b.rent));

      case "rent-high":
        return [...filtered].sort((a, b) => Number(b.rent) - Number(a.rent));

      case "area":
        return [...filtered].sort((a, b) => Number(b.area) - Number(a.area));

      default:
        return filtered;
    }
  }, [publishedProperties, searchValue, appliedFilters, sortBy]);

  const totalPages = Math.ceil(filteredProperties.length / pageSize);

  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));

  const paginatedProperties = filteredProperties.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize,
  );
  const resultCountText = isLoading
    ? "Loading properties. Please wait..."
    : `${filteredProperties.length} properties found`;

  const handleSearch = () => {
    setCurrentPage(1);
  };

  const handleApplyFilters = () => {
    setAppliedFilters({ ...draftFilters });
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    if (value.trim()) setSearchParams({ search: value }, { replace: true });
    else setSearchParams({}, { replace: true });
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);

    const results = resultsRef.current;
    if (!results) return;

    const targetY = Math.max(
      0,
      results.getBoundingClientRect().top + window.scrollY - 90,
    );
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? "instant"
      : "smooth";

    window.scrollTo({ top: targetY, behavior });
  };

  if (isLandlord) {
    return <Navigate to="/landlord/dashboard" replace />;
  }

  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-[1300px] px-4 py-7 sm:px-6 lg:px-8">
        {/* Page heading */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mb-6 flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:items-end sm:text-left"
        >
          <div className="max-sm:flex max-sm:flex-col max-sm:items-center">
            <div className="mb-2 flex items-center justify-center gap-2 sm:justify-start">
              <Badge variant="brand">Find your next home</Badge>
            </div>

            <h1 className="font-display text-xl font-semibold tracking-tight text-ink sm:text-4xl">
              Explore rental properties
            </h1>

            <p className="mt-2 pt-1 text-sm text-muted sm:text-base">
              Discover places that feel like home.
            </p>
          </div>
        </motion.div>

        {/* Search */}
        <div className="mb-6 rounded-2xl border border-border bg-white p-3 shadow-soft sm:p-4">
          <SearchBar
            value={searchValue}
            onChange={handleSearchChange}
            onSearch={handleSearch}
            suggestions={suggestions}
            placeholder="Search by area, neighbourhood or property name..."
          />
        </div>

        {/* Main content */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* Filters */}
          <aside className="min-w-0">
            <div className="mb-3 flex items-center justify-center gap-2 text-sm font-bold text-ink lg:justify-start">
              <SlidersHorizontal size={17} />
              Refine your search
            </div>

            <FilterPanel
              filters={draftFilters}
              onChange={setDraftFilters}
              onApply={handleApplyFilters}
              onReset={handleResetFilters}
            />
          </aside>

          {/* Results */}
          <section
            ref={resultsRef}
            className="min-w-0 scroll-mt-6"
            aria-busy={isLoading}
          >
            <div className="mb-4 grid grid-cols-2 items-center gap-3 sm:flex sm:justify-between">
              <div className="col-span-2 max-sm:text-center sm:col-span-1">
                <h2 className="text-lg font-bold text-ink">
                  Available properties
                </h2>

                <p
                  className="mt-1 hidden items-center gap-2 text-sm text-muted sm:flex"
                  role={isLoading ? "status" : undefined}
                  aria-live={isLoading ? "polite" : undefined}
                >
                  {isLoading && (
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin rounded-full border-2 border-brand/25 border-t-brand"
                    />
                  )}
                  {resultCountText}
                </p>
              </div>

              <p
                className="flex items-center gap-2 text-sm text-muted sm:hidden"
                role={isLoading ? "status" : undefined}
                aria-live={isLoading ? "polite" : undefined}
              >
                {isLoading && (
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-brand/25 border-t-brand"
                  />
                )}
                {resultCountText}
              </p>

              <div className="contents sm:flex sm:items-center sm:gap-2">
                <div className="flex items-center justify-self-end gap-2">
                  <ArrowDownUp size={16} className="shrink-0 text-muted" />
                  <label
                    htmlFor="property-sort"
                    className="whitespace-nowrap text-sm text-muted"
                  >
                    Sort by
                  </label>
                </div>
                <select
                  id="property-sort"
                  value={sortBy}
                  onChange={(event) => {
                    setSortBy(event.target.value as SortOption);
                    setCurrentPage(1);
                  }}
                  className="col-span-2 w-full min-w-0 rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10 sm:col-span-1 sm:w-auto"
                >
                  <option value="recommended">Recommended</option>
                  <option value="rent-low">Rent: Low to high</option>
                  <option value="rent-high">Rent: High to low</option>
                  <option value="area">Largest area</option>
                </select>
              </div>
            </div>

            {error && !isLoading ? (
              <div className="rounded-2xl border border-danger/20 bg-danger-light p-5 text-center">
                <p className="text-sm font-semibold text-danger">{error}</p>
              </div>
            ) : (
              <PropertyGrid
                properties={paginatedProperties}
                columns={3}
                animateItems={false}
                loading={isLoading}
                skeletonCount={pageSize}
                emptyTitle="No properties found"
                emptyDescription="Try changing your search or adjusting the filters to discover more properties."
                onFavoriteToggle={toggleFavorite}
                isFavorite={isFavorite}
              />
            )}

            {!isLoading && !error && totalPages > 1 && (
              <div className="mt-7 flex justify-center">
                <Pagination
                  currentPage={safeCurrentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                  totalItems={filteredProperties.length}
                  pageSize={pageSize}
                  siblingCount={isMobile ? 0 : 1}
                />
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
