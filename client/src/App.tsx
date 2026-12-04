import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { lazy, Suspense, useLayoutEffect } from "react";
import type { ReactNode } from "react";

import { House } from "lucide-react";
import { motion } from "motion/react";

import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import { ErrorNotificationsProvider } from "./components/ui/ErrorNotifications";

import { FavoritesProvider } from "./hooks/FavouritesContext";
import { EnquiriesProvider } from "./hooks/EnquiriesContext";
import { ListingsProvider } from "./hooks/ListingsContext";
import { AuthProvider, useAuth, type UserRole } from "./hooks/AuthContext";

const PropertiesPage = lazy(() => import("./pages/public/PropertiesPage"));
const LandingPage = lazy(() => import("./pages/public/LandingPage"));
const PropertyDetailsPage = lazy(
  () => import("./pages/public/PropertyDetailsPage"),
);
const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));
const MyEnquiriesPage = lazy(() => import("./pages/tenant/MyEnquiriesPage"));
const TenantDashboardPage = lazy(
  () => import("./pages/tenant/TenantDashboardPage"),
);
const ProfilePage = lazy(() => import("./pages/tenant/ProfilePage"));
const SavedPropertiesPage = lazy(
  () => import("./pages/tenant/SavedPropertiesPage"),
);
const LandLordDashboardPage = lazy(
  () => import("./pages/landlord/LandLordDashboardPage"),
);
const AddPropertyPage = lazy(() => import("./pages/landlord/AddPropertyPage"));
const ManageListingsPage = lazy(
  () => import("./pages/landlord/ManageListingsPage"),
);
const EditPropertyPage = lazy(
  () => import("./pages/landlord/EditPropertyPage"),
);
const LandLordEnquiriesPage = lazy(
  () => import("./pages/landlord/LandLordEnquiriesPage"),
);

function getRoleHomePath(role: UserRole) {
  return role === "landlord" ? "/landlord/enquiries" : "/";
}

function AuthLoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <div className="flex flex-col items-center gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white">
          <House size={24} strokeWidth={2.4} />
        </span>

        <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand/20 border-t-brand" />

        <p className="text-sm font-medium text-muted">
          Restoring your session...
        </p>
      </div>
    </div>
  );
}

function RouteLoadingScreen() {
  return (
    <div
      role="status"
      className="flex min-h-[50vh] items-center justify-center bg-canvas"
    >
      <p className="text-sm font-medium text-muted">Loading page...</p>
    </div>
  );
}

// Role-aware homepage.
function HomeRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (user?.role === "landlord") {
    return <Navigate to="/landlord/enquiries" replace />;
  }

  return user?.role === "tenant" ? <PropertiesPage /> : <LandingPage />;
}

// Only guests and tenants can browse public properties.
function PublicBrowsingRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (user?.role === "landlord") {
    return <Navigate to="/landlord/enquiries" replace />;
  }

  return <>{children}</>;
}

function RequireRole({
  role,
  children,
}: {
  role: UserRole;
  children: ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (user.role !== role) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <>{children}</>;
}

function RequireAuthenticated({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}

function GuestOnlyRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <>{children}</>;
}

function AppLayout() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  const isAuthPage = ["/login", "/register"].includes(pathname);

  return (
    <div className="flex min-h-screen flex-col">
      {isAuthPage ? (
        <header className="flex h-[68px] shrink-0 items-center border-b border-border bg-white px-5 sm:px-8">
          <Link
            to="/"
            aria-label="Dwello home"
            className="group mx-auto flex shrink-0 items-center gap-2"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white transition-transform duration-200 group-hover:scale-105">
              <House size={20} strokeWidth={2.4} />
            </span>

            <span className="text-[23px] font-extrabold tracking-[-1.2px] text-ink">
              dwell<span className="text-brand">o</span>
            </span>
          </Link>
        </header>
      ) : (
        <Navbar />
      )}

      <div className="flex-1">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.22,
            ease: "easeOut",
          }}
        >
          <Suspense fallback={<RouteLoadingScreen />}>
            <Routes>
              {/* Role-aware homepage */}
              <Route path="/" element={<HomeRoute />} />

              {/* Public property browsing: Guest and Tenant */}
              <Route
                path="/properties"
                element={
                  <PublicBrowsingRoute>
                    <PropertiesPage />
                  </PublicBrowsingRoute>
                }
              />

              <Route
                path="/properties/:propertyId"
                element={
                  <PublicBrowsingRoute>
                    <PropertyDetailsPage />
                  </PublicBrowsingRoute>
                }
              />

              {/* Tenant routes */}
              <Route
                path="/saved"
                element={
                  <RequireRole role="tenant">
                    <SavedPropertiesPage />
                  </RequireRole>
                }
              />

              <Route
                path="/my-enquiries"
                element={
                  <RequireRole role="tenant">
                    <MyEnquiriesPage />
                  </RequireRole>
                }
              />

              <Route
                path="/dashboard"
                element={
                  <RequireRole role="tenant">
                    <TenantDashboardPage />
                  </RequireRole>
                }
              />

              {/* Shared profile route */}
              <Route
                path="/profile"
                element={
                  <RequireAuthenticated>
                    <ProfilePage />
                  </RequireAuthenticated>
                }
              />

              {/* Landlord routes */}
              <Route
                path="/landlord/dashboard"
                element={
                  <RequireRole role="landlord">
                    <LandLordDashboardPage />
                  </RequireRole>
                }
              />

              <Route
                path="/landlord/listings"
                element={
                  <RequireRole role="landlord">
                    <ManageListingsPage />
                  </RequireRole>
                }
              />

              <Route
                path="/landlord/listings/new"
                element={
                  <RequireRole role="landlord">
                    <AddPropertyPage />
                  </RequireRole>
                }
              />

              <Route
                path="/landlord/listings/:listingId/edit"
                element={
                  <RequireRole role="landlord">
                    <EditPropertyPage />
                  </RequireRole>
                }
              />

              <Route
                path="/landlord/enquiries"
                element={
                  <RequireRole role="landlord">
                    <LandLordEnquiriesPage />
                  </RequireRole>
                }
              />

              {/* Guest routes */}
              <Route
                path="/login"
                element={
                  <GuestOnlyRoute>
                    <LoginPage />
                  </GuestOnlyRoute>
                }
              />

              <Route
                path="/register"
                element={
                  <GuestOnlyRoute>
                    <RegisterPage />
                  </GuestOnlyRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </motion.div>
      </div>

      {!isAuthPage && <Footer />}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ErrorNotificationsProvider>
        <AuthProvider>
          <ListingsProvider>
            <FavoritesProvider>
              <EnquiriesProvider>
                <AppLayout />
              </EnquiriesProvider>
            </FavoritesProvider>
          </ListingsProvider>
        </AuthProvider>
      </ErrorNotificationsProvider>
    </BrowserRouter>
  );
}

export default App;
