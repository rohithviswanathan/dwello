import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Heart,
  MapPin,
  Maximize,
  ShieldCheck,
  LockKeyhole,
  Home,
} from "lucide-react";
import { motion } from "motion/react";

import PropertyGallery from "../../components/property/PropertyGallery";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import { useFavorites } from "../../hooks/FavouritesContext";
import { useEnquiries } from "../../hooks/EnquiriesContext";
import { useListings } from "../../hooks/ListingsContext";
import { useAuth } from "../../hooks/AuthContext";

export default function PropertyDetailsPage() {
  const { propertyId } = useParams();
  const navigate = useNavigate();

  const { getListingById, isLoading } = useListings();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { addEnquiry } = useEnquiries();
  const { user } = useAuth();

  const [enquirySubmitted, setEnquirySubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [enquiryError, setEnquiryError] = useState<string | null>(null);

  const property = getListingById(propertyId ?? "");

  const isTenant = user?.role === "tenant";
  const isLandlord = user?.role === "landlord";
  const isGuest = !user;

  const propertyPath = `/properties/${propertyId}`;

  const formatRent = (amount: number) =>
    `₹${Number(amount).toLocaleString("en-IN")}`;

  const handleAuthenticationRedirect = (
    path: "/login" | "/register",
    message = "Please sign in or create a tenant account to enquire about this property.",
  ) => {
    navigate(path, {
      state: {
        from: propertyPath,
        message,
      },
    });
  };

  const handleFavoriteClick = () => {
    if (!property) return;

    if (isGuest) {
      handleAuthenticationRedirect(
        "/login",
        "Please sign in to save this property to your favorites.",
      );
      return;
    }

    void toggleFavorite(property.id);
  };

  const handleEnquirySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting || !isTenant || !property) return;

    if (property.status !== "available") {
      setEnquiryError(
        "This property is currently unavailable for new enquiries.",
      );
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);
    const message = String(formData.get("message") ?? "").trim();

    if (!message) {
      setEnquiryError("Please enter a message before submitting.");
      return;
    }

    if (message.length > 2000) {
      setEnquiryError("Your message cannot exceed 2000 characters.");
      return;
    }

    setIsSubmitting(true);
    setEnquiryError(null);

    try {
      await addEnquiry({
        propertyId: property.id,
        message,
      });

      setEnquirySubmitted(true);
      form.reset();
    } catch (error) {
      setEnquiryError(
        error instanceof Error
          ? error.message
          : "Unable to send your enquiry. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLandlord) {
    return <Navigate to="/landlord/dashboard" replace />;
  }

  if (isLoading) {
    return (
      <main
        className="flex min-h-[65vh] items-center justify-center bg-canvas px-5"
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <span
            aria-hidden="true"
            className="h-8 w-8 animate-spin rounded-full border-4 border-brand/20 border-t-brand"
          />
          <p className="text-sm font-medium text-muted">
            Loading property details...
          </p>
        </div>
      </main>
    );
  }

  if (!property || property.status !== "available") {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-canvas px-5">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-light text-brand">
            <MapPin size={28} />
          </div>

          <h1 className="font-display text-xl font-semibold text-ink sm:text-3xl">
            Property not found
          </h1>

          <p className="mt-3 text-sm leading-6 text-muted">
            This property may have been removed, unpublished, or the link may be
            incorrect.
          </p>

          <Button
            variant="primary"
            className="mt-6"
            onClick={() => navigate("/properties")}
          >
            Browse properties
          </Button>
        </div>
      </main>
    );
  }

  const saved = isFavorite(property.id);
  const rent = Number(property.rent) || 0;
  const deposit = Number(property.deposit) || 0;
  const area = Number(property.area) || 0;

  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Back navigation */}
        <button
          type="button"
          onClick={() => navigate("/properties")}
          className="mb-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-muted transition hover:text-brand max-sm:w-full"
        >
          <ArrowLeft size={17} />
          Back to properties
        </button>

        {/* Property heading */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mb-5 flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:items-start sm:text-left"
        >
          <div className="max-sm:flex max-sm:flex-col max-sm:items-center">
            <div className="mb-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <Badge variant="success">Available for rent</Badge>
            </div>

            <h1 className="pb-1 text-xl font-semibold text-ink sm:text-3xl">
              {property.title}
            </h1>

            <p className="mt-2 flex items-center justify-center gap-2 text-sm text-muted sm:justify-start">
              <MapPin size={16} />
              {property.location}, {property.city}
            </p>
          </div>

          <button
            type="button"
            onClick={handleFavoriteClick}
            aria-pressed={saved}
            aria-label={
              saved ? "Remove property from saved properties" : "Save property"
            }
            className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition max-sm:w-full ${
              saved
                ? "border-brand bg-brand-light text-brand"
                : "border-border bg-white text-ink hover:border-brand hover:text-brand"
            }`}
          >
            <Heart size={17} fill={saved ? "currentColor" : "none"} />
            {saved ? "Saved" : "Save property"}
          </button>
        </motion.div>

        {/* Actual property image */}
        <PropertyGallery
          title={property.title}
          images={
            property.galleryImages?.length
              ? property.galleryImages
              : property.image
                ? [property.image]
                : []
          }
        />

        {/* Main content */}
        <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Property information */}
          <div className="min-w-0 space-y-6">
            {/* Key details */}
            <section className="rounded-xl border border-border bg-white p-5 shadow-soft">
              <h2 className="pb-1 text-lg font-bold text-ink">
                Property overview
              </h2>

              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="flex items-center gap-3">
                  <BedDouble className="shrink-0 text-brand" size={21} />
                  <div>
                    <p className="text-lg font-bold text-ink">
                      {property.bedrooms}
                    </p>
                    <p className="text-xs text-muted">Bedrooms</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Bath className="shrink-0 text-brand" size={21} />
                  <div>
                    <p className="text-lg font-bold text-ink">
                      {property.bathrooms}
                    </p>
                    <p className="text-xs text-muted">Bathrooms</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Maximize className="shrink-0 text-brand" size={21} />
                  <div>
                    <p className="text-lg font-bold text-ink">
                      {area.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-muted">Sq. ft.</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <ShieldCheck className="shrink-0 text-brand" size={21} />
                  <div>
                    <p className="text-sm font-bold text-ink">
                      {property.furnishing}
                    </p>
                    <p className="text-xs text-muted">Furnishing</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Property details */}
            <section className="rounded-xl border border-border bg-white p-5 shadow-soft">
              <h2 className="text-lg font-bold text-ink">Property details</h2>

              <div className="mt-4 divide-y divide-border">
                <div className="flex items-center justify-between gap-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-muted">
                    <Home size={16} />
                    Property type
                  </span>
                  <span className="text-right font-semibold text-ink">
                    {property.propertyType}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-muted">
                    <ShieldCheck size={16} />
                    Furnishing
                  </span>
                  <span className="text-right font-semibold text-ink">
                    {property.furnishing}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-muted">
                    <BedDouble size={16} />
                    Bedrooms
                  </span>
                  <span className="text-right font-semibold text-ink">
                    {property.bedrooms}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-muted">
                    <Bath size={16} />
                    Bathrooms
                  </span>
                  <span className="text-right font-semibold text-ink">
                    {property.bathrooms}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-3 text-sm">
                  <span className="flex items-center gap-2 text-muted">
                    <Maximize size={16} />
                    Built-up area
                  </span>
                  <span className="text-right font-semibold text-ink">
                    {area.toLocaleString("en-IN")} sq. ft.
                  </span>
                </div>
              </div>
            </section>

            {/* Location */}
            <section className="rounded-xl border border-border bg-white p-5 shadow-soft">
              <h2 className="text-lg font-bold text-ink">Location</h2>

              <div className="mt-4 flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
                  <MapPin size={19} />
                </div>

                <div>
                  <p className="font-semibold text-ink">{property.location}</p>
                  <p className="mt-1 text-sm text-muted">{property.city}</p>
                </div>
              </div>
            </section>
          </div>

          {/* Rental information and enquiry */}
          <aside className="min-w-0 lg:sticky lg:top-24">
            <div className="rounded-xl border border-border bg-white p-5 shadow-card">
              <p className="pb-1 text-sm text-muted">Monthly rent</p>

              <p className="mt-1 text-3xl font-extrabold text-ink">
                {formatRent(rent)}
                <span className="ml-1 text-sm font-medium text-muted">
                  / month
                </span>
              </p>

              <div className="my-5 border-t border-border" />

              <div className="flex justify-between gap-3 text-sm">
                <span className="text-muted">Property type</span>
                <span className="text-right font-semibold text-ink">
                  {property.propertyType}
                </span>
              </div>

              <div className="mt-4 flex justify-between gap-3 text-sm">
                <span className="text-muted">Furnishing</span>
                <span className="text-right font-semibold text-ink">
                  {property.furnishing}
                </span>
              </div>

              <div className="mt-4 flex justify-between gap-3 text-sm">
                <span className="text-muted">Security deposit</span>
                <span className="text-right font-semibold text-ink">
                  {deposit > 0 ? formatRent(deposit) : "Not specified"}
                </span>
              </div>

              <div className="my-5 border-t border-border" />

              <h2 className="pb-1 text-base font-bold text-ink">
                Interested in this property?
              </h2>

              <p className="mt-1 text-sm leading-6 text-muted">
                {isTenant
                  ? "Send an enquiry to let the landlord know you're interested."
                  : isGuest
                    ? "Create an account or sign in as a tenant to enquire about this property."
                    : "Landlord accounts cannot submit tenant enquiries."}
              </p>

              {/* Successful enquiry */}
              {enquirySubmitted ? (
                <div className="mt-4 rounded-lg border border-success/20 bg-success-light p-4">
                  <p className="font-bold text-success">
                    Enquiry submitted successfully!
                  </p>

                  <p className="mt-1 text-sm text-ink-secondary">
                    Your enquiry has been sent to the property owner. You can
                    track its status from your enquiries page.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setEnquirySubmitted(false);
                      setEnquiryError(null);
                    }}
                    className="mt-3 text-sm font-semibold text-success underline"
                  >
                    Send another enquiry
                  </button>
                </div>
              ) : isTenant ? (
                <form onSubmit={handleEnquirySubmit} className="mt-4 space-y-3">
                  <div>
                    <label
                      htmlFor="enquiry-name"
                      className="mb-1.5 block text-sm font-semibold text-ink"
                    >
                      Your name
                    </label>

                    <input
                      id="enquiry-name"
                      name="name"
                      type="text"
                      value={user.name}
                      readOnly
                      className="w-full cursor-not-allowed rounded-lg border border-border bg-surface-muted px-3 py-2.5 text-sm text-muted outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="enquiry-email"
                      className="mb-1.5 block text-sm font-semibold text-ink"
                    >
                      Email address
                    </label>

                    <input
                      id="enquiry-email"
                      name="email"
                      type="email"
                      value={user.email}
                      readOnly
                      className="w-full cursor-not-allowed rounded-lg border border-border bg-surface-muted px-3 py-2.5 text-sm text-muted outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="enquiry-message"
                      className="mb-1.5 block text-sm font-semibold text-ink"
                    >
                      Message
                    </label>

                    <textarea
                      id="enquiry-message"
                      name="message"
                      rows={4}
                      maxLength={2000}
                      required
                      placeholder="Tell the landlord a little about your requirements..."
                      disabled={isSubmitting}
                      className="w-full resize-y rounded-lg border border-border bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10 disabled:cursor-not-allowed disabled:bg-surface-muted"
                    />

                    <p className="mt-1 text-right text-xs text-muted">
                      Maximum 2000 characters
                    </p>
                  </div>

                  {enquiryError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-danger/20 bg-danger-light px-3 py-2.5 text-sm text-danger"
                    >
                      {enquiryError}
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Sending enquiry..." : "Send enquiry"}
                  </Button>
                </form>
              ) : isGuest ? (
                <div className="mt-4 rounded-xl border border-brand/15 bg-brand-soft p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-light text-brand">
                    <LockKeyhole size={19} />
                  </div>

                  <h3 className="mt-3 pt-3 pl-0.5 text-base font-bold text-ink">
                    Sign in to enquire
                  </h3>

                  <p className="mt-1 pt-1 pl-0.5 text-xs leading-5 text-muted">
                    Join Dwello to contact landlords, track your enquiries, and
                    manage your rental interests.
                  </p>

                  <Button
                    variant="primary"
                    className="mt-4 w-full"
                    onClick={() => handleAuthenticationRedirect("/register")}
                  >
                    Create tenant account
                  </Button>

                  <Button
                    variant="outline"
                    className="mt-3 w-full"
                    onClick={() => handleAuthenticationRedirect("/login")}
                  >
                    Already have an account? Sign in
                  </Button>
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-border bg-surface-muted p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-muted">
                    <LockKeyhole size={19} />
                  </div>

                  <p className="mt-3 pt-1.5 text-sm font-bold text-ink">
                    Tenant access only
                  </p>

                  <p className="mt-1 pt-1 text-xs leading-5 text-muted">
                    Enquiries are available to tenant accounts. You can manage
                    your own property listings and incoming enquiries from your
                    landlord dashboard.
                  </p>

                  <Button
                    variant="outline"
                    className="mt-4 w-full"
                    onClick={() => navigate("/landlord/dashboard")}
                  >
                    Go to landlord dashboard
                  </Button>
                </div>
              )}

              <p className="mt-3 pt-3 text-center text-xs text-muted">
                No payment required to send an enquiry.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
