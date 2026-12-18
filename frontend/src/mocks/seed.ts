import type { MockUser } from "./db";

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
