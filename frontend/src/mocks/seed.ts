import type { MockAddress, MockCity, MockCountry, MockLoan, MockUser } from "./db";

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
