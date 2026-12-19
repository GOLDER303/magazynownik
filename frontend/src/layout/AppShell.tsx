import { Outlet, useLocation } from "react-router";
import { useAuth } from "../auth/authContext";
import { getActiveNavItem, NAVIGATION } from "./navigation";
import { Sidebar } from "./Sidebar";

// Signed in layout: sidebar, top bar with breadcrumb and the page content.
export function AppShell() {
  const { user } = useAuth();
  const location = useLocation();
  const navGroups = user ? NAVIGATION[user.role].groups : [];
  const activeNavItem = getActiveNavItem(navGroups, location.pathname, location.search);
  const activeNavGroup = navGroups.find((group) => activeNavItem && group.items.includes(activeNavItem));

  return (
    <div className="min-h-screen bg-page">
      <Sidebar />
      <div className="pl-[248px]">
        <header className="flex h-[58px] items-center border-b border-line bg-white px-6">
          {activeNavGroup && activeNavItem && (
            <nav aria-label="Ścieżka" className="text-sm text-muted">
              {activeNavGroup.label} <span className="text-ink">›</span>{" "}
              <span className="font-semibold text-ink">{activeNavItem.label}</span>
            </nav>
          )}
        </header>
        <main className="px-6 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
