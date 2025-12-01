import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useLocation } from "wouter";
import type { AdminCredential, LoginAdmin } from "@shared/schema";

interface AdminAuthContextType {
  admin: AdminCredential | null;
  isAuthenticated: boolean;
  login: (credentials: LoginAdmin) => Promise<void>;
  logout: () => void;
  updateAdmin: (adminData: AdminCredential) => void;
  isLoading: boolean;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

interface AdminAuthProviderProps {
  children: ReactNode;
}

export function AdminAuthProvider({ children }: AdminAuthProviderProps) {
  const [admin, setAdmin] = useState<AdminCredential | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [location] = useLocation();

  useEffect(() => {
    // Check if admin is already logged in (from localStorage)
    checkAdminAuth();
  }, []);

  useEffect(() => {
    // Clear admin session when navigating away from admin area
    if (admin && !location.startsWith('/admin')) {
      logout();
    }
  }, [location, admin]);

  useEffect(() => {
    // Only clear admin session on actual page unload (closing browser/navigating away)
    // This is less aggressive than the previous implementation
    const handleBeforeUnload = () => {
      if (admin) {
        // User is leaving the page - clear session
        logout();
      }
    };

    // Only listen for actual page unloads, not tab switching
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [admin]);

  const checkAdminAuth = async () => {
    try {
      const adminData = localStorage.getItem("admin");
      if (adminData) {
        const parsedAdmin = JSON.parse(adminData);
        // Verify the admin session is still valid
        const response = await fetch("/api/admin/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${parsedAdmin.email}`,
          },
        });

        if (response.ok) {
          setAdmin(parsedAdmin);
        } else {
          // Session is invalid, clear localStorage
          localStorage.removeItem("admin");
        }
      }
    } catch (error) {
      console.error("Admin auth check failed:", error);
      localStorage.removeItem("admin");
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (credentials: LoginAdmin) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Login failed");
      }

      const adminData: AdminCredential = await response.json();
      setAdmin(adminData);
      localStorage.setItem("admin", JSON.stringify(adminData));
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setAdmin(null);
    localStorage.removeItem("admin");
  };

  const updateAdmin = (adminData: AdminCredential) => {
    setAdmin(adminData);
    localStorage.setItem("admin", JSON.stringify(adminData));
  };

  const value: AdminAuthContextType = {
    admin,
    isAuthenticated: !!admin,
    login,
    logout,
    updateAdmin,
    isLoading,
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  }
  return context;
}