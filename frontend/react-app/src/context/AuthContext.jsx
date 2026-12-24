import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => api.getToken());
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    let cancelled = false;
    api.get("/auth/me/")
      .then((currentUser) => {
        if (!cancelled) setUser(currentUser);
      })
      .catch(() => {
        // Keep the saved token when the API is offline; pages can show their existing fallback state.
      });
    return () => { cancelled = true; };
  }, [token]);

  const value = useMemo(() => ({
    token,
    user,
    signIn(tokenValue, userValue = null) {
      api.saveToken(tokenValue);
      setToken(tokenValue);
      setUser(userValue);
    },
    async signOut() {
      try {
        await api.post("/auth/logout/", {});
      } catch {
        // Clear local auth state even if Django is unreachable.
      }
      api.clearToken();
      setToken(null);
      setUser(null);
    }
  }), [token, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
