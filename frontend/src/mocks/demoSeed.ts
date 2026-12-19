import { getLocalIsoDate } from "../features/shared/dateFormat";
import type { MockDb } from "./db";
import { DEV_PASSWORD } from "./seed";

// Local date shifted by whole days, as yyyy-mm-dd.
function getShiftedDate(now: Date, dayOffset: number): string {
  const shiftedDate = new Date(now);
  shiftedDate.setDate(shiftedDate.getDate() + dayOffset);
  return getLocalIsoDate(shiftedDate);
}

// Adds Polish demo categories, sections, models, items and loans on top of the V11 seed; used only in the all mock mode.
export function applyDemoSeed(store: MockDb, now: Date): void {
  const createdAt = `${getShiftedDate(now, -30)}T08:00:00`;

  store.users.push({
    id: 4,
    login: "worker2",
    password: DEV_PASSWORD,
    firstName: "Wilma",
    secondName: null,
    lastName: "Wykończeniowa",
    contactNumber: "+48100100103",
    addressId: 3,
    role: "worker",
    isActive: true,
    createdAt,
  });

  store.categories.push(
    { id: 4, parentId: 2, name: "Elektronarzędzia", isActive: true },
    { id: 5, parentId: 2, name: "Narzędzia ręczne", isActive: true },
    { id: 6, parentId: 2, name: "Narzędzia pomiarowe", isActive: true },
    { id: 7, parentId: null, name: "Materiały złączne", isActive: true },
    { id: 8, parentId: null, name: "Chemia budowlana", isActive: true },
    { id: 9, parentId: null, name: "Materiały wykończeniowe", isActive: true },
  );

  store.sections.push(
    { id: 4, parentId: 1, name: "Regał 1", sectionTypeId: 2, isActive: true },
    { id: 5, parentId: 1, name: "Regał 2", sectionTypeId: 2, isActive: true },
    { id: 6, parentId: 1, name: "Regał 3", sectionTypeId: 2, isActive: true },
    { id: 7, parentId: 4, name: "Półka A", sectionTypeId: 3, isActive: true },
    { id: 8, parentId: 4, name: "Półka C", sectionTypeId: 3, isActive: true },
    { id: 9, parentId: 6, name: "Półka B", sectionTypeId: 3, isActive: true },
    { id: 10, parentId: 5, name: "Skrzynia 1", sectionTypeId: 3, isActive: true },
    { id: 11, parentId: 5, name: "Skrzynia 2", sectionTypeId: 3, isActive: true },
    { id: 12, parentId: 5, name: "Skrzynia 4", sectionTypeId: 3, isActive: true },
  );

  const modelDefaults = { description: null, isActive: true };
  store.itemModels.push(
    { ...modelDefaults, id: 4, categoryId: 4, name: "Wiertarka udarowa Bosch GSB 18V", shortName: "BOSCH-GSB18", kind: "serializable", unitId: 1, minQuantity: 1 },
    { ...modelDefaults, id: 5, categoryId: 4, name: "Szlifierka kątowa Makita GA9020", shortName: "MAKITA-GA9020", kind: "serializable", unitId: 1, minQuantity: null },
    { ...modelDefaults, id: 6, categoryId: 5, name: "Młotek murarski 1 kg", shortName: "MLOTEK-1KG", kind: "returnable", unitId: 1, minQuantity: 2 },
    { ...modelDefaults, id: 7, categoryId: 6, name: "Poziomica aluminiowa 120 cm", shortName: "POZIOMICA-120", kind: "returnable", unitId: 1, minQuantity: 1 },
    { ...modelDefaults, id: 8, categoryId: 7, name: "Wkręty do drewna 4×50 mm", shortName: "WKRETY-4X50", kind: "consumable", unitId: 3, minQuantity: 5 },
    { ...modelDefaults, id: 9, categoryId: 8, name: "Silikon sanitarny biały 280 ml", shortName: "SILIKON-280", kind: "consumable", unitId: 1, minQuantity: 6 },
    { ...modelDefaults, id: 10, categoryId: 9, name: "Taśma malarska 48 mm × 50 m", shortName: "TASMA-48", kind: "consumable", unitId: 1, minQuantity: 5 },
  );

  const itemDefaults = { isActive: true, version: 0, createdAt };
  store.items.push(
    { ...itemDefaults, id: 4, itemModelId: 4, sectionId: 9, serialNumber: "SN-88213", quantity: 1 },
    { ...itemDefaults, id: 5, itemModelId: 5, sectionId: 9, serialNumber: "SN-88319", quantity: 1 },
    { ...itemDefaults, id: 6, itemModelId: 6, sectionId: 7, serialNumber: null, quantity: 8 },
    { ...itemDefaults, id: 7, itemModelId: 7, sectionId: 8, serialNumber: null, quantity: 4 },
    { ...itemDefaults, id: 8, itemModelId: 8, sectionId: 12, serialNumber: null, quantity: 12 },
    { ...itemDefaults, id: 9, itemModelId: 9, sectionId: 10, serialNumber: null, quantity: 4 },
    { ...itemDefaults, id: 10, itemModelId: 10, sectionId: 11, serialNumber: null, quantity: 2 },
  );

  store.loans.push(
    {
      id: 3,
      issuedById: 2,
      borrowerId: 3,
      issuedAt: `${getShiftedDate(now, -2)}T09:00:00`,
      dueDate: getShiftedDate(now, 5),
      settledAt: null,
      status: "open",
      remarks: "Budowa ul. Legnicka",
    },
    {
      id: 4,
      issuedById: 2,
      borrowerId: 3,
      issuedAt: `${getShiftedDate(now, -12)}T09:00:00`,
      dueDate: getShiftedDate(now, -4),
      settledAt: null,
      status: "open",
      remarks: "Remont biura",
    },
    {
      id: 5,
      issuedById: 2,
      borrowerId: 4,
      issuedAt: `${getShiftedDate(now, -1)}T10:30:00`,
      dueDate: getShiftedDate(now, 7),
      settledAt: null,
      status: "open",
      remarks: "Prace wykończeniowe",
    },
  );
  store.loanLines.push(
    { id: 3, loanId: 3, itemId: 5, qtyIssued: 1 },
    { id: 4, loanId: 3, itemId: 6, qtyIssued: 2 },
    { id: 5, loanId: 4, itemId: 7, qtyIssued: 1 },
    { id: 6, loanId: 5, itemId: 6, qtyIssued: 1 },
  );
}
