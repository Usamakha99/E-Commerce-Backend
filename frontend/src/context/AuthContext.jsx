import { createContext, useContext, useEffect, useState } from "react";
import api from "@/http/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const expire = () => setUser(null);
    try { localStorage.removeItem("auth"); } catch { /* Storage may be disabled. */ }
    window.addEventListener("crm-session-expired", expire);
    api.get("/api/users/profile")
      .then(({ data }) => { if (active) setUser(data.data ?? null); })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => {
      active = false;
      window.removeEventListener("crm-session-expired", expire);
    };
  }, []);

  function saveSession(session) {
    if (!session?.user) return false;
    setUser(session.user);
    return true;
  }

  async function clearAuth() {
    await api.post("/api/users/logout", {});
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{
      user, isAuthenticated: !!user, isLoading, saveSession, clearAuth, clearSession: clearAuth
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
