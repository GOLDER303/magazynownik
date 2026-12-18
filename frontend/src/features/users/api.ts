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
