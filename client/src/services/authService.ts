import api from "./api";
import { setAccessToken } from "./api";

export type UserRole = "tenant" | "landlord";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  avatarUrl?: string | null;
  location?: string | null;
  createdAt?: string;
}

interface ApiAuthUser extends Omit<AuthUser, "role"> {
  role: UserRole | Uppercase<UserRole>;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRole;
}

interface AuthResponse {
  success: boolean;
  message?: string;
  accessToken?: string;
  user?: ApiAuthUser;
}

// Prevent duplicate refresh requests, particularly under React StrictMode.
let refreshPromise: Promise<string> | null = null;

function normalizeUserRole(role: unknown): UserRole {
  switch (role) {
    case "tenant":
    case "TENANT":
      return "tenant";
    case "landlord":
    case "LANDLORD":
      return "landlord";
    default:
      throw new Error("Invalid user role in authentication response.");
  }
}

function normalizeAuthUser(user: ApiAuthUser): AuthUser {
  return {
    ...user,
    role: normalizeUserRole(user.role),
  };
}

export async function loginUser(data: LoginData): Promise<AuthUser> {
  const response = await api.post<AuthResponse>("/auth/login", data);

  const { accessToken, user } = response.data;

  if (!accessToken || !user) {
    throw new Error("Invalid login response from server.");
  }

  const authenticatedUser = normalizeAuthUser(user);
  setAccessToken(accessToken);

  return authenticatedUser;
}

export async function registerUser(data: RegisterData): Promise<AuthUser> {
  const response = await api.post<AuthResponse>("/auth/register", data);

  if (!response.data.user) {
    throw new Error("Invalid registration response from server.");
  }

  return normalizeAuthUser(response.data.user);
}

export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = api
      .post<AuthResponse>("/auth/refresh")
      .then((response) => {
        const accessToken = response.data.accessToken;

        if (!accessToken) {
          throw new Error("Unable to restore session.");
        }

        setAccessToken(accessToken);

        return accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await api.get<AuthResponse>("/auth/me");

  if (!response.data.user) {
    throw new Error("Unable to retrieve account.");
  }

  return normalizeAuthUser(response.data.user);
}

export async function logoutUser(): Promise<void> {
  try {
    await api.post("/auth/logout");
  } finally {
    setAccessToken(null);
  }
}

export async function updateUserProfile(data: {
  name?: string;
  phone?: string | null;
  location?: string | null;
}): Promise<AuthUser> {
  const response = await api.patch<AuthResponse>("/users/me", data);

  if (!response.data.user) {
    throw new Error("Invalid profile response from server.");
  }

  return normalizeAuthUser(response.data.user);
}

export async function changeUserPassword(data: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await api.patch("/auth/change-password", data);
}
