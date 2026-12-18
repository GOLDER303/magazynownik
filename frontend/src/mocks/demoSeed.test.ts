import { beforeEach, describe, expect, it } from "vitest";
import { db, resetDb } from "./db";
import { applyDemoSeed } from "./demoSeed";
import { getLowStock, getStockRows } from "./stockRules";

const NOW = new Date("2026-03-10T10:00:00");

beforeEach(() => resetDb());

describe("applyDemoSeed", () => {
  it("keeps the V11 base and adds Polish demo stock after it", () => {
    applyDemoSeed(db, NOW);

    const stockRows = getStockRows(db, { includeInactive: false });
    expect(stockRows.slice(0, 3).map((stockRow) => stockRow.modelName)).toEqual(["Laptop", "Cordless Drill", "Work Gloves"]);
    expect(stockRows.map((stockRow) => stockRow.modelName)).toEqual(
      expect.arrayContaining(["Wiertarka udarowa Bosch GSB 18V", "Młotek murarski 1 kg", "Wkręty do drewna 4×50 mm", "Taśma malarska 48 mm × 50 m"]),
    );
  });

  it("puts some demo items on loan, one loan overdue", () => {
    applyDemoSeed(db, NOW);

    const grinderRow = getStockRows(db, { includeInactive: false }).find((stockRow) => stockRow.serialNumber === "SN-88319");
    expect(grinderRow).toMatchObject({ qtyAvailable: 0, qtyOnLoan: 1, sectionPath: "Main Warehouse > Regał 3 > Półka B" });
    expect(db.loans.some((loan) => loan.dueDate !== null && loan.dueDate < "2026-03-10" && loan.status === "open")).toBe(true);
  });

  it("leaves some demo models below their minimum", () => {
    applyDemoSeed(db, NOW);

    expect(getLowStock(db).map((lowRow) => lowRow.modelName)).toEqual(
      expect.arrayContaining(["Silikon sanitarny biały 280 ml", "Taśma malarska 48 mm × 50 m"]),
    );
  });
});
