import type { Role } from "./roles";

const ROLE_HOME_PATHS: Record<Role, string> = {
  admin: "/admin/users",
  warehouseman: "/warehouse/dashboard",
  worker: "/catalog",
};

// Path a user of the given role lands on after login.
export function getRoleHome(role: Role): string {
  return ROLE_HOME_PATHS[role];
}
