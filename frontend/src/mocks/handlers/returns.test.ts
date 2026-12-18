import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { setToken } from "../../api/token";
import { getShiftedIsoDate, pinTodayToMidday, restoreClock } from "../../test/dates";
import { db } from "../db";
import { createFakeJwt } from "../jwt";
import { getAvailableQty } from "../stockRules";

type LoanDetailResponse = {
  id: number;
  status: string;
  settledAt: string | null;
  lines: { id: number; itemId: number; qtyReturned: number; qtyOutstanding: number }[];
  returns: { loanLineId: number; qty: number; condition: string; receivedBy: { id: number }; comment: string | null }[];
};

type ReturnLineRequest = {
  loanLineId: number;
  qty: number;
  condition: string;
  comment?: string;
};

// Signs requests in as the given seed login.
function signInAs(login: string) {
  setToken(createFakeJwt(login, Math.floor(Date.now() / 1000) + 3600), false);
}

// Issues a loan through the mock API.
function createLoan(lines: { itemId: number; qty: number }[]) {
  return apiFetch<LoanDetailResponse>("/loans", { method: "POST", body: { borrowerId: 3, dueDate: getShiftedIsoDate(3), lines } });
}

// Registers returns on a loan through the mock API.
function returnLoanLines(loanId: number, returns: ReturnLineRequest[]) {
  return apiFetch<LoanDetailResponse>(`/loans/${loanId}/returns`, { method: "POST", body: { returns } });
}

beforeEach(() => {
  pinTodayToMidday();
  signInAs("warehouseman");
});
afterEach(restoreClock);

describe("mock loan returns", () => {
  it("marks a loan partially returned after a partial return and records the receiver", async () => {
    const createdLoan = await createLoan([{ itemId: 2, qty: 3 }]);

    const returnedLoan = await returnLoanLines(createdLoan.id, [{ loanLineId: createdLoan.lines[0].id, qty: 1, condition: "ok" }]);

    expect(returnedLoan.status).toBe("partially_returned");
    expect(returnedLoan.settledAt).toBeNull();
    expect(returnedLoan.lines[0]).toMatchObject({ qtyReturned: 1, qtyOutstanding: 2 });
    expect(returnedLoan.returns).toEqual([
      expect.objectContaining({ qty: 1, condition: "ok", receivedBy: expect.objectContaining({ id: 2 }), comment: null }),
    ]);
    expect(getAvailableQty(db, 2)).toBe(1);
  });

  it("settles a loan once every non-consumable line is returned, ignoring consumable lines", async () => {
    const createdLoan = await createLoan([
      { itemId: 2, qty: 2 },
      { itemId: 3, qty: 1 },
    ]);
    const drillLine = createdLoan.lines.find((loanLine) => loanLine.itemId === 2)!;

    const settledLoan = await returnLoanLines(createdLoan.id, [{ loanLineId: drillLine.id, qty: 2, condition: "ok" }]);

    expect(settledLoan.status).toBe("settled");
    expect(settledLoan.settledAt).toMatch(/^2026-12-18T12:00/);
    expect(db.loans.find((loan) => loan.id === createdLoan.id)?.status).toBe("settled");
  });

  it("rejects quantities above the outstanding or not positive, consumable lines and foreign lines", async () => {
    const createdLoan = await createLoan([
      { itemId: 2, qty: 2 },
      { itemId: 3, qty: 1 },
    ]);
    const [drillLine, glovesLine] = createdLoan.lines;

    await expect(returnLoanLines(createdLoan.id, [{ loanLineId: drillLine.id, qty: 3, condition: "ok" }])).rejects.toMatchObject({ status: 400 });
    await expect(returnLoanLines(createdLoan.id, [{ loanLineId: drillLine.id, qty: 0, condition: "ok" }])).rejects.toMatchObject({ status: 400 });
    await expect(returnLoanLines(createdLoan.id, [{ loanLineId: drillLine.id, qty: 0.5, condition: "ok" }])).rejects.toMatchObject({ status: 400 });
    await expect(returnLoanLines(createdLoan.id, [{ loanLineId: glovesLine.id, qty: 1, condition: "ok" }])).rejects.toMatchObject({ status: 400 });
    await expect(returnLoanLines(createdLoan.id, [{ loanLineId: 1, qty: 1, condition: "ok" }])).rejects.toMatchObject({ status: 400 });
    await expect(returnLoanLines(createdLoan.id, [])).rejects.toMatchObject({ status: 400 });
    expect(db.loanReturns).toHaveLength(1);
  });

  it("refuses returns on a settled or cancelled loan", async () => {
    db.loans[0].status = "settled";
    await expect(returnLoanLines(1, [{ loanLineId: 1, qty: 1, condition: "ok" }])).rejects.toMatchObject({ status: 409 });
    db.loans[1].status = "cancelled";
    await expect(returnLoanLines(2, [{ loanLineId: 2, qty: 1, condition: "ok" }])).rejects.toMatchObject({ status: 409 });
    await expect(returnLoanLines(99, [{ loanLineId: 2, qty: 1, condition: "ok" }])).rejects.toMatchObject({ status: 404 });
  });

  it("takes damaged and lost pieces off the stock and keeps their comments", async () => {
    const versionBefore = db.items[1].version;

    const returnedLoan = await returnLoanLines(1, [{ loanLineId: 1, qty: 1, condition: "lost", comment: "Zgubiona na budowie" }]);

    expect(returnedLoan.status).toBe("settled");
    expect(returnedLoan.returns.at(-1)).toMatchObject({ condition: "lost", comment: "Zgubiona na budowie" });
    expect(db.items[1].quantity).toBe(3);
    expect(db.items[1].version).toBe(versionBefore + 1);
    expect(getAvailableQty(db, 2)).toBe(3);
  });

  it("withdraws a damaged serialized item", async () => {
    await returnLoanLines(2, [{ loanLineId: 2, qty: 1, condition: "damaged", comment: "Pęknięty ekran" }]);

    expect(db.items[0]).toMatchObject({ isActive: false, quantity: 1 });
  });
});
