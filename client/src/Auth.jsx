import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!localStorage.getItem("mehfilmap_token")) { setLoading(false); return; }
    api("/auth/me").then((d) => setUser(d.user)).catch(() => localStorage.removeItem("mehfilmap_token")).finally(() => setLoading(false));
  }, []);
  const login = async (email, password) => {
    const d = await api("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    localStorage.setItem("mehfilmap_token", d.token); setUser(d.user); return d;
  };
  const register = async (payload) => {
    const d = await api("/auth/register", { method: "POST", body: JSON.stringify(payload) });
    localStorage.setItem("mehfilmap_token", d.token); setUser(d.user); return d;
  };
  const logout = () => { localStorage.removeItem("mehfilmap_token"); setUser(null); };
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
