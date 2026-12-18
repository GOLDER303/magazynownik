import type { Role } from "../auth/roles";
import { createSeedAddresses, createSeedCities, createSeedCountries, createSeedLoans, createSeedUsers } from "./seed";

export type MockCountry = {
  id: number;
  code: string;
  name: string;
};

export type MockCity = {
  id: number;
  countryId: number;
  name: string;
};

export type MockAddress = {
  id: number;
  cityId: number;
  postalCode: string;
  street: string | null;
  buildingNumber: string;
  apartmentNumber: string | null;
};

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

export type MockLoan = {
  id: number;
  issuedById: number;
  borrowerId: number;
  issuedAt: string;
  dueDate: string | null;
  settledAt: string | null;
  status: "open" | "partially_returned" | "settled" | "cancelled";
  remarks: string | null;
};

type MockDb = {
  countries: MockCountry[];
  cities: MockCity[];
  addresses: MockAddress[];
  users: MockUser[];
  loans: MockLoan[];
};

// In-memory store shared by all mock handlers.
export const db: MockDb = { countries: [], cities: [], addresses: [], users: [], loans: [] };

// Restores the store to the seed data.
export function resetDb(): void {
  db.countries = createSeedCountries();
  db.cities = createSeedCities();
  db.addresses = createSeedAddresses();
  db.users = createSeedUsers();
  db.loans = createSeedLoans();
}

export function findUserByLogin(login: string): MockUser | undefined {
  return db.users.find((user) => user.login === login);
}

// Next free id in a table.
export function getNextId(records: { id: number }[]): number {
  return records.reduce((maxId, record) => Math.max(maxId, record.id), 0) + 1;
}

resetDb();
