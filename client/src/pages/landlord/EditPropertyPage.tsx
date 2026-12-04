import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ChangeEvent,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  CheckCircle2,
  Home,
  Image as ImageIcon,
  IndianRupee,
  MapPin,
  Ruler,
  Save,
  Upload,
  X,
} from "lucide-react";

import { useListings, type Listing } from "../../hooks/ListingsContext";
import { uploadPropertyImages } from "../../services/propertyService";

interface PropertyForm {
  title: string;
  description: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  rent: string;
  deposit: string;
  bedrooms: string;
  bathrooms: string;
  areaSqFt: string;
  propertyType: string;
  furnishing: string;
  availableFrom: string;
}

interface FormErrors {
  title?: string;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  rent?: string;
  deposit?: string;
  bedrooms?: string;
  bathrooms?: string;
  areaSqFt?: string;
  availableFrom?: string;
  images?: string;
}

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85";

const MAX_IMAGES = 10;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const fieldClassName =
  "w-full rounded-xl border border-border bg-white px-3.5 py-3 text-sm font-medium text-ink outline-none transition placeholder:font-normal placeholder:text-subtle hover:border-border-strong focus:border-brand focus:ring-4 focus:ring-brand/10";

const labelClassName = "mb-1.5 block text-sm font-bold text-ink-secondary";

const getLocalDateString = (date: Date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const today = getLocalDateString();

const getDateInputValue = (value?: string) => {
  if (!value) return getLocalDateString();

  // Preserve date-only strings without timezone conversion.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return getLocalDateString();
  }

  // Convert timestamps into the local date for the date input.
  return getLocalDateString(date);
};

const createInitialForm = (listing?: Listing): PropertyForm => ({
  title: listing?.title ?? "",
  description: listing?.description ?? "",
  address: listing?.location ?? "",
  city: listing?.city ?? "",
  state: listing?.state ?? "",
  pincode: listing?.pincode ?? "",
  rent: listing ? String(listing.rent) : "",
  deposit: listing ? String(listing.deposit ?? 0) : "",
  bedrooms: listing ? String(listing.bedrooms) : "2",
  bathrooms: listing ? String(listing.bathrooms) : "1",
  areaSqFt: listing ? String(listing.area) : "",
  propertyType: listing?.propertyType ?? "Apartment",
  furnishing: listing?.furnishing ?? "Unfurnished",
  availableFrom: getDateInputValue(listing?.availableFrom),
});

function EditPropertyPage() {
  const navigate = useNavigate();
  const { listingId } = useParams();

  const {
    getListingById,
    updateListing,
    updateListingImages,
    isLoading,
  } = useListings();

  const listing = getListingById(listingId ?? "");

  const [form, setForm] = useState<PropertyForm>(() =>
    createInitialForm(listing),
  );

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveStage, setSaveStage] = useState<"details" | "images" | null>(
    null,
  );
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [submitError, setSubmitError] = useState("");
  const initializedListingId = useRef<string | null>(null);

  // Populate the form when listing data becomes available or the route changes.
  useEffect(() => {
    if (!listing || initializedListingId.current === listing.id) return;

    initializedListingId.current = listing.id;
    setForm(createInitialForm(listing));
    setSelectedImages([]);
    setErrors({});
    setSubmitError("");
  }, [listing]);

  const updateField = (field: keyof PropertyForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));

    if (field in errors) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }

    setSubmitError("");
  };

  const validateForm = (): boolean => {
    const nextErrors: FormErrors = {};

    if (form.title.trim().length < 5 || form.title.trim().length > 150) {
      nextErrors.title = "Title must be between 5 and 150 characters.";
    }

    if (
      form.description.trim().length < 20 ||
      form.description.trim().length > 5000
    ) {
      nextErrors.description =
        "Description must be between 20 and 5000 characters.";
    }

    if (form.address.trim().length < 5 || form.address.trim().length > 500) {
      nextErrors.address = "Enter an address between 5 and 500 characters.";
    }

    if (!form.city.trim() || form.city.trim().length > 100) {
      nextErrors.city = "Enter a valid city.";
    }

    if (!form.state.trim() || form.state.trim().length > 100) {
      nextErrors.state = "Enter a valid state.";
    }

    if (form.pincode.trim().length < 4 || form.pincode.trim().length > 12) {
      nextErrors.pincode = "Pincode must be between 4 and 12 characters.";
    }

    const rent = Number(form.rent);

    if (!form.rent.trim() || !Number.isFinite(rent) || rent <= 0) {
      nextErrors.rent = "Enter a valid monthly rent.";
    }

    const deposit = Number(form.deposit);

    if (!form.deposit.trim() || !Number.isFinite(deposit) || deposit < 0) {
      nextErrors.deposit = "Enter a valid deposit amount.";
    }

    const bedrooms = Number(form.bedrooms);

    if (
      form.bedrooms.trim() === "" ||
      !Number.isInteger(bedrooms) ||
      bedrooms < 0 ||
      bedrooms > 50
    ) {
      nextErrors.bedrooms = "Bedrooms must be a whole number from 0 to 50.";
    }

    const bathrooms = Number(form.bathrooms);

    if (
      form.bathrooms.trim() === "" ||
      !Number.isInteger(bathrooms) ||
      bathrooms < 0 ||
      bathrooms > 50
    ) {
      nextErrors.bathrooms = "Bathrooms must be a whole number from 0 to 50.";
    }

    const area = Number(form.areaSqFt);

    if (!form.areaSqFt.trim() || !Number.isInteger(area) || area <= 0) {
      nextErrors.areaSqFt = "Enter a valid whole-number property area.";
    }

    if (
      !form.availableFrom ||
      Number.isNaN(Date.parse(form.availableFrom)) ||
      form.availableFrom < today
    ) {
      nextErrors.availableFrom = "Select today or a future date.";
    }

    const existingImageCount = listing?.images?.length ?? 0;

    if (existingImageCount + selectedImages.length > MAX_IMAGES) {
      nextErrors.images = `A property can have a maximum of ${MAX_IMAGES} images. You currently have ${existingImageCount} existing images and ${selectedImages.length} new images selected.`;
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleImageSelection = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);

    // Reset the input so the same file can be selected again.
    event.target.value = "";

    const existingCount = listing?.images?.length ?? 0;
    const totalSelected = selectedImages.length;
    const availableSlots = MAX_IMAGES - existingCount - totalSelected;

    setErrors((current) => ({ ...current, images: undefined }));

    if (files.length === 0) return;

    if (availableSlots <= 0 || files.length > availableSlots) {
      setErrors((current) => ({
        ...current,
        images: `You can add only ${Math.max(availableSlots, 0)} more image(s).`,
      }));
      return;
    }

    const invalidFile = files.find(
      (file) =>
        !ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE,
    );

    if (invalidFile) {
      setErrors((current) => ({
        ...current,
        images: "Only JPEG, PNG, or WebP images up to 10 MB each are allowed.",
      }));
      return;
    }

    // Accumulate images from successive selections.
    setSelectedImages((current) => [...current, ...files]);
    setSubmitError("");
  };

  const removeSelectedImage = (index: number) => {
    setSelectedImages((current) =>
      current.filter((_, imageIndex) => imageIndex !== index),
    );

    setErrors((current) => ({ ...current, images: undefined }));
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!listing || isSubmitting || !validateForm()) return;

    setIsSubmitting(true);
    setSaveStage("details");
    setSubmitError("");

    try {
      // Only send fields accepted by the backend property update schema.
      // Status and images are managed through their dedicated endpoints.
      await updateListing(listing.id, {
        title: form.title.trim(),
        description: form.description.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        rent: Number(form.rent),
        deposit: Number(form.deposit),
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        areaSqFt: Number(form.areaSqFt),
        propertyType: form.propertyType,
        furnishing: form.furnishing,
        availableFrom: new Date(form.availableFrom).toISOString(),
      });

      // Upload new images separately. Existing images are preserved.
      if (selectedImages.length > 0) {
        setSaveStage("images");
        const uploadedImages = await uploadPropertyImages(
          listing.id,
          selectedImages,
        );
        updateListingImages(listing.id, uploadedImages);
      }

      navigate("/landlord/listings", {
        state: {
          message: "Property details updated successfully.",
        },
      });
    } catch (error) {
      console.error("Unable to update property:", error);

      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to save your changes. Please try again.",
      );

      setSaveStage(null);
      setIsSubmitting(false);
    }
  };

  // Show loading state while the listing context is initially loading.
  if (isLoading && !listing) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-white p-7 text-center shadow-soft">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-light text-brand">
            <Home size={22} />
          </div>

          <h1 className="font-display text-xl font-semibold text-ink sm:text-2xl">
            Loading property
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted">
            Fetching your property details...
          </p>
        </div>
      </main>
    );
  }

  if (!listing) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-white p-7 text-center shadow-soft">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-light text-brand">
            <Home size={22} />
          </div>

          <h1 className="font-display text-xl font-semibold text-ink sm:text-2xl">
            Property not found
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted">
            This listing may have been deleted or the link may be incorrect.
          </p>

          <button
            type="button"
            onClick={() => navigate("/landlord/listings")}
            className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Back to listings
          </button>
        </div>
      </main>
    );
  }

  const previewImage = listing.image || DEFAULT_IMAGE;
  const existingImages = listing.images ?? [];

  return (
    <main className="min-h-screen bg-canvas pb-12">
      <div className="mx-auto w-full max-w-[1120px] px-4 pt-7 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate("/landlord/listings")}
          className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-muted transition hover:text-brand"
        >
          <ArrowLeft size={17} />
          Back to listings
        </button>

        <div className="mb-7 flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:items-end sm:text-left">
          <div className="max-sm:flex max-sm:flex-col max-sm:items-center">
            <div className="mb-2 flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-brand sm:justify-start">
              <Home size={15} />
              Landlord workspace
            </div>

            <h1 className="font-display text-xl font-semibold tracking-tight text-ink sm:text-4xl">
              Edit property
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Update your property information. Your listing status will remain
              unchanged.
            </p>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-white px-3.5 py-2 text-xs font-semibold text-muted max-sm:self-center">
            <span
              className={`h-2 w-2 rounded-full ${
                listing.status === "available"
                  ? "bg-success"
                  : listing.status === "archived"
                    ? "bg-warning"
                    : "bg-subtle"
              }`}
            />
            Current status: {listing.status}
          </span>
        </div>

        <form onSubmit={handleSave}>
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-5">
              {/* Basic information */}
              <section className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6">
                <div className="mb-5 flex items-start gap-3 max-sm:flex-col max-sm:items-center max-sm:text-center">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
                    <Home size={19} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-ink">
                      Basic information
                    </h2>

                    <p className="mt-1 text-xs text-muted">
                      Edit the title, description and property type.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={labelClassName} htmlFor="edit-title">
                      Property title <span className="text-brand">*</span>
                    </label>

                    <input
                      id="edit-title"
                      className={fieldClassName}
                      value={form.title}
                      onChange={(event) =>
                        updateField("title", event.target.value)
                      }
                      placeholder="e.g. Spacious 2 BHK apartment"
                      maxLength={150}
                    />

                    {errors.title && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.title}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      className={labelClassName}
                      htmlFor="edit-description"
                    >
                      Description <span className="text-brand">*</span>
                    </label>

                    <textarea
                      id="edit-description"
                      className={`${fieldClassName} min-h-32 resize-y`}
                      value={form.description}
                      onChange={(event) =>
                        updateField("description", event.target.value)
                      }
                      placeholder="Describe the property, amenities and nearby facilities..."
                      maxLength={5000}
                    />

                    <div className="mt-1 flex justify-between gap-3 max-sm:flex-col">
                      {errors.description ? (
                        <p className="text-xs font-semibold text-danger">
                          {errors.description}
                        </p>
                      ) : (
                        <span className="text-xs text-muted">
                          Minimum 20 characters.
                        </span>
                      )}

                      <span className="shrink-0 text-xs text-muted">
                        {form.description.length}/5000
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClassName} htmlFor="edit-type">
                        Property type
                      </label>

                      <select
                        id="edit-type"
                        className={fieldClassName}
                        value={form.propertyType}
                        onChange={(event) =>
                          updateField("propertyType", event.target.value)
                        }
                      >
                        <option>Apartment</option>
                        <option>Independent House</option>
                        <option>Villa</option>
                        <option>Studio</option>
                        <option>Builder Floor</option>
                        <option>PG</option>
                      </select>
                    </div>

                    <div>
                      <label
                        className={labelClassName}
                        htmlFor="edit-furnishing"
                      >
                        Furnishing
                      </label>

                      <select
                        id="edit-furnishing"
                        className={fieldClassName}
                        value={form.furnishing}
                        onChange={(event) =>
                          updateField("furnishing", event.target.value)
                        }
                      >
                        <option>Unfurnished</option>
                        <option>Semi-furnished</option>
                        <option>Fully furnished</option>
                      </select>
                    </div>
                  </div>
                </div>
              </section>

              {/* Location */}
              <section className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6">
                <div className="mb-5 flex items-start gap-3 max-sm:flex-col max-sm:items-center max-sm:text-center">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
                    <MapPin size={19} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-ink">
                      Property location
                    </h2>

                    <p className="mt-1 text-xs text-muted">
                      Update the complete property address.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={labelClassName} htmlFor="edit-address">
                      Locality / Address <span className="text-brand">*</span>
                    </label>

                    <input
                      id="edit-address"
                      className={fieldClassName}
                      value={form.address}
                      onChange={(event) =>
                        updateField("address", event.target.value)
                      }
                      placeholder="e.g. Whitefield, ITPL Main Road"
                      maxLength={500}
                    />

                    {errors.address && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.address}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClassName} htmlFor="edit-city">
                        City <span className="text-brand">*</span>
                      </label>

                      <input
                        id="edit-city"
                        className={fieldClassName}
                        value={form.city}
                        onChange={(event) =>
                          updateField("city", event.target.value)
                        }
                        placeholder="e.g. Bengaluru"
                        maxLength={100}
                      />

                      {errors.city && (
                        <p className="mt-1.5 text-xs font-semibold text-danger">
                          {errors.city}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className={labelClassName} htmlFor="edit-state">
                        State <span className="text-brand">*</span>
                      </label>

                      <input
                        id="edit-state"
                        className={fieldClassName}
                        value={form.state}
                        onChange={(event) =>
                          updateField("state", event.target.value)
                        }
                        placeholder="e.g. Karnataka"
                        maxLength={100}
                      />

                      {errors.state && (
                        <p className="mt-1.5 text-xs font-semibold text-danger">
                          {errors.state}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className={labelClassName} htmlFor="edit-pincode">
                        Pincode <span className="text-brand">*</span>
                      </label>

                      <input
                        id="edit-pincode"
                        className={fieldClassName}
                        value={form.pincode}
                        onChange={(event) =>
                          updateField("pincode", event.target.value)
                        }
                        placeholder="e.g. 560066"
                        maxLength={12}
                      />

                      {errors.pincode && (
                        <p className="mt-1.5 text-xs font-semibold text-danger">
                          {errors.pincode}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Property details */}
              <section className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6">
                <div className="mb-5 flex items-start gap-3 max-sm:flex-col max-sm:items-center max-sm:text-center">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
                    <Ruler size={19} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-ink">
                      Property details
                    </h2>

                    <p className="mt-1 text-xs text-muted">
                      Update pricing, area and room counts.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClassName} htmlFor="edit-rent">
                      Monthly rent <span className="text-brand">*</span>
                    </label>

                    <div className="relative">
                      <IndianRupee
                        size={16}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                      />

                      <input
                        id="edit-rent"
                        type="number"
                        min="1"
                        className={`${fieldClassName} pl-9`}
                        value={form.rent}
                        onChange={(event) =>
                          updateField("rent", event.target.value)
                        }
                        placeholder="25000"
                      />
                    </div>

                    {errors.rent && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.rent}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClassName} htmlFor="edit-deposit">
                      Security deposit <span className="text-brand">*</span>
                    </label>

                    <div className="relative">
                      <IndianRupee
                        size={16}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                      />

                      <input
                        id="edit-deposit"
                        type="number"
                        min="0"
                        className={`${fieldClassName} pl-9`}
                        value={form.deposit}
                        onChange={(event) =>
                          updateField("deposit", event.target.value)
                        }
                        placeholder="50000"
                      />
                    </div>

                    {errors.deposit && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.deposit}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClassName} htmlFor="edit-area">
                      Area (sq. ft.) <span className="text-brand">*</span>
                    </label>

                    <input
                      id="edit-area"
                      type="number"
                      min="1"
                      step="1"
                      className={fieldClassName}
                      value={form.areaSqFt}
                      onChange={(event) =>
                        updateField("areaSqFt", event.target.value)
                      }
                      placeholder="1200"
                    />

                    {errors.areaSqFt && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.areaSqFt}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClassName} htmlFor="edit-bedrooms">
                      Bedrooms <span className="text-brand">*</span>
                    </label>

                    <div className="relative">
                      <BedDouble
                        size={17}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                      />

                      <input
                        id="edit-bedrooms"
                        type="number"
                        min="0"
                        max="50"
                        step="1"
                        className={`${fieldClassName} pl-9`}
                        value={form.bedrooms}
                        onChange={(event) =>
                          updateField("bedrooms", event.target.value)
                        }
                      />
                    </div>

                    {errors.bedrooms && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.bedrooms}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClassName} htmlFor="edit-bathrooms">
                      Bathrooms <span className="text-brand">*</span>
                    </label>

                    <div className="relative">
                      <Bath
                        size={17}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                      />

                      <input
                        id="edit-bathrooms"
                        type="number"
                        min="0"
                        max="50"
                        step="1"
                        className={`${fieldClassName} pl-9`}
                        value={form.bathrooms}
                        onChange={(event) =>
                          updateField("bathrooms", event.target.value)
                        }
                      />
                    </div>

                    {errors.bathrooms && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.bathrooms}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      className={labelClassName}
                      htmlFor="edit-available-from"
                    >
                      Available from <span className="text-brand">*</span>
                    </label>

                    <input
                      id="edit-available-from"
                      type="date"
                      min={today}
                      className={fieldClassName}
                      value={form.availableFrom}
                      onChange={(event) =>
                        updateField("availableFrom", event.target.value)
                      }
                    />

                    {errors.availableFrom && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.availableFrom}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Property images */}
              <section className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6">
                <div className="mb-5 flex items-start gap-3 max-sm:flex-col max-sm:items-center max-sm:text-center">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
                    <ImageIcon size={19} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-ink">
                      Property images
                    </h2>

                    <p className="mt-1 text-xs text-muted">
                      Add more photos to your listing.
                    </p>
                  </div>
                </div>

                {existingImages.length > 0 && (
                  <div className="mb-4">
                    <p className="mb-2 text-xs font-bold text-ink-secondary">
                      Current images ({existingImages.length}/{MAX_IMAGES})
                    </p>

                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                      {existingImages.map((image) => (
                        <div
                          key={image.id}
                          className="relative aspect-square overflow-hidden rounded-xl border border-border bg-surface-muted"
                        >
                          <img
                            src={image.url}
                            alt="Property"
                            className="h-full w-full object-cover"
                          />

                          {image.isPrimary && (
                            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-brand px-2 py-1 text-[10px] font-bold text-white">
                              Primary
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <label
                  htmlFor="edit-images"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-surface-muted/50 px-4 py-7 text-center transition hover:border-brand hover:bg-brand-light/30"
                >
                  <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-brand-light text-brand">
                    <Upload size={19} />
                  </span>

                  <span className="text-sm font-bold text-ink">
                    Add property photos
                  </span>

                  <span className="mt-1 text-xs text-muted">
                    JPEG, PNG or WebP · Maximum 10 MB per image
                  </span>

                  <input
                    id="edit-images"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    disabled={
                      isSubmitting ||
                      existingImages.length + selectedImages.length >=
                        MAX_IMAGES
                    }
                    onChange={handleImageSelection}
                  />
                </label>

                {selectedImages.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-bold text-ink-secondary">
                      New images selected ({selectedImages.length})
                    </p>

                    {selectedImages.map((file, index) => (
                      <div
                        key={`${file.name}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <ImageIcon
                            size={15}
                            className="shrink-0 text-brand"
                          />

                          <span className="truncate text-xs font-medium text-ink">
                            {file.name}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeSelectedImage(index)}
                          disabled={isSubmitting}
                          className="shrink-0 rounded-md p-1 text-muted transition hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label={`Remove ${file.name}`}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {errors.images && (
                  <p className="mt-2 text-xs font-semibold text-danger">
                    {errors.images}
                  </p>
                )}

                <p className="mt-3 text-xs leading-5 text-muted">
                  Existing photos will be kept. New photos will be uploaded when
                  you save your changes. You can manage primary images, ordering
                  and deletion separately.
                </p>
              </section>
            </div>

            {/* Preview and save */}
            <aside className="space-y-4 lg:sticky lg:top-6">
              <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
                <div className="border-b border-border px-4 py-3.5">
                  <h2 className="text-sm font-extrabold text-ink">
                    Listing preview
                  </h2>

                  <p className="mt-1 text-xs text-muted">
                    Preview your updated details.
                  </p>
                </div>

                <div className="p-4">
                  <div className="aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted">
                    <img
                      src={previewImage}
                      alt="Property preview"
                      className="h-full w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.src = DEFAULT_IMAGE;
                      }}
                    />
                  </div>

                  <div className="mt-3">
                    <p className="line-clamp-2 text-sm font-extrabold text-ink">
                      {form.title || "Your property title"}
                    </p>

                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <MapPin size={13} />
                      {form.address || "Locality"}
                      {form.city ? `, ${form.city}` : ""}
                    </p>

                    <p className="mt-3 text-lg font-extrabold text-brand">
                      {form.rent && Number(form.rent) > 0
                        ? `₹${Number(form.rent).toLocaleString("en-IN")}`
                        : "₹—"}

                      <span className="ml-1 text-xs font-medium text-muted">
                        / month
                      </span>
                    </p>

                    <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-3 text-xs font-semibold text-muted">
                      <span className="flex items-center gap-1">
                        <BedDouble size={14} />
                        {form.bedrooms || "—"} Beds
                      </span>

                      <span className="flex items-center gap-1">
                        <Bath size={14} />
                        {form.bathrooms || "—"} Baths
                      </span>

                      <span className="flex items-center gap-1">
                        <Ruler size={14} />
                        {form.areaSqFt || "—"} sq. ft.
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-border bg-white p-4 shadow-soft">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    size={17}
                    className="mt-0.5 shrink-0 text-success"
                  />

                  <div>
                    <p className="text-sm font-bold text-ink">Ready to save?</p>

                    <p className="mt-1 text-xs leading-5 text-muted">
                      Your property details will be updated. Its current listing
                      status and existing photos will be preserved.
                    </p>
                  </div>
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-danger/20 bg-danger/5 px-3 py-2.5 text-xs font-semibold leading-5 text-danger"
                  >
                    {submitError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-md active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:bg-brand"
                >
                  <Save size={17} />
                  {isSubmitting
                    ? saveStage === "images"
                      ? "Uploading images..."
                      : "Saving changes..."
                    : "Save changes"}
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/landlord/listings")}
                  disabled={isSubmitting}
                  className="mt-2 w-full rounded-xl border border-border px-4 py-2.5 text-sm font-bold text-muted transition hover:border-border-strong hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>
              </section>
            </aside>
          </div>
        </form>
      </div>

      {isSubmitting && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-ink/50 px-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="property-save-title"
          aria-describedby="property-save-description"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-7 text-center shadow-2xl">
            <span
              aria-hidden="true"
              className="mx-auto mb-4 block h-9 w-9 animate-spin rounded-full border-4 border-brand/20 border-t-brand"
            />
            <h2
              id="property-save-title"
              className="text-lg font-extrabold text-ink"
            >
              {saveStage === "images"
                ? "Uploading property images"
                : "Saving property"}
            </h2>
            <p
              id="property-save-description"
              className="mt-2 text-sm leading-6 text-muted"
              role="status"
              aria-live="polite"
            >
              {saveStage === "images"
                ? "Your details are saved. Please wait while the selected images finish uploading."
                : "Please wait while your property details are being saved."}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

export default EditPropertyPage;
