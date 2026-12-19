import {
  ArrowLeftRight,
  BookOpen,
  ClipboardList,
  History,
  LayoutGrid,
  Package,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "../auth/roles";

// Counter shown next to a nav item, fed by its own query.
export type NavBadgeKind = "lowStock" | "activeLoans" | "overdueLoans";

export type NavItem = {
  label: string;
  path: string;
  search?: string;
  badge?: NavBadgeKind;
};

export type NavGroup = {
  label: string;
  icon: LucideIcon;
  items: NavItem[];
};

export type RoleNavigation = {
  panelTitle: string;
  groups: NavGroup[];
};

export const NAVIGATION: Record<Role, RoleNavigation> = {
  admin: {
    panelTitle: "Panel administratora",
    groups: [
      { label: "Użytkownicy", icon: Users, items: [{ label: "Lista użytkowników", path: "/admin/users" }] },
      { label: "Słowniki", icon: BookOpen, items: [{ label: "Adresy", path: "/admin/addresses" }] },
    ],
  },
  warehouseman: {
    panelTitle: "Panel magazyniera",
    groups: [
      {
        label: "Pulpit",
        icon: LayoutGrid,
        items: [
          { label: "Przegląd dnia", path: "/warehouse/dashboard" },
          { label: "Alerty stanów", path: "/warehouse/alerts", badge: "lowStock" },
        ],
      },
      {
        label: "Magazyn",
        icon: Package,
        items: [
          { label: "Katalog przedmiotów", path: "/warehouse/catalog" },
          { label: "Dodaj przedmiot", path: "/warehouse/catalog", search: "?new=1" },
          { label: "Modele i kategorie", path: "/warehouse/models" },
          { label: "Lokalizacje (sekcje)", path: "/warehouse/sections" },
        ],
      },
      {
        label: "Wypożyczenia",
        icon: ArrowLeftRight,
        items: [
          { label: "Nowe wypożyczenie", path: "/loans/new" },
          { label: "Aktywne wypożyczenia", path: "/loans/active", badge: "activeLoans" },
          { label: "Rejestracja zwrotu", path: "/loans/return" },
          { label: "Przeterminowane", path: "/loans/overdue", badge: "overdueLoans" },
        ],
      },
      {
        label: "Historia",
        icon: History,
        items: [
          { label: "Operacje magazynowe", path: "/history/operations" },
          { label: "Historia pracownika", path: "/history/worker" },
        ],
      },
    ],
  },
  worker: {
    panelTitle: "Panel pracownika",
    groups: [
      { label: "Katalog magazynu", icon: Package, items: [{ label: "Dostępny sprzęt", path: "/catalog" }] },
      {
        label: "Moje wypożyczenia",
        icon: ClipboardList,
        items: [{ label: "Moje wypożyczenia", path: "/my-loans" }],
      },
      { label: "Konto", icon: UserRound, items: [{ label: "Mój profil", path: "/profile" }] },
    ],
  },
};

// Finds the nav item matching the location, preferring one whose query also matches.
export function getActiveNavItem(groups: NavGroup[], pathname: string, search: string): NavItem | undefined {
  const navItems = groups.flatMap((group) => group.items);
  const pathMatchingItems = navItems.filter(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
  );
  const searchParams = new URLSearchParams(search);
  const queryMatchingItem = pathMatchingItems.find(
    (item) =>
      item.search !== undefined &&
      [...new URLSearchParams(item.search)].every(([key, value]) => searchParams.get(key) === value),
  );
  return queryMatchingItem ?? pathMatchingItems.find((item) => item.search === undefined);
}
