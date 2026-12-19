import { Navigate, Outlet } from "react-router";
import { useAuth } from "./authContext";
import { getRoleHome } from "./roleHome";
import type { Role } from "./roles";

// Sends users of other roles to their own home page.
export function RequireRole({ role }: { role: Role }) {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role !== role) return <Navigate to={getRoleHome(user.role)} replace />;
  return <Outlet />;
}
