import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import { createResource } from "../../api/resource";
import type { AddressRequest, AddressResponse } from "../../api/types";
import type { Role } from "../../auth/roles";

export type UserResponse = {
  id: number;
  login: string;
  firstName: string;
  secondName: string | null;
  lastName: string;
  contactNumber: string | null;
  address: AddressResponse;
  role: Role;
  isActive: boolean;
  createdAt: string;
};

export type UserCreateRequest = {
  login: string;
  password: string;
  firstName: string;
  secondName?: string | null;
  lastName: string;
  contactNumber?: string | null;
  role: Role;
  isActive?: boolean;
  address: AddressRequest;
};

export type UserUpdateRequest = Partial<Omit<UserCreateRequest, "address">> & {
  address?: Partial<AddressRequest>;
};

export const usersResource = createResource<UserResponse, UserCreateRequest, UserUpdateRequest>("users", "/users");

// Active workers, the only users a warehouseman may read.
export function useActiveWorkers() {
  return useQuery({
    queryKey: ["users", "list", { role: "worker", active: true }],
    queryFn: () => apiFetch<UserResponse[]>("/users?role=worker&active=true"),
  });
}

// Workers of any account state, for history pickers.
export function useWorkers() {
  return useQuery({ queryKey: ["users", "list", { role: "worker" }], queryFn: () => apiFetch<UserResponse[]>("/users?role=worker") });
}

// Warehousemen who issue and receive items.
export function useWarehousemen() {
  return useQuery({
    queryKey: ["users", "list", { role: "warehouseman" }],
    queryFn: () => apiFetch<UserResponse[]>("/users?role=warehouseman"),
  });
}
