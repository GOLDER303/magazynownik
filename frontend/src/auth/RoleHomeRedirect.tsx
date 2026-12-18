import { Navigate } from "react-router";
import { useAuth } from "./authContext";
import { getRoleHome } from "./roleHome";

export function RoleHomeRedirect() {
  const { user } = useAuth();
  if (!user) return null;
  return <Navigate to={getRoleHome(user.role)} replace />;
}
