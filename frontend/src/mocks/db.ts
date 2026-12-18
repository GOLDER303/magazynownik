import type { Role } from "../auth/roles";
import { createSeedUsers } from "./seed";

export type MockUser = {
  id: number;
  login: string;
  password: string;
  firstName: string;
  secondName: string | null;
  lastName: string;
  contactNumber: string | null;
  addressId: number;
  role: Role;
  isActive: boolean;
  createdAt: string;
};

type MockDb = {
  users: MockUser[];
};

// In-memory store shared by all mock handlers.
export const db: MockDb = { users: [] };

// Restores the store to the seed data.
export function resetDb(): void {
  db.users = createSeedUsers();
}

export function findUserByLogin(login: string): MockUser | undefined {
  return db.users.find((user) => user.login === login);
}

resetDb();
