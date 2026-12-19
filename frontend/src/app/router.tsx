import type { ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router";
import { LoginPage } from "../auth/LoginPage";
import { RequireAuth } from "../auth/RequireAuth";
import { RequireRole } from "../auth/RequireRole";
import { RoleHomeRedirect } from "../auth/RoleHomeRedirect";
import type { Role } from "../auth/roles";
import { AppShell } from "../layout/AppShell";
import { NAVIGATION } from "../layout/navigation";
import { CatalogDictPage } from "../features/catalog-dict/CatalogDictPage";
import { AddressesPage } from "../features/addresses/AddressesPage";
import { SectionsPage } from "../features/sections/SectionsPage";
import { AlertsPage } from "../features/stock/AlertsPage";
import { CatalogPage } from "../features/stock/CatalogPage";
import { ActiveLoansPage } from "../features/loans/ActiveLoansPage";
import { LoanDetailPage } from "../features/loans/LoanDetailPage";
import { NewLoanPage } from "../features/loans/NewLoanPage";
import { OverdueLoansPage } from "../features/returns/OverdueLoansPage";
import { ReturnPage } from "../features/returns/ReturnPage";
import { OperationsPage } from "../features/history/OperationsPage";
import { WorkerHistoryPage } from "../features/history/WorkerHistoryPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { WorkerCatalogPage } from "../features/worker/WorkerCatalogPage";
import { MyLoansPage } from "../features/worker/MyLoansPage";
import { ProfilePage } from "../features/worker/ProfilePage";
import { UsersPage } from "../features/users/UsersPage";
import { PlaceholderPage } from "../layout/PlaceholderPage";

const ROLES: Role[] = ["admin", "warehouseman", "worker"];

// Built pages keyed by route path; other paths show a placeholder.
const PAGE_ELEMENTS: Record<string, ReactElement> = {
  "/admin/users": <UsersPage />,
  "/admin/addresses": <AddressesPage />,
  "/warehouse/dashboard": <DashboardPage />,
  "/catalog": <WorkerCatalogPage />,
  "/my-loans": <MyLoansPage />,
  "/profile": <ProfilePage />,
  "/warehouse/models": <CatalogDictPage />,
  "/warehouse/sections": <SectionsPage />,
  "/warehouse/catalog": <CatalogPage />,
  "/warehouse/alerts": <AlertsPage />,
  "/loans/new": <NewLoanPage />,
  "/loans/active": <ActiveLoansPage />,
  "/loans/:loanId": <LoanDetailPage />,
  "/loans/return": <ReturnPage />,
  "/loans/overdue": <OverdueLoansPage />,
  "/history/operations": <OperationsPage />,
  "/history/worker": <WorkerHistoryPage />,
  "/history/worker/:userId": <WorkerHistoryPage />,
};

// Routes reachable without a nav entry, keyed by role.
const EXTRA_PLACEHOLDER_ROUTES: Partial<Record<Role, { path: string; title: string }[]>> = {
  warehouseman: [
    { path: "/loans/:loanId", title: "Szczegóły wypożyczenia" },
    { path: "/history/worker/:userId", title: "Historia pracownika" },
  ],
};

// Routes for each distinct nav path of a role.
function getRoleRoutes(role: Role): { path: string; title: string }[] {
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
              {getRoleRoutes(role).map((roleRoute) => (
                <Route
                  key={roleRoute.path}
                  path={roleRoute.path}
                  element={PAGE_ELEMENTS[roleRoute.path] ?? <PlaceholderPage title={roleRoute.title} />}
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
