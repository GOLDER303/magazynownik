import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { setToken } from "../../api/token";
import { getShiftedIsoDate, pinTodayToMidday, restoreClock } from "../../test/dates";
import { db } from "../db";
import { createFakeJwt } from "../jwt";

type OverdueLoanResponse = {
  loanId: number;
  status: string;
  issuedAt: string;
  dueDate: string;
  daysOverdue: number;
  borrowerId: number;
  borrowerFirstName: string;
  borrowerLastName: string;
  borrowerContact: string | null;
  issuedByName: string;
  openLines: number;
};

// Overdue loans from the mock API.
function getOverdueLoans() {
  return apiFetch<OverdueLoanResponse[]>("/loans/overdue");
}

beforeEach(() => {
  pinTodayToMidday();
  setToken(createFakeJwt("warehouseman", Math.floor(Date.now() / 1000) + 3600), false);
});
afterEach(restoreClock);

describe("mock overdue loans", () => {
  it("lists unsettled loans past their due date, most overdue first, with days overdue and the borrower", async () => {
    db.loans[0].dueDate = getShiftedIsoDate(-4);

    expect(await getOverdueLoans()).toEqual([
      expect.objectContaining({ loanId: 2, daysOverdue: 323 }),
      {
        loanId: 1,
        status: "partially_returned",
        issuedAt: "2026-01-05T09:00:00",
        dueDate: getShiftedIsoDate(-4),
        daysOverdue: 4,
        borrowerId: 3,
        borrowerFirstName: "Wade",
        borrowerLastName: "Worker",
        borrowerContact: db.users[2].contactNumber,
        issuedByName: "Alex Administrator",
        openLines: 1,
      },
    ]);
  });

  it("counts only open non-consumable lines", async () => {
    db.loanLines.push({ id: 3, loanId: 1, itemId: 3, qtyIssued: 1 }, { id: 4, loanId: 2, itemId: 2, qtyIssued: 1 });
    db.loanReturns.push({ id: 2, loanLineId: 4, qty: 1, condition: "ok", returnedAt: "2026-01-20T09:00:00", receivedById: 2, comment: null });

    const overdueLoans = await getOverdueLoans();

    expect(overdueLoans.find((loan) => loan.loanId === 1)?.openLines).toBe(1);
    expect(overdueLoans.find((loan) => loan.loanId === 2)?.openLines).toBe(1);
  });

  it("leaves out loans due today, without a due date, settled or cancelled", async () => {
    db.loans[0].dueDate = getShiftedIsoDate(0);
    db.loans[1].dueDate = null;
    expect(await getOverdueLoans()).toEqual([]);

    db.loans[0].dueDate = getShiftedIsoDate(-1);
    db.loans[0].status = "settled";
    db.loans[1].dueDate = getShiftedIsoDate(-1);
    db.loans[1].status = "cancelled";
    expect(await getOverdueLoans()).toEqual([]);
  });
});
