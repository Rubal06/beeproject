import { useEffect, useState } from "react";
import { AuthContext } from "./auth-context-value";
import { TOKEN_KEY, USER_KEY } from "../services/api";
import * as authService from "../services/authService";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(USER_KEY)); }
    catch { return null; }
  });

  const login = async (email, password) => {
    const data = await authService.login(email, password);
    sessionStorage.setItem(TOKEN_KEY, data.token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (name, email, password, role, ownerCode) => {
    const data = await authService.register(name, email, password, role, ownerCode);
    sessionStorage.setItem(TOKEN_KEY, data.token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    setUser(null);
  };

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener("restaurant-auth-expired", onExpired);
    return () => window.removeEventListener("restaurant-auth-expired", onExpired);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isAuthenticated: Boolean(user) }}>
      {children}
    </AuthContext.Provider>
  );
}
