import { createContext, useContext } from "react";
import type { Role } from "./roles";

export type CurrentUser = {
  id: number;
  login: string;
  firstName: string;
  lastName: string;
  role: Role;
};

export type LoginCredentials = {
  login: string;
  password: string;
  isRemembered: boolean;
};

export type AuthContextValue = {
  token: string | null;
  user: CurrentUser | undefined;
  userError: unknown;
  isSessionExpired: boolean;
  login: (credentials: LoginCredentials) => Promise<CurrentUser>;
  logout: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

// Reads the auth state provided by AuthProvider.
export function useAuth(): AuthContextValue {
  const authContextValue = useContext(AuthContext);
  if (!authContextValue) throw new Error("useAuth must be used inside AuthProvider");
  return authContextValue;
}
