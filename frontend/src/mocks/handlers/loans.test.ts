import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { setToken } from "../../api/token";
import { getShiftedIsoDate, pinTodayToMidday, restoreClock } from "../../test/dates";
import { db } from "../db";
import { createFakeJwt } from "../jwt";
import { getAvailableQty } from "../stockRules";

type LoanLineResponse = {
  id: number;
  itemId: number;
  modelName: string;
  kind: string;
  unitSymbol: string;
  qtyIssued: number;
  qtyReturned: number;
  qtyOutstanding: number;
};

type LoanDetailResponse = {
  id: number;
  issuedBy: { id: number; firstName: string; lastName: string };
  borrower: { id: number; firstName: string; lastName: string; contactNumber: string | null };
  issuedAt: string;
  dueDate: string | null;
  settledAt: string | null;
  status: string;
  remarks: string | null;
  lineCount: number;
  openLineCount: number;
  isOverdue: boolean;
  lines: LoanLineResponse[];
  returns: unknown[];
};

// Signs requests in as the given seed login.
function signInAs(login: string) {
  setToken(createFakeJwt(login, Math.floor(Date.now() / 1000) + 3600), false);
}

// Issues a loan through the mock API.
function createLoan(body: Record<string, unknown>) {
  return apiFetch<LoanDetailResponse>("/loans", { method: "POST", body });
}

// Cancels a loan through the mock API.
function cancelLoan(loanId: number) {
  return apiFetch<LoanDetailResponse>(`/loans/${loanId}/cancel`, { method: "POST" });
}

beforeEach(() => {
  pinTodayToMidday();
  signInAs("warehouseman");
});
afterEach(restoreClock);

describe("mock loans", () => {
  it("lists loan summaries with counts, filtered by status list and borrower", async () => {
    const allLoans = await apiFetch<LoanDetailResponse[]>("/loans");
    expect(allLoans.map((loan) => loan.id)).toEqual([2, 1]);
    expect(allLoans[1]).toMatchObject({
      issuedBy: { id: 1, firstName: "Alex", lastName: "Administrator" },
      borrower: { id: 3, firstName: "Wade", lastName: "Worker" },
      status: "partially_returned",
      lineCount: 1,
      openLineCount: 1,
      isOverdue: true,
    });

    expect((await apiFetch<LoanDetailResponse[]>("/loans?borrowerId=3")).map((loan) => loan.id)).toEqual([1]);
    expect((await apiFetch<LoanDetailResponse[]>("/loans?status=open")).map((loan) => loan.id)).toEqual([2]);
    expect((await apiFetch<LoanDetailResponse[]>("/loans?status=open,partially_returned")).map((loan) => loan.id)).toEqual([2, 1]);
  });

  it("filters loans by item code, serial number or model name on any line, ignoring case", async () => {
    const getLoanIds = async (itemQuery: string) =>
      (await apiFetch<LoanDetailResponse[]>(`/loans?itemQuery=${encodeURIComponent(itemQuery)}`)).map((loan) => loan.id);
    db.loanLines.push({ id: 3, loanId: 1, itemId: 3, qtyIssued: 1 });

    expect(await getLoanIds("it-0002")).toEqual([1]);
    expect(await getLoanIds(" MT-0003 ")).toEqual([1]);
    expect(await getLoanIds("lt-2025")).toEqual([2]);
    expect(await getLoanIds("drill")).toEqual([1]);
    expect(await getLoanIds("work glo")).toEqual([1]);
    expect(await getLoanIds("IT-000")).toEqual([2, 1]);
    expect(await getLoanIds("nic-takiego")).toEqual([]);
    expect(await getLoanIds("")).toEqual([2, 1]);
  });

  it("tells on each line whether its unit allows fractions", async () => {
    const loanDetail = await apiFetch<LoanDetailResponse>("/loans/1");

    expect(loanDetail.lines[0]).toMatchObject({ unitAllowsFraction: false });
  });

  it("returns loan detail with outstanding quantities and returns", async () => {
    const loanDetail = await apiFetch<LoanDetailResponse>("/loans/1");

    expect(loanDetail.lines).toEqual([
      expect.objectContaining({ itemId: 2, modelName: "Cordless Drill", unitSymbol: "pcs", qtyIssued: 2, qtyReturned: 1, qtyOutstanding: 1 }),
    ]);
    expect(loanDetail.returns).toHaveLength(1);
    await expect(apiFetch("/loans/99")).rejects.toMatchObject({ status: 404 });
  });

  it("refuses loans to other roles", async () => {
    signInAs("worker");
    await expect(apiFetch("/loans")).rejects.toMatchObject({ status: 403 });
  });

  it("issues a loan as open with the caller as issuer", async () => {
    const createdLoan = await createLoan({
      borrowerId: 3,
      dueDate: getShiftedIsoDate(7),
      remarks: "Budowa",
      lines: [{ itemId: 2, qty: 2 }],
    });

    expect(createdLoan).toMatchObject({
      id: 3,
      status: "open",
      remarks: "Budowa",
      issuedBy: { id: 2, firstName: "Wanda" },
      borrower: { id: 3 },
      lineCount: 1,
    });
    expect(createdLoan.lines[0]).toMatchObject({ itemId: 2, qtyIssued: 2, qtyOutstanding: 2 });
    expect(getAvailableQty(db, 2)).toBe(1);
  });

  it("refuses more than the available quantity with the item named", async () => {
    await expect(createLoan({ borrowerId: 3, dueDate: getShiftedIsoDate(1), lines: [{ itemId: 2, qty: 4 }] })).rejects.toMatchObject({
      status: 409,
      message: "Niewystarczająca dostępność: Cordless Drill (dostępne: 3)",
      body: expect.objectContaining({ itemId: 2 }),
    });
    expect(db.loans).toHaveLength(2);
  });

  it("decrements a consumable quantity at issue", async () => {
    await createLoan({ borrowerId: 3, dueDate: getShiftedIsoDate(1), lines: [{ itemId: 3, qty: 2 }] });

    expect(db.items[2].quantity).toBe(1);
    expect(getAvailableQty(db, 3)).toBe(1);
  });

  it("rejects a past due date, bad quantities, inactive items and empty lines", async () => {
    const validLine = { itemId: 2, qty: 1 };
    const dueDate = getShiftedIsoDate(1);

    await expect(createLoan({ borrowerId: 3, dueDate: getShiftedIsoDate(-1), lines: [validLine] })).rejects.toMatchObject({ status: 400 });
    await expect(createLoan({ borrowerId: 3, dueDate, lines: [] })).rejects.toMatchObject({ status: 400 });
    await expect(createLoan({ borrowerId: 3, dueDate, lines: [{ itemId: 2, qty: 0 }] })).rejects.toMatchObject({ status: 400 });
    await expect(createLoan({ borrowerId: 3, dueDate, lines: [{ itemId: 2, qty: 1.5 }] })).rejects.toMatchObject({ status: 400 });
    db.items.push({ ...db.items[0], id: 4, serialNumber: "LT-2", quantity: 1 });
    await expect(createLoan({ borrowerId: 3, dueDate, lines: [{ itemId: 4, qty: 2 }] })).rejects.toMatchObject({ status: 400 });
    db.items[1].isActive = false;
    await expect(createLoan({ borrowerId: 3, dueDate, lines: [validLine] })).rejects.toMatchObject({ status: 400 });
    await expect(createLoan({ borrowerId: 99, dueDate, lines: [{ itemId: 3, qty: 1 }] })).rejects.toMatchObject({ status: 404 });
    expect(db.loans).toHaveLength(2);
  });

  it("accepts today as the due date", async () => {
    await expect(createLoan({ borrowerId: 3, dueDate: getShiftedIsoDate(0), lines: [{ itemId: 2, qty: 1 }] })).resolves.toMatchObject({
      status: "open",
    });
  });

  it("cancels an open loan without returns and restores consumables", async () => {
    const createdLoan = await createLoan({
      borrowerId: 3,
      dueDate: getShiftedIsoDate(1),
      lines: [
        { itemId: 2, qty: 3 },
        { itemId: 3, qty: 2 },
      ],
    });

    const cancelledLoan = await cancelLoan(createdLoan.id);

    expect(cancelledLoan.status).toBe("cancelled");
    expect(db.items[2].quantity).toBe(3);
    expect(getAvailableQty(db, 2)).toBe(3);
  });

  it("settles a consumable-only loan at issue", async () => {
    const createdLoan = await createLoan({ borrowerId: 3, dueDate: getShiftedIsoDate(1), lines: [{ itemId: 3, qty: 2 }] });

    expect(createdLoan.status).toBe("settled");
    expect(createdLoan.settledAt).toBe(createdLoan.issuedAt);
    expect(createdLoan.isOverdue).toBe(false);
    expect((await apiFetch<LoanDetailResponse[]>("/loans?status=open,partially_returned")).map((loan) => loan.id)).toEqual([2, 1]);
  });

  it("keeps a loan with a returnable line open", async () => {
    const createdLoan = await createLoan({
      borrowerId: 3,
      dueDate: getShiftedIsoDate(1),
      lines: [
        { itemId: 2, qty: 1 },
        { itemId: 3, qty: 1 },
      ],
    });

    expect(createdLoan).toMatchObject({ status: "open", settledAt: null });
  });

  it("cancels a settled consumable-only loan and restores the stock", async () => {
    const createdLoan = await createLoan({ borrowerId: 3, dueDate: getShiftedIsoDate(1), lines: [{ itemId: 3, qty: 2 }] });
    expect(db.items[2].quantity).toBe(1);

    const cancelledLoan = await cancelLoan(createdLoan.id);

    expect(cancelledLoan.status).toBe("cancelled");
    expect(cancelledLoan.settledAt).toBeNull();
    expect(db.items[2].quantity).toBe(3);
  });

  it("refuses to cancel a settled loan that has returns", async () => {
    db.loans[1].status = "settled";
    db.loanReturns.push({ ...db.loanReturns[0], id: 9, loanLineId: db.loanLines[1].id });
    await expect(cancelLoan(2)).rejects.toMatchObject({ status: 409 });
  });

  it("refuses to cancel a loan with returns or not open", async () => {
    await expect(cancelLoan(1)).rejects.toMatchObject({ status: 409 });
    db.loans[1].status = "cancelled";
    await expect(cancelLoan(2)).rejects.toMatchObject({ status: 409 });
    await expect(cancelLoan(99)).rejects.toMatchObject({ status: 404 });
  });
});
