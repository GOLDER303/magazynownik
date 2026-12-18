import { Navigate, Route, Routes } from "react-router";
import { LoginPage } from "../auth/LoginPage";
import { RequireAuth } from "../auth/RequireAuth";
import { RequireRole } from "../auth/RequireRole";
import { RoleHomeRedirect } from "../auth/RoleHomeRedirect";
import type { Role } from "../auth/roles";
import { AppShell } from "../layout/AppShell";
import { NAVIGATION } from "../layout/navigation";
import { PlaceholderPage } from "../layout/PlaceholderPage";

const ROLES: Role[] = ["admin", "warehouseman", "worker"];

// Routes reachable without a nav entry, keyed by role.
const EXTRA_PLACEHOLDER_ROUTES: Partial<Record<Role, { path: string; title: string }[]>> = {
  warehouseman: [
    { path: "/loans/:loanId", title: "Szczegóły wypożyczenia" },
    { path: "/history/worker/:userId", title: "Historia pracownika" },
  ],
};

// Placeholder routes for each distinct nav path of a role.
function getPlaceholderRoutes(role: Role): { path: string; title: string }[] {
  const navRoutes = NAVIGATION[role].groups
    .flatMap((group) => group.items)
    .filter((item) => item.search === undefined)
    .map((item) => ({ path: item.path, title: item.label }));
  return [...navRoutes, ...(EXTRA_PLACEHOLDER_ROUTES[role] ?? [])];
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<RoleHomeRedirect />} />
          {ROLES.map((role) => (
            <Route key={role} element={<RequireRole role={role} />}>
              {getPlaceholderRoutes(role).map((placeholderRoute) => (
                <Route
                  key={placeholderRoute.path}
                  path={placeholderRoute.path}
                  element={<PlaceholderPage title={placeholderRoute.title} />}
                />
              ))}
            </Route>
          ))}
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
