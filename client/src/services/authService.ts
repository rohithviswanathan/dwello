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
  user?: AuthUser;
}

export async function loginUser(data: LoginData): Promise<AuthUser> {
  const response = await api.post<AuthResponse>("/auth/login", data);

  const { accessToken, user } = response.data;

  if (!accessToken || !user) {
    throw new Error("Invalid login response from server.");
  }

  setAccessToken(accessToken);

  return user;
}

export async function registerUser(data: RegisterData): Promise<AuthUser> {
  const response = await api.post<AuthResponse>("/auth/register", data);

  if (!response.data.user) {
    throw new Error("Invalid registration response from server.");
  }

  return response.data.user;
}

export async function refreshAccessToken(): Promise<string> {
  const response = await api.post<AuthResponse>("/auth/refresh");

  if (!response.data.accessToken) {
    throw new Error("Unable to restore session.");
  }

  setAccessToken(response.data.accessToken);

  return response.data.accessToken;
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await api.get<AuthResponse>("/auth/me");

  if (!response.data.user) {
    throw new Error("Unable to retrieve account.");
  }

  return response.data.user;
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

  return response.data.user;
}

export async function changeUserPassword(data: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await api.patch("/auth/change-password", data);
}
