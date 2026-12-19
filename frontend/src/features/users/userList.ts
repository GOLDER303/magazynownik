import type { Role } from "../../auth/roles";
import type { UserResponse } from "./api";

export type UserFilters = {
  searchText: string;
  role: Role | "";
  status: "active" | "inactive" | "";
};

export type UserStats = {
  totalCount: number;
  warehousemanCount: number;
  workerCount: number;
  inactiveCount: number;
};

// Users matching the search text by login or name, the role and the status.
export function filterUsers(users: UserResponse[], filters: UserFilters): UserResponse[] {
  const searchText = filters.searchText.trim().toLocaleLowerCase("pl-PL");
  return users.filter((user) => {
    const searchableText = `${user.login} ${user.firstName} ${user.secondName ?? ""} ${user.lastName}`.toLocaleLowerCase("pl-PL");
    const isStatusMatching =
      filters.status === "" || (filters.status === "active" ? user.isActive : !user.isActive);
    return (
      (!searchText || searchableText.includes(searchText)) &&
      (filters.role === "" || user.role === filters.role) &&
      isStatusMatching
    );
  });
}

// Account counts shown in the stat cards.
export function getUserStats(users: UserResponse[]): UserStats {
  return {
    totalCount: users.length,
    warehousemanCount: users.filter((user) => user.role === "warehouseman").length,
    workerCount: users.filter((user) => user.role === "worker").length,
    inactiveCount: users.filter((user) => !user.isActive).length,
  };
}
