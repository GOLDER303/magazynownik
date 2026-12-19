import type { Role } from "../auth/roles";
import {
  createSeedAddresses,
  createSeedCategories,
  createSeedCities,
  createSeedCountries,
  createSeedItemModels,
  createSeedItems,
  createSeedLoanLines,
  createSeedLoanReturns,
  createSeedLoans,
  createSeedSectionTypeParents,
  createSeedSectionTypes,
  createSeedSections,
  createSeedUnits,
  createSeedUsers,
} from "./seed";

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

export type MockUnit = {
  id: number;
  symbol: string;
  name: string;
  allowsFraction: boolean;
  isActive: boolean;
};

export type MockCategory = {
  id: number;
  parentId: number | null;
  name: string;
  isActive: boolean;
};

export type MockSectionType = {
  id: number;
  code: string;
  name: string;
  canBeRoot: boolean;
  isActive: boolean;
};

// Allowed nesting: a section of the child type may sit in a section of the parent type.
export type MockSectionTypeParent = {
  childTypeId: number;
  parentTypeId: number;
};

export type MockSection = {
  id: number;
  parentId: number | null;
  name: string;
  sectionTypeId: number;
  isActive: boolean;
};

export type MockItemModel = {
  id: number;
  categoryId: number;
  name: string;
  shortName: string;
  kind: "serializable" | "returnable" | "consumable";
  unitId: number;
  minQuantity: number | null;
  description: string | null;
  isActive: boolean;
};

export type MockItem = {
  id: number;
  itemModelId: number;
  sectionId: number;
  serialNumber: string | null;
  quantity: number;
  isActive: boolean;
  version: number;
  createdAt: string;
};

export type MockLoanLine = {
  id: number;
  loanId: number;
  itemId: number;
  qtyIssued: number;
};

export type MockLoanReturn = {
  id: number;
  loanLineId: number;
  qty: number;
  condition: "ok" | "damaged" | "lost";
  returnedAt: string;
  receivedById: number;
  comment: string | null;
};

export type MockDb = {
  countries: MockCountry[];
  cities: MockCity[];
  addresses: MockAddress[];
  users: MockUser[];
  loans: MockLoan[];
  units: MockUnit[];
  categories: MockCategory[];
  sectionTypes: MockSectionType[];
  sectionTypeParents: MockSectionTypeParent[];
  sections: MockSection[];
  itemModels: MockItemModel[];
  items: MockItem[];
  loanLines: MockLoanLine[];
  loanReturns: MockLoanReturn[];
};

// In-memory store shared by all mock handlers.
export const db: MockDb = {
  countries: [],
  cities: [],
  addresses: [],
  users: [],
  loans: [],
  units: [],
  categories: [],
  sectionTypes: [],
  sectionTypeParents: [],
  sections: [],
  itemModels: [],
  items: [],
  loanLines: [],
  loanReturns: [],
};

// Restores the store to the seed data.
export function resetDb(): void {
  db.countries = createSeedCountries();
  db.cities = createSeedCities();
  db.addresses = createSeedAddresses();
  db.users = createSeedUsers();
  db.loans = createSeedLoans();
  db.units = createSeedUnits();
  db.categories = createSeedCategories();
  db.sectionTypes = createSeedSectionTypes();
  db.sectionTypeParents = createSeedSectionTypeParents();
  db.sections = createSeedSections();
  db.itemModels = createSeedItemModels();
  db.items = createSeedItems();
  db.loanLines = createSeedLoanLines();
  db.loanReturns = createSeedLoanReturns();
}

export function findUserByLogin(login: string): MockUser | undefined {
  return db.users.find((user) => user.login === login);
}

// Next free id in a table.
export function getNextId(records: { id: number }[]): number {
  return records.reduce((maxId, record) => Math.max(maxId, record.id), 0) + 1;
}

resetDb();
