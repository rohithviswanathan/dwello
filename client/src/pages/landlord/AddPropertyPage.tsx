import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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

import { useListings } from "../../hooks/ListingsContext";
import { uploadPropertyImages } from "../../services/propertyService";

// ======================================================
// CONSTANTS
// ======================================================

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85";

const MAX_IMAGES = 10;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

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

// ======================================================
// FORM TYPES
// ======================================================

interface PropertyForm {
  title: string;
  description: string;

  location: string;
  city: string;
  state: string;
  pincode: string;

  rent: string;
  deposit: string;

  bedrooms: string;
  bathrooms: string;
  area: string;

  propertyType: string;
  furnishing: string;

  availableFrom: string;
}

const INITIAL_FORM: PropertyForm = {
  title: "",
  description: "",

  location: "",
  city: "",
  state: "",
  pincode: "",

  rent: "",
  deposit: "",

  bedrooms: "2",
  bathrooms: "1",
  area: "",

  propertyType: "Apartment",
  furnishing: "Unfurnished",

  availableFrom: today,
};

interface FormErrors {
  title?: string;
  description?: string;

  location?: string;
  city?: string;
  state?: string;
  pincode?: string;

  rent?: string;
  deposit?: string;

  bedrooms?: string;
  bathrooms?: string;
  area?: string;

  availableFrom?: string;
  images?: string;
}

type SubmissionStage = "saving" | "uploading" | "publishing" | "refreshing";

// ======================================================
// COMPONENT
// ======================================================

function AddPropertyPage() {
  const navigate = useNavigate();

  const { addListing, updateListing, updateListingStatus, refreshMyListings } =
    useListings();

  const [form, setForm] = useState<PropertyForm>(INITIAL_FORM);

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState("");

  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState<
    "draft" | "available"
  >("available");
  const [submissionStage, setSubmissionStage] =
    useState<SubmissionStage>("saving");

  // Retain the created property ID if image upload or publishing fails.
  // This prevents duplicate property creation on retry.
  const [createdPropertyId, setCreatedPropertyId] = useState<string | null>(
    null,
  );

  // Prevent successfully uploaded images from being uploaded again.
  const [imagesUploaded, setImagesUploaded] = useState(false);

  // ----------------------------------------------------
  // IMAGE PREVIEWS
  // ----------------------------------------------------

  useEffect(() => {
    const urls = selectedImages.map((file) => URL.createObjectURL(file));

    // eslint-disable-next-line react-hooks/set-state-in-effect -- Keep blob preview URLs in sync with selected files.
    setPreviewUrls(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selectedImages]);

  useEffect(() => {
    if (!isSubmitting) {
      return;
    }

    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", warnBeforeUnload);

    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [isSubmitting]);

  // ----------------------------------------------------
  // FORM FIELD UPDATES
  // ----------------------------------------------------

  const updateField = (field: keyof PropertyForm, value: string) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (field in errors) {
      setErrors((current) => ({
        ...current,
        [field]: undefined,
      }));
    }

    setSubmitError("");
  };

  // ----------------------------------------------------
  // IMAGE SELECTION
  // ----------------------------------------------------

  const handleImageSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);

    event.target.value = "";

    if (imagesUploaded) {
      return;
    }

    setErrors((current) => ({
      ...current,
      images: undefined,
    }));

    setSubmitError("");

    if (files.length === 0) {
      return;
    }

    const combinedFiles = [...selectedImages, ...files];

    if (combinedFiles.length > MAX_IMAGES) {
      setErrors((current) => ({
        ...current,
        images: `You can upload a maximum of ${MAX_IMAGES} images.`,
      }));

      return;
    }

    const invalidFile = files.find(
      (file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type),
    );

    if (invalidFile) {
      setErrors((current) => ({
        ...current,
        images: "Only JPEG, PNG and WebP images are allowed.",
      }));

      return;
    }

    const oversizedFile = files.find((file) => file.size > MAX_FILE_SIZE);

    if (oversizedFile) {
      setErrors((current) => ({
        ...current,
        images: "Each image must be smaller than 10 MB.",
      }));

      return;
    }

    setSelectedImages(combinedFiles);
  };

  const removeImage = (index: number) => {
    if (imagesUploaded) {
      return;
    }

    setSelectedImages((current) =>
      current.filter((_, imageIndex) => imageIndex !== index),
    );

    setErrors((current) => ({
      ...current,
      images: undefined,
    }));
  };

  // ----------------------------------------------------
  // VALIDATION
  // ----------------------------------------------------

  const validateForm = (): boolean => {
    const nextErrors: FormErrors = {};

    if (form.title.trim().length < 5) {
      nextErrors.title = "Title must contain at least 5 characters.";
    } else if (form.title.trim().length > 150) {
      nextErrors.title = "Title cannot exceed 150 characters.";
    }

    if (form.description.trim().length < 20) {
      nextErrors.description =
        "Description must contain at least 20 characters.";
    } else if (form.description.trim().length > 5000) {
      nextErrors.description = "Description cannot exceed 5000 characters.";
    }

    if (form.location.trim().length < 5) {
      nextErrors.location = "Enter an address with at least 5 characters.";
    } else if (form.location.trim().length > 500) {
      nextErrors.location = "Address cannot exceed 500 characters.";
    }

    if (!form.city.trim() || form.city.trim().length > 100) {
      nextErrors.city = "Enter a valid city.";
    }

    if (!form.state.trim() || form.state.trim().length > 100) {
      nextErrors.state = "Enter a valid state.";
    }

    if (form.pincode.trim().length < 4 || form.pincode.trim().length > 12) {
      nextErrors.pincode = "Enter a valid pincode.";
    }

    if (
      !form.rent ||
      !Number.isFinite(Number(form.rent)) ||
      Number(form.rent) <= 0
    ) {
      nextErrors.rent = "Enter a valid monthly rent.";
    }

    if (
      form.deposit === "" ||
      !Number.isFinite(Number(form.deposit)) ||
      Number(form.deposit) < 0
    ) {
      nextErrors.deposit = "Enter a valid security deposit.";
    }

    const bedrooms = Number(form.bedrooms);
    const bathrooms = Number(form.bathrooms);
    const area = Number(form.area);

    if (
      form.bedrooms === "" ||
      !Number.isInteger(bedrooms) ||
      bedrooms < 0 ||
      bedrooms > 50
    ) {
      nextErrors.bedrooms = "Enter a valid bedroom count (0–50).";
    }

    if (
      form.bathrooms === "" ||
      !Number.isInteger(bathrooms) ||
      bathrooms < 0 ||
      bathrooms > 50
    ) {
      nextErrors.bathrooms = "Enter a valid bathroom count (0–50).";
    }

    if (form.area === "" || !Number.isInteger(area) || area <= 0) {
      nextErrors.area = "Enter a valid area in square feet.";
    }

    if (
      !form.availableFrom ||
      Number.isNaN(Date.parse(form.availableFrom)) ||
      form.availableFrom < today
    ) {
      nextErrors.availableFrom = "Select today or a future date.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  // ----------------------------------------------------
  // SUBMIT PROPERTY
  // ----------------------------------------------------

  const handleSubmit = async (status: "draft" | "available") => {
    if (isSubmitting || !validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setSubmissionStatus(status);
    setSubmissionStage("saving");
    setSubmitError("");

    try {
      const propertyData = {
        title: form.title.trim(),
        description: form.description.trim(),

        propertyType: form.propertyType,
        furnishing: form.furnishing,

        rent: Number(form.rent),
        deposit: Number(form.deposit),

        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        areaSqFt: Number(form.area),

        address: form.location.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),

        availableFrom: new Date(
          `${form.availableFrom}T00:00:00.000Z`,
        ).toISOString(),
      };

      // STEP 1: Create the property or update the existing draft.
      let propertyId = createdPropertyId;

      if (!propertyId) {
        const createdProperty = await addListing(propertyData);

        propertyId = createdProperty.id;

        setCreatedPropertyId(propertyId);
      } else {
        await updateListing(propertyId, propertyData);
      }

      // STEP 2: Upload images after property creation.
      if (!imagesUploaded && selectedImages.length > 0) {
        setSubmissionStage("uploading");
        await uploadPropertyImages(propertyId, selectedImages);
        setImagesUploaded(true);
      }

      // STEP 3: Publish only after image uploads succeed.
      if (status === "available") {
        setSubmissionStage("publishing");
        await updateListingStatus(propertyId, "available");
      }

      // STEP 4: Refresh landlord listings to synchronize the latest property data.
      setSubmissionStage("refreshing");
      try {
        await refreshMyListings();
      } catch (refreshError) {
        console.error(
          "Property was saved, but listing refresh failed:",
          refreshError,
        );
      }

      navigate("/landlord/listings", {
        state: {
          message:
            status === "draft"
              ? "Property saved as a draft."
              : "Property published successfully.",
        },
      });
    } catch (error) {
      console.error("Unable to save property:", error);

      const apiError = error as {
        response?: {
          data?: {
            message?: string;
            errors?: Array<{ field?: string; message?: string }>;
          };
        };
      };
      const errorMessage =
        apiError.response?.data?.message ||
        (error instanceof Error
          ? error.message
          : "Something went wrong while saving your property. Please try again.");
      const validationDetails = apiError.response?.data?.errors
        ?.map(({ field, message }) =>
          field && message ? `${field}: ${message}` : message,
        )
        .filter(Boolean)
        .join(" ");

      setSubmitError(
        validationDetails
          ? `${errorMessage} ${validationDetails}`
          : errorMessage,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ----------------------------------------------------
  // PREVIEW
  // ----------------------------------------------------

  const previewImage = previewUrls[0] || DEFAULT_IMAGE;

  const formattedRent = form.rent
    ? `₹${Number(form.rent).toLocaleString("en-IN")}`
    : "₹—";

  // ----------------------------------------------------
  // RENDER
  // ----------------------------------------------------

  return (
    <main className="min-h-screen bg-canvas pb-12">
      <div className="mx-auto w-full max-w-[1120px] px-4 pt-7 sm:px-6 lg:px-8">
        {/* Page heading */}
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
              Add a property
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Add the details of your rental property. You can save it privately
              as a draft or publish it for tenants to discover.
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-white px-3.5 py-2 text-xs font-semibold text-muted max-sm:self-center">
            <span className="h-2 w-2 rounded-full bg-success" />
            Changes are saved to your account
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit("available");
          }}
        >
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            {/* ==================================================
                MAIN FORM
            ================================================== */}

            <div className="space-y-5">
              {/* BASIC INFORMATION */}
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
                      Give your property a clear and descriptive title.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={labelClassName} htmlFor="property-title">
                      Property title <span className="text-brand">*</span>
                    </label>

                    <input
                      id="property-title"
                      className={fieldClassName}
                      placeholder="e.g. Spacious 2 BHK apartment near metro"
                      value={form.title}
                      onChange={(event) =>
                        updateField("title", event.target.value)
                      }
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
                      htmlFor="property-description"
                    >
                      Property description <span className="text-brand">*</span>
                    </label>

                    <textarea
                      id="property-description"
                      rows={5}
                      maxLength={5000}
                      className={fieldClassName}
                      placeholder="Describe the property, its interiors, nearby facilities, amenities and what makes it a great place to live..."
                      value={form.description}
                      onChange={(event) =>
                        updateField("description", event.target.value)
                      }
                    />

                    <div className="mt-1.5 flex justify-between gap-3 max-sm:flex-col">
                      {errors.description ? (
                        <p className="text-xs font-semibold text-danger">
                          {errors.description}
                        </p>
                      ) : (
                        <p className="text-xs text-muted">
                          Minimum 20 characters.
                        </p>
                      )}

                      <span className="shrink-0 text-xs text-muted">
                        {form.description.length}/5000
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClassName} htmlFor="property-type">
                        Property type
                      </label>

                      <select
                        id="property-type"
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
                      <label className={labelClassName} htmlFor="furnishing">
                        Furnishing
                      </label>

                      <select
                        id="furnishing"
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

              {/* PROPERTY LOCATION */}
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
                      Help tenants understand where the property is located.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      className={labelClassName}
                      htmlFor="property-location"
                    >
                      Locality / Full address{" "}
                      <span className="text-brand">*</span>
                    </label>

                    <input
                      id="property-location"
                      className={fieldClassName}
                      placeholder="e.g. 12th Main Road, Whitefield"
                      value={form.location}
                      onChange={(event) =>
                        updateField("location", event.target.value)
                      }
                      maxLength={500}
                    />

                    {errors.location && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.location}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClassName} htmlFor="property-city">
                        City <span className="text-brand">*</span>
                      </label>

                      <input
                        id="property-city"
                        className={fieldClassName}
                        placeholder="e.g. Bengaluru"
                        value={form.city}
                        onChange={(event) =>
                          updateField("city", event.target.value)
                        }
                        maxLength={100}
                      />

                      {errors.city && (
                        <p className="mt-1.5 text-xs font-semibold text-danger">
                          {errors.city}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        className={labelClassName}
                        htmlFor="property-state"
                      >
                        State <span className="text-brand">*</span>
                      </label>

                      <input
                        id="property-state"
                        className={fieldClassName}
                        placeholder="e.g. Karnataka"
                        value={form.state}
                        onChange={(event) =>
                          updateField("state", event.target.value)
                        }
                        maxLength={100}
                      />

                      {errors.state && (
                        <p className="mt-1.5 text-xs font-semibold text-danger">
                          {errors.state}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        className={labelClassName}
                        htmlFor="property-pincode"
                      >
                        Pincode <span className="text-brand">*</span>
                      </label>

                      <input
                        id="property-pincode"
                        className={fieldClassName}
                        placeholder="e.g. 560066"
                        value={form.pincode}
                        onChange={(event) =>
                          updateField("pincode", event.target.value)
                        }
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

              {/* PROPERTY DETAILS */}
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
                      Add the essential details tenants want to know.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClassName} htmlFor="property-rent">
                      Monthly rent <span className="text-brand">*</span>
                    </label>

                    <div className="relative">
                      <IndianRupee
                        size={16}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                      />

                      <input
                        id="property-rent"
                        type="number"
                        min="1"
                        step="any"
                        className={`${fieldClassName} pl-9`}
                        placeholder="25000"
                        value={form.rent}
                        onChange={(event) =>
                          updateField("rent", event.target.value)
                        }
                      />
                    </div>

                    {errors.rent && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.rent}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      className={labelClassName}
                      htmlFor="property-deposit"
                    >
                      Security deposit <span className="text-brand">*</span>
                    </label>

                    <div className="relative">
                      <IndianRupee
                        size={16}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                      />

                      <input
                        id="property-deposit"
                        type="number"
                        min="0"
                        step="any"
                        className={`${fieldClassName} pl-9`}
                        placeholder="50000"
                        value={form.deposit}
                        onChange={(event) =>
                          updateField("deposit", event.target.value)
                        }
                      />
                    </div>

                    {errors.deposit && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.deposit}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClassName} htmlFor="property-area">
                      Area (sq. ft.) <span className="text-brand">*</span>
                    </label>

                    <input
                      id="property-area"
                      type="number"
                      min="1"
                      step="1"
                      className={fieldClassName}
                      placeholder="1200"
                      value={form.area}
                      onChange={(event) =>
                        updateField("area", event.target.value)
                      }
                    />

                    {errors.area && (
                      <p className="mt-1.5 text-xs font-semibold text-danger">
                        {errors.area}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      className={labelClassName}
                      htmlFor="property-bedrooms"
                    >
                      Bedrooms <span className="text-brand">*</span>
                    </label>

                    <div className="relative">
                      <BedDouble
                        size={17}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                      />

                      <input
                        id="property-bedrooms"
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
                    <label
                      className={labelClassName}
                      htmlFor="property-bathrooms"
                    >
                      Bathrooms <span className="text-brand">*</span>
                    </label>

                    <div className="relative">
                      <Bath
                        size={17}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                      />

                      <input
                        id="property-bathrooms"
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
                      htmlFor="property-available-from"
                    >
                      Available from <span className="text-brand">*</span>
                    </label>

                    <input
                      id="property-available-from"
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

              {/* PROPERTY IMAGES */}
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
                      Upload photos to showcase your property.
                    </p>
                  </div>
                </div>

                <label
                  htmlFor="property-images"
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border-strong bg-surface-muted/50 px-5 py-8 text-center transition ${
                    imagesUploaded
                      ? "cursor-not-allowed opacity-60"
                      : "hover:border-brand/50 hover:bg-brand-soft/40"
                  }`}
                >
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-brand shadow-sm">
                    <Upload size={21} />
                  </div>

                  <p className="text-sm font-bold text-ink">
                    {imagesUploaded
                      ? "Images uploaded successfully"
                      : "Click to upload property images"}
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    JPEG, PNG or WebP · Maximum 10 MB per image
                  </p>

                  <p className="mt-2 text-xs font-semibold text-brand">
                    {selectedImages.length}/{MAX_IMAGES} images selected
                  </p>

                  <input
                    id="property-images"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={isSubmitting || imagesUploaded}
                    className="hidden"
                    onChange={handleImageSelection}
                  />
                </label>

                {errors.images && (
                  <p className="mt-2 text-xs font-semibold text-danger">
                    {errors.images}
                  </p>
                )}

                {selectedImages.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {selectedImages.map((file, index) => (
                      <div
                        key={`${file.name}-${index}`}
                        className="group relative overflow-hidden rounded-xl border border-border bg-surface-muted"
                      >
                        <div className="aspect-[4/3]">
                          <img
                            src={previewUrls[index]}
                            alt={file.name}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        {!imagesUploaded && (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => removeImage(index)}
                            aria-label={`Remove ${file.name}`}
                            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white opacity-100 transition hover:bg-danger sm:opacity-0 sm:group-hover:opacity-100"
                          >
                            <X size={14} />
                          </button>
                        )}

                        <div className="truncate px-2 py-2 text-[11px] font-semibold text-ink-secondary">
                          {file.name}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <p className="mt-3 text-xs leading-5 text-muted">
                  You can upload up to 10 images. The first uploaded image will
                  automatically become the primary listing image.
                </p>
              </section>
            </div>

            {/* ==================================================
                SIDEBAR
            ================================================== */}

            <aside className="space-y-4 lg:sticky lg:top-6">
              {/* LISTING PREVIEW */}
              <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
                <div className="border-b border-border px-4 py-3.5">
                  <h2 className="text-sm font-extrabold text-ink">
                    Listing preview
                  </h2>

                  <p className="mt-1 text-xs text-muted">
                    A quick look at your property.
                  </p>
                </div>

                <div className="p-4">
                  <div className="aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted">
                    <img
                      src={previewImage}
                      alt="Property preview"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="mt-3">
                    <p className="line-clamp-2 text-sm font-extrabold text-ink">
                      {form.title.trim() || "Your property title"}
                    </p>

                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <MapPin size={13} />

                      {form.location || "Locality"}
                      {form.city ? `, ${form.city}` : ""}
                    </p>

                    <p className="mt-3 text-lg font-extrabold text-brand">
                      {formattedRent}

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
                        {form.area || "—"} sq. ft.
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* SUBMISSION ACTIONS */}
              <section className="rounded-2xl border border-border bg-white p-4 shadow-soft">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    size={17}
                    className="mt-0.5 shrink-0 text-success"
                  />

                  <div>
                    <p className="text-sm font-bold text-ink">
                      Ready when you are
                    </p>

                    <p className="mt-1 text-xs leading-5 text-muted">
                      Save privately as a draft, or publish now to make this
                      property visible to tenants.
                    </p>
                  </div>
                </div>

                {createdPropertyId && (
                  <div className="mt-3 rounded-lg border border-border bg-surface-muted px-3 py-2">
                    <p className="text-xs font-semibold text-muted">
                      Property created. You can safely retry the remaining steps
                      without creating another listing.
                    </p>
                  </div>
                )}

                {submitError && (
                  <div
                    role="alert"
                    className="mt-3 rounded-lg border border-danger/20 bg-danger/5 px-3 py-2.5"
                  >
                    <p className="text-xs font-semibold leading-5 text-danger">
                      {submitError}
                    </p>
                  </div>
                )}

                <div className="mt-4 space-y-2.5">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handleSubmit("draft")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-white px-4 py-3 text-sm font-extrabold text-ink-secondary transition hover:border-brand/40 hover:bg-brand-soft hover:text-brand disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border-strong disabled:hover:bg-white disabled:hover:text-ink-secondary"
                  >
                    <Save size={16} />

                    {isSubmitting ? "Saving..." : "Save as draft"}
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-md active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:bg-brand"
                  >
                    <CheckCircle2 size={17} />

                    {isSubmitting ? "Processing..." : "Publish property"}
                  </button>
                </div>
              </section>

              <p className="px-1 text-center text-[11px] leading-5 text-muted">
                You can edit your property, manage images or change its status
                later from Manage Listings.
              </p>
            </aside>
          </div>
        </form>
      </div>

      {isSubmitting && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="property-submit-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white px-6 py-8 text-center shadow-hover">
            <div className="mx-auto mb-5 h-12 w-12 animate-spin rounded-full border-4 border-brand/20 border-t-brand" />

            <h2
              id="property-submit-title"
              className="text-lg font-extrabold text-ink"
            >
              {submissionStatus === "available"
                ? "Publishing your property"
                : "Saving your draft"}
            </h2>

            <p
              role="status"
              aria-live="polite"
              className="mt-2 text-sm leading-6 text-muted"
            >
              {submissionStage === "saving" &&
                "Saving your property details..."}
              {submissionStage === "uploading" &&
                `Uploading ${selectedImages.length} ${
                  selectedImages.length === 1 ? "photo" : "photos"
                }...`}
              {submissionStage === "publishing" &&
                "Making your property visible to tenants..."}
              {submissionStage === "refreshing" && "Finishing up..."}
            </p>

            <p className="mt-4 text-xs leading-5 text-muted">
              Please keep this page open. Uploading large photos can take a
              little while.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

export default AddPropertyPage;
