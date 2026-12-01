import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  type AuthUser,
  type UserRole,
  type LoginData,
  type RegisterData,
  loginUser,
  registerUser,
  getCurrentUser,
  refreshAccessToken,
  logoutUser as apiLogout,
  updateUserProfile,
  changeUserPassword,
} from "../services/authService";

import { setAccessToken } from "../services/api";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (data: LoginData) => Promise<AuthUser>;
  register: (data: RegisterData) => Promise<AuthUser>;
  logout: () => Promise<void>;
  updateProfile: (data: {
    name?: string;
    phone?: string | null;
    location?: string | null;
  }) => Promise<AuthUser>;
  changePassword: (data: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function restoreSession() {
      try {
        await refreshAccessToken();

        const currentUser = await getCurrentUser();

        if (mounted) {
          setUser(currentUser);
        }
      } catch {
        if (mounted) {
          clearSession();
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      mounted = false;
    };
  }, [clearSession]);

  const login = useCallback(async (data: LoginData): Promise<AuthUser> => {
    const loggedInUser = await loginUser(data);

    setUser(loggedInUser);

    return loggedInUser;
  }, []);

  const register = useCallback(
    async (data: RegisterData): Promise<AuthUser> => {
      await registerUser(data);

      const registeredUser = await loginUser({
        email: data.email,
        password: data.password,
      });

      setUser(registeredUser);

      return registeredUser;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const updateProfile = useCallback(
    async (data: {
      name?: string;
      phone?: string | null;
      location?: string | null;
    }): Promise<AuthUser> => {
      const updatedUser = await updateUserProfile(data);

      setUser(updatedUser);

      return updatedUser;
    },
    [],
  );

  const changePassword = useCallback(
    async (data: { currentPassword: string; newPassword: string }) => {
      await changeUserPassword(data);
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }

  return context;
}

export type { AuthUser, UserRole };
