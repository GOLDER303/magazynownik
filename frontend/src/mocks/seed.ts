import type {
  MockAddress,
  MockCategory,
  MockCity,
  MockCountry,
  MockItem,
  MockItemModel,
  MockLoan,
  MockLoanLine,
  MockLoanReturn,
  MockSection,
  MockSectionType,
  MockSectionTypeParent,
  MockUnit,
  MockUser,
} from "./db";

// Password accepted for every seed user in mock login.
export const DEV_PASSWORD = "password";

// Users mirroring the V11 seed migration ids and order.
export function createSeedUsers(): MockUser[] {
  const createdAt = "2026-01-01T08:00:00";
  return [
    {
      id: 1,
      login: "admin",
      password: DEV_PASSWORD,
      firstName: "Alex",
      secondName: null,
      lastName: "Administrator",
      contactNumber: "+48100100100",
      addressId: 1,
      role: "admin",
      isActive: true,
      createdAt,
    },
    {
      id: 2,
      login: "warehouseman",
      password: DEV_PASSWORD,
      firstName: "Wanda",
      secondName: null,
      lastName: "Warehouse",
      contactNumber: "+48100100101",
      addressId: 2,
      role: "warehouseman",
      isActive: true,
      createdAt,
    },
    {
      id: 3,
      login: "worker",
      password: DEV_PASSWORD,
      firstName: "Wade",
      secondName: null,
      lastName: "Worker",
      contactNumber: "+49100100102",
      addressId: 3,
      role: "worker",
      isActive: true,
      createdAt,
    },
  ];
}

// Countries mirroring the V11 seed migration.
export function createSeedCountries(): MockCountry[] {
  return [
    { id: 1, code: "PL", name: "Poland" },
    { id: 2, code: "DE", name: "Germany" },
  ];
}

// Cities mirroring the V11 seed migration.
export function createSeedCities(): MockCity[] {
  return [
    { id: 1, countryId: 1, name: "Wrocław" },
    { id: 2, countryId: 1, name: "Warsaw" },
    { id: 3, countryId: 2, name: "Berlin" },
  ];
}

// Addresses mirroring the V11 seed migration, one per seed user.
export function createSeedAddresses(): MockAddress[] {
  return [
    { id: 1, cityId: 1, postalCode: "50-001", street: "Rynek", buildingNumber: "1", apartmentNumber: "2" },
    { id: 2, cityId: 2, postalCode: "00-001", street: "Marszałkowska", buildingNumber: "10", apartmentNumber: null },
    { id: 3, cityId: 3, postalCode: "10115", street: "Invalidenstraße", buildingNumber: "20", apartmentNumber: null },
  ];
}

// Loans mirroring the V11 seed migration, both issued by admin.
export function createSeedLoans(): MockLoan[] {
  return [
    {
      id: 1,
      issuedById: 1,
      borrowerId: 3,
      issuedAt: "2026-01-05T09:00:00",
      dueDate: "2026-01-12",
      settledAt: null,
      status: "partially_returned",
      remarks: "Partially returned drill loan",
    },
    {
      id: 2,
      issuedById: 1,
      borrowerId: 2,
      issuedAt: "2026-01-14T09:00:00",
      dueDate: "2026-01-29",
      settledAt: null,
      status: "open",
      remarks: "Laptop loan",
    },
  ];
}

// Units mirroring the V11 seed migration.
export function createSeedUnits(): MockUnit[] {
  return [
    { id: 1, symbol: "pcs", name: "Pieces", allowsFraction: false, isActive: true },
    { id: 2, symbol: "kg", name: "Kilogram", allowsFraction: true, isActive: true },
    { id: 3, symbol: "box", name: "Box", allowsFraction: false, isActive: true },
  ];
}

// Categories mirroring the V11 seed migration.
export function createSeedCategories(): MockCategory[] {
  return [
    { id: 1, parentId: null, name: "Electronics", isActive: true },
    { id: 2, parentId: null, name: "Tools", isActive: true },
    { id: 3, parentId: null, name: "Safety Supplies", isActive: true },
  ];
}

// Section types mirroring the V11 seed migration.
export function createSeedSectionTypes(): MockSectionType[] {
  return [
    { id: 1, code: "warehouse", name: "Warehouse", canBeRoot: true, isActive: true },
    { id: 2, code: "room", name: "Room", canBeRoot: false, isActive: true },
    { id: 3, code: "shelf", name: "Shelf", canBeRoot: false, isActive: true },
  ];
}

// Allowed section type nesting mirroring the V11 seed migration.
export function createSeedSectionTypeParents(): MockSectionTypeParent[] {
  return [
    { childTypeId: 2, parentTypeId: 1 },
    { childTypeId: 3, parentTypeId: 2 },
  ];
}

// Sections mirroring the V11 seed migration.
export function createSeedSections(): MockSection[] {
  return [
    { id: 1, parentId: null, name: "Main Warehouse", sectionTypeId: 1, isActive: true },
    { id: 2, parentId: 1, name: "Room A", sectionTypeId: 2, isActive: true },
    { id: 3, parentId: 2, name: "Shelf A1", sectionTypeId: 3, isActive: true },
  ];
}

// Item models mirroring the V11 seed migration.
export function createSeedItemModels(): MockItemModel[] {
  return [
    {
      id: 1,
      categoryId: 1,
      name: "Laptop",
      shortName: "LAPTOP",
      kind: "serializable",
      unitId: 1,
      minQuantity: 2,
      description: "Portable workstation",
      isActive: true,
    },
    {
      id: 2,
      categoryId: 2,
      name: "Cordless Drill",
      shortName: "DRILL",
      kind: "returnable",
      unitId: 1,
      minQuantity: 1,
      description: "Rechargeable power drill",
      isActive: true,
    },
    {
      id: 3,
      categoryId: 3,
      name: "Work Gloves",
      shortName: "GLOVES",
      kind: "consumable",
      unitId: 3,
      minQuantity: 5,
      description: "Protective work gloves",
      isActive: true,
    },
  ];
}

// Items mirroring the V11 seed migration.
export function createSeedItems(): MockItem[] {
  const createdAt = "2026-01-02T08:00:00";
  return [
    { id: 1, itemModelId: 1, sectionId: 3, serialNumber: "LT-2025-001", quantity: 1, isActive: true, version: 0, createdAt },
    { id: 2, itemModelId: 2, sectionId: 3, serialNumber: null, quantity: 4, isActive: true, version: 0, createdAt },
    { id: 3, itemModelId: 3, sectionId: 2, serialNumber: null, quantity: 3, isActive: true, version: 0, createdAt },
  ];
}

// Loan lines mirroring the V11 seed migration: two drills to the worker, the laptop to the warehouseman.
export function createSeedLoanLines(): MockLoanLine[] {
  return [
    { id: 1, loanId: 1, itemId: 2, qtyIssued: 2 },
    { id: 2, loanId: 2, itemId: 1, qtyIssued: 1 },
  ];
}

// Loan returns mirroring the V11 seed migration: one drill back in good condition.
export function createSeedLoanReturns(): MockLoanReturn[] {
  return [
    {
      id: 1,
      loanLineId: 1,
      qty: 1,
      condition: "ok",
      returnedAt: "2026-01-13T09:00:00",
      receivedById: 2,
      comment: "Returned one drill in good condition",
    },
  ];
}
