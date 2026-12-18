import { LogOut } from "lucide-react";
import { Link, useLocation } from "react-router";
import logoUrl from "../assets/logo.svg";
import { useAuth } from "../auth/authContext";
import { ROLE_LABELS } from "../auth/roles";
import { NavBadge } from "./NavBadge";
import { getActiveNavItem, NAVIGATION } from "./navigation";

// First letters of the first and last name.
function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  if (!user) return null;

  const roleNavigation = NAVIGATION[user.role];
  const activeNavItem = getActiveNavItem(roleNavigation.groups, location.pathname, location.search);

  return (
    <aside className="fixed inset-y-0 left-0 flex w-[248px] flex-col bg-sidebar text-sidebar-text">
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-4">
        <img src={logoUrl} alt="Magazynownik" className="size-8" />
        <div className="leading-tight">
          <p className="text-[15px] font-semibold text-white">Magazynownik</p>
          <p className="text-xs text-sidebar-muted">{roleNavigation.panelTitle}</p>
        </div>
      </div>

      <nav aria-label="Menu główne" className="flex-1 overflow-y-auto px-3 py-5">
        {roleNavigation.groups.map((group) => (
          <section key={group.label} className="mb-5">
            <h2 className="mb-2 flex items-center gap-2.5 px-2 text-[11px] font-semibold tracking-wider text-sidebar-heading uppercase">
              <group.icon aria-hidden="true" className="size-4" />
              {group.label}
            </h2>
            <ul className="ml-[17px] flex flex-col gap-0.5 border-l border-white/[0.08] pl-3">
              {group.items.map((item) => {
                const isActive = item === activeNavItem;
                return (
                  <li key={item.label}>
                    <Link
                      to={{ pathname: item.path, search: item.search ?? "" }}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
                        isActive ? "bg-accent/15 font-semibold text-accent-soft" : "hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      {item.label}
                      {item.badge && <NavBadge badgeKind={item.badge} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>

      <div className="flex items-center gap-3 border-t border-white/[0.07] px-3.5 py-4">
        <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-accent/20 text-[10px] font-semibold text-accent-soft">
          {getInitials(user.firstName, user.lastName)}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[13px] font-semibold text-[#e6ebf0]">
            {user.firstName} {user.lastName}
          </p>
          <p className="truncate text-xs text-sidebar-muted">{ROLE_LABELS[user.role]}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          aria-label="Wyloguj"
          title="Wyloguj"
          className="rounded-md p-1.5 text-sidebar-text hover:bg-white/5 hover:text-white"
        >
          <LogOut aria-hidden="true" className="size-4" />
        </button>
      </div>
    </aside>
  );
}
