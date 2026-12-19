import { getLocalIsoDate } from "../features/shared/dateFormat";
import type { MockDb, MockLoan, MockLoanLine, MockUser } from "./db";

type LoanStore = Pick<MockDb, "users" | "loans" | "loanLines" | "loanReturns" | "items" | "itemModels" | "units">;

const OUTSTANDING_LOAN_STATUSES = new Set<MockLoan["status"]>(["open", "partially_returned"]);

// Rounds to the 3 decimals of a decimal(12,3) column.
function roundQuantity(quantity: number): number {
  return Math.round(quantity * 1000) / 1000;
}

// User reference as embedded in loan responses.
function toUserRef(store: LoanStore, userId: number) {
  const storedUser = store.users.find((user) => user.id === userId);
  return { id: userId, firstName: storedUser?.firstName ?? "", lastName: storedUser?.lastName ?? "" };
}

// Borrower reference with the contact number.
function toBorrowerRef(store: LoanStore, userId: number) {
  const storedUser: MockUser | undefined = store.users.find((user) => user.id === userId);
  return { ...toUserRef(store, userId), contactNumber: storedUser?.contactNumber ?? null };
}

// Loan line with model data and returned and outstanding quantities; consumables never outstanding.
export function toLoanLineResponse(store: LoanStore, loanLine: MockLoanLine) {
  const item = store.items.find((storedItem) => storedItem.id === loanLine.itemId);
  const itemModel = store.itemModels.find((storedModel) => storedModel.id === item?.itemModelId);
  const unit = store.units.find((storedUnit) => storedUnit.id === itemModel?.unitId);
  const kind = itemModel?.kind ?? "returnable";
  const qtyReturned = roundQuantity(
    store.loanReturns
      .filter((loanReturn) => loanReturn.loanLineId === loanLine.id)
      .reduce((returnedSum, loanReturn) => returnedSum + loanReturn.qty, 0),
  );
  return {
    id: loanLine.id,
    itemId: loanLine.itemId,
    itemModelId: itemModel?.id ?? 0,
    modelName: itemModel?.name ?? "",
    serialNumber: item?.serialNumber ?? null,
    kind,
    unitSymbol: unit?.symbol ?? "",
    unitAllowsFraction: unit?.allowsFraction ?? false,
    qtyIssued: loanLine.qtyIssued,
    qtyReturned,
    qtyOutstanding: kind === "consumable" ? 0 : roundQuantity(loanLine.qtyIssued - qtyReturned),
  };
}

// Settled when every non-consumable line is fully returned, otherwise partially returned.
export function getStatusAfterReturn(store: LoanStore, loanId: number): "partially_returned" | "settled" {
  const loanLines = store.loanLines.filter((loanLine) => loanLine.loanId === loanId).map((loanLine) => toLoanLineResponse(store, loanLine));
  return loanLines.every((loanLine) => loanLine.qtyOutstanding <= 0) ? "settled" : "partially_returned";
}

// Whether the loan is still out after its due date; mirrors v_overdue_loans.
export function isLoanOverdue(loan: MockLoan, now: Date): boolean {
  return OUTSTANDING_LOAN_STATUSES.has(loan.status) && loan.dueDate !== null && loan.dueDate < getLocalIsoDate(now);
}

// Whole calendar days from the due date to today.
function getDaysOverdue(dueDate: string, now: Date): number {
  const [yearText, monthText, dayText] = dueDate.split("-");
  const dueDayUtc = Date.UTC(Number(yearText), Number(monthText) - 1, Number(dayText));
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((todayUtc - dueDayUtc) / 86_400_000);
}

// Mirrors v_overdue_loans: unsettled loans past their due date with open non-consumable lines counted.
export function getOverdueLoans(store: LoanStore, now: Date) {
  return store.loans
    .filter((loan) => isLoanOverdue(loan, now))
    .sort((leftLoan, rightLoan) => (leftLoan.dueDate ?? "").localeCompare(rightLoan.dueDate ?? "") || leftLoan.id - rightLoan.id)
    .map((loan) => {
      const borrower = toBorrowerRef(store, loan.borrowerId);
      const issuer = toUserRef(store, loan.issuedById);
      const loanLines = store.loanLines.filter((loanLine) => loanLine.loanId === loan.id).map((loanLine) => toLoanLineResponse(store, loanLine));
      return {
        loanId: loan.id,
        status: loan.status,
        issuedAt: loan.issuedAt,
        dueDate: loan.dueDate as string,
        daysOverdue: getDaysOverdue(loan.dueDate as string, now),
        borrowerId: borrower.id,
        borrowerFirstName: borrower.firstName,
        borrowerLastName: borrower.lastName,
        borrowerContact: borrower.contactNumber,
        issuedByName: `${issuer.firstName} ${issuer.lastName}`,
        openLines: loanLines.filter((loanLine) => loanLine.qtyOutstanding > 0).length,
      };
    });
}

// Loan list entry with people, line counts and the overdue flag.
export function toLoanSummary(store: LoanStore, loan: MockLoan, now: Date) {
  const loanLines = store.loanLines.filter((loanLine) => loanLine.loanId === loan.id).map((loanLine) => toLoanLineResponse(store, loanLine));
  return {
    id: loan.id,
    issuedBy: toUserRef(store, loan.issuedById),
    borrower: toBorrowerRef(store, loan.borrowerId),
    issuedAt: loan.issuedAt,
    dueDate: loan.dueDate,
    settledAt: loan.settledAt,
    status: loan.status,
    remarks: loan.remarks,
    lineCount: loanLines.length,
    openLineCount: loanLines.filter((loanLine) => loanLine.qtyOutstanding > 0).length,
    isOverdue: isLoanOverdue(loan, now),
  };
}

// Loan summary plus its lines and returns.
export function toLoanDetail(store: LoanStore, loan: MockLoan, now: Date) {
  const loanLines = store.loanLines.filter((loanLine) => loanLine.loanId === loan.id);
  const loanLineIds = new Set(loanLines.map((loanLine) => loanLine.id));
  return {
    ...toLoanSummary(store, loan, now),
    lines: loanLines.map((loanLine) => toLoanLineResponse(store, loanLine)),
    returns: store.loanReturns
      .filter((loanReturn) => loanLineIds.has(loanReturn.loanLineId))
      .map((loanReturn) => ({
        id: loanReturn.id,
        loanLineId: loanReturn.loanLineId,
        qty: loanReturn.qty,
        condition: loanReturn.condition,
        returnedAt: loanReturn.returnedAt,
        receivedBy: toUserRef(store, loanReturn.receivedById),
        comment: loanReturn.comment,
      })),
  };
}
