import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { api, unwrap } from "../services/api";
import type { User } from "../types";
type Ctx = {
  user: User | null;
  login: (e: string, p: string) => Promise<void>;
  register: (n: string, e: string, p: string, r: string) => Promise<void>;
  logout: () => void;
};
const AuthContext = createContext<Ctx>(null!);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const x = localStorage.getItem("fundsroom_user");
    return x ? JSON.parse(x) : null;
  });
  const login = async (email: string, password: string) => {
    const d = unwrap<{ token: string; user: User }>(
      await api.post("/auth/login", { email, password }),
    );
    localStorage.setItem("fundsroom_token", d.token);
    localStorage.setItem("fundsroom_user", JSON.stringify(d.user));
    setUser(d.user);
  };
  const register = async (name: string, email: string, password: string, requestedRole: string) => {
    await api.post('/auth/register', { name, email, password, requestedRole });
  };
  const logout = () => {
    localStorage.clear();
    setUser(null);
    window.location.href = "/login";
  };
  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
