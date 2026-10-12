"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

export type UserRole = "super-admin" | "admin" | "faculty" | "user";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  avatar?: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  "super-admin": "Super Admin",
  admin: "Admin",
  faculty: "Faculty",
  user: "User",
};

export function homePathForRole(role: UserRole): string {
  return role === "user" || role === "faculty" ? "/user-dashboard" : "/dashboard";
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; error?: string; user?: AuthUser }>;
  logout: () => void;
  checkSession: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const DEFAULT_DEV_USER: AuthUser = {
  id: "admin-1",
  name: "Super Admin",
  email: "admin@makerspace.edu",
  role: "super-admin",
  department: "Administration",
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkSession = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const res = await fetch("/api/auth/session");
      if (!res.ok) {
        setUser(null);
        localStorage.removeItem("makerspace-auth");
        return null;
      }
      const data = await res.json();
      if (data.authenticated && data.user) {
        const activeUser = data.user as AuthUser;
        setUser(activeUser);
        localStorage.setItem("makerspace-auth", JSON.stringify(activeUser));
        return activeUser;
      } else {
        setUser(null);
        localStorage.removeItem("makerspace-auth");
        return null;
      }
    } catch {
      setUser(null);
      localStorage.removeItem("makerspace-auth");
      return null;
    }
  }, []);

  useEffect(() => {
    async function initAuth() {
      try {
        await checkSession();
      } catch (err) {
        console.error("Failed to parse auth user:", err);
      } finally {
        setIsLoading(false);
      }
    }
    initAuth();

    // Background session verification every 60 seconds
    const interval = setInterval(() => {
      checkSession();
    }, 60000);

    return () => clearInterval(interval);
  }, [checkSession]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const payload = await res.json();

    if (!res.ok || !payload.success) {
      return {
        success: false,
        error: payload.error || "Invalid email or password.",
      };
    }

    const authUser = payload.user as AuthUser;
    setUser(authUser);
    localStorage.setItem("makerspace-auth", JSON.stringify(authUser));
    return { success: true, user: authUser };
  }, []);

  const logout = useCallback(async () => {
    setUser(null);
    localStorage.removeItem("makerspace-auth");
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, checkSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
