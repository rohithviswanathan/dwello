import { useState, type SyntheticEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  House,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
} from "lucide-react";

import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import { useAuth, type UserRole } from "../../hooks/AuthContext";

type RegisterField =
  | "name"
  | "email"
  | "phone"
  | "password"
  | "confirmPassword"
  | "acceptedTerms";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [role, setRole] = useState<UserRole>("tenant");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<RegisterField, string>>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field: keyof typeof formData, value: string) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));

    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setError("");
  };

  const focusField = (field: RegisterField) => {
    window.requestAnimationFrame(() => {
      document.getElementById(field)?.focus();
    });
  };

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting) return;

    const nextFieldErrors: Partial<Record<RegisterField, string>> = {};
    if (!formData.name.trim()) {
      nextFieldErrors.name = "Please enter your full name.";
    }

    if (!formData.email.trim()) {
      nextFieldErrors.email = "Please enter your email address.";
    }

    if (formData.password.length < 8) {
      nextFieldErrors.password = "Password must contain at least 8 characters.";
    }

    if (formData.password !== formData.confirmPassword) {
      nextFieldErrors.confirmPassword =
        "Passwords do not match. Please try again.";
    }

    if (!acceptedTerms) {
      nextFieldErrors.acceptedTerms =
        "Please accept the Terms of Service and Privacy Policy.";
    }

    setFieldErrors(nextFieldErrors);
    setError("");

    const firstInvalidField = Object.keys(nextFieldErrors)[0] as
      | RegisterField
      | undefined;
    if (firstInvalidField) {
      focusField(firstInvalidField);
      return;
    }

    setIsSubmitting(true);

    try {
      const user = await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        ...(formData.phone.trim() && { phone: formData.phone.trim() }),
        password: formData.password,
        role,
      });

      const destination =
        user.role === "landlord" ? "/landlord/dashboard" : "/dashboard";

      navigate(destination, { replace: true });
    } catch (err) {
      const apiError = err as {
        response?: {
          data?: {
            message?: string;
            errors?: Array<{
              field: string;
              message: string;
            }>;
          };
        };
        message?: string;
      };

      const serverFieldMap: Record<string, RegisterField> = {
        name: "name",
        full_name: "name",
        email: "email",
        phone: "phone",
        password: "password",
        confirm_password: "confirmPassword",
        confirmpassword: "confirmPassword",
      };
      const serverFieldErrors: Partial<Record<RegisterField, string>> = {};
      apiError.response?.data?.errors?.forEach(({ field, message }) => {
        const mappedField = serverFieldMap[field.toLowerCase()];
        if (mappedField) {
          serverFieldErrors[mappedField] = message;
        }
      });
      setFieldErrors(serverFieldErrors);

      setError(
        apiError.response?.data?.errors
          ?.map(({ field, message }) => `${field}: ${message}`)
          .join(" ") ||
          apiError.response?.data?.message ||
          apiError.message ||
          "Unable to create your account. Please try again.",
      );

      const firstInvalidField = Object.keys(serverFieldErrors)[0] as
        | RegisterField
        | undefined;
      if (firstInvalidField) {
        focusField(firstInvalidField);
      }

      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-68px)] items-center justify-center bg-canvas px-3 py-6 sm:px-4 sm:py-10">
      <div className="w-full max-w-3xl rounded-2xl border border-border bg-white p-4 shadow-card sm:p-9">
        {/* Heading */}
        <div className="mb-7 text-center">
          <h1 className="font-display text-xl font-semibold text-ink sm:text-4xl">
            Create your Dwello account
          </h1>

          <p className="mt-2 text-sm text-muted">
            Join Dwello and make your next move easier.
          </p>
        </div>

        {/* Account role */}
        <div className="mb-7">
          <h2 className="mb-3 text-center text-sm font-bold text-ink sm:text-left">
            I want to join Dwello as a
          </h2>

          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setRole("tenant");
                setFieldErrors({});
                setError("");
              }}
              aria-pressed={role === "tenant"}
              className={`relative flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                role === "tenant"
                  ? "border-brand bg-brand-light/60 ring-1 ring-brand"
                  : "border-border bg-white hover:border-brand/50"
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                  role === "tenant"
                    ? "bg-brand text-white"
                    : "bg-surface-muted text-muted"
                }`}
              >
                <House size={21} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-ink">Tenant</span>
                <span className="mt-1 block text-xs leading-5 text-muted">
                  Find and rent your next home.
                </span>
              </span>

              {role === "tenant" && (
                <CheckCircle2 size={19} className="shrink-0 text-brand" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setRole("landlord");
                setFieldErrors({});
                setError("");
              }}
              aria-pressed={role === "landlord"}
              className={`relative flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                role === "landlord"
                  ? "border-brand bg-brand-light/60 ring-1 ring-brand"
                  : "border-border bg-white hover:border-brand/50"
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                  role === "landlord"
                    ? "bg-brand text-white"
                    : "bg-surface-muted text-muted"
                }`}
              >
                <Building2 size={21} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-ink">
                  Landlord
                </span>
                <span className="mt-1 block text-xs leading-5 text-muted">
                  List and manage your properties.
                </span>
              </span>

              {role === "landlord" && (
                <CheckCircle2 size={19} className="shrink-0 text-brand" />
              )}
            </button>
          </div>
        </div>

        {/* Error feedback */}
        {error && (
          <div className="mb-5">
            <Alert variant="error" title="Unable to create account">
              {error}
            </Alert>
          </div>
        )}

        {/* Registration form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Full name"
            placeholder="Enter your full name"
            leftIcon={<UserRound size={18} />}
            id="name"
            name="name"
            value={formData.name}
            onChange={(event) => updateField("name", event.target.value)}
            error={fieldErrors.name}
            required
          />

          <Input
            label="Email address"
            type="email"
            placeholder="you@example.com"
            leftIcon={<Mail size={18} />}
            id="email"
            name="email"
            value={formData.email}
            onChange={(event) => updateField("email", event.target.value)}
            error={fieldErrors.email}
            required
          />

          <Input
            label="Phone number"
            type="tel"
            autoComplete="tel"
            placeholder="+91 8967857835"
            leftIcon={<Phone size={18} />}
            id="phone"
            name="phone"
            value={formData.phone}
            onChange={(event) => updateField("phone", event.target.value)}
            error={fieldErrors.phone}
          />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input
              label="Password"
              type="password"
              placeholder="Minimum 8 characters"
              leftIcon={<LockKeyhole size={18} />}
              id="password"
              name="password"
              value={formData.password}
              onChange={(event) => updateField("password", event.target.value)}
              error={fieldErrors.password}
              required
            />

            <Input
              label="Confirm password"
              type="password"
              placeholder="Re-enter password"
              leftIcon={<LockKeyhole size={18} />}
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={(event) =>
                updateField("confirmPassword", event.target.value)
              }
              error={fieldErrors.confirmPassword}
              required
            />
          </div>

          {/* Terms */}
          <label className="flex cursor-pointer items-start gap-3">
            <input
              id="acceptedTerms"
              type="checkbox"
              checked={acceptedTerms}
              onChange={(event) => {
                setAcceptedTerms(event.target.checked);
                setFieldErrors((current) => ({
                  ...current,
                  acceptedTerms: undefined,
                }));
                setError("");
              }}
              aria-invalid={Boolean(fieldErrors.acceptedTerms)}
              aria-describedby={
                fieldErrors.acceptedTerms ? "acceptedTerms-error" : undefined
              }
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-brand"
            />

            <span className="text-sm leading-6 text-muted">
              I agree to Dwello's{" "}
              <Link
                to="#"
                className="font-semibold text-brand hover:text-brand-dark"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                to="#"
                className="font-semibold text-brand hover:text-brand-dark"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          {fieldErrors.acceptedTerms && (
            <p
              id="acceptedTerms-error"
              role="alert"
              className="text-xs font-medium text-danger"
            >
              {fieldErrors.acceptedTerms}
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            Create {role === "tenant" ? "tenant" : "landlord"} account
          </Button>
        </form>

        {/* Login link */}
        <p className="mt-7 pt-2 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-bold text-brand transition hover:text-brand-dark"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
