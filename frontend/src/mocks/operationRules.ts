import { getLocalIsoDate } from "../features/shared/dateFormat";
import { toLoanLineResponse } from "./loanRules";
import type { MockDb } from "./db";

type OperationStore = Pick<MockDb, "users" | "loans" | "loanLines" | "loanReturns" | "items" | "itemModels" | "units">;

export type OperationFilters = {
  from: string | null;
  to: string | null;
  borrowerId: number | null;
  performedById: number | null;
  type: string | null;
};

// User reference as embedded in operation rows.
function toPersonRef(store: OperationStore, userId: number) {
  const storedUser = store.users.find((user) => user.id === userId);
  return { id: userId, firstName: storedUser?.firstName ?? "", lastName: storedUser?.lastName ?? "" };
}

// Issues of loan lines (cancelled loans left out) and registered returns, newest first.
export function getOperations(store: OperationStore, filters: OperationFilters) {
  const issueOperations = store.loanLines.flatMap((loanLine) => {
    const loan = store.loans.find((storedLoan) => storedLoan.id === loanLine.loanId);
    if (!loan || loan.status === "cancelled") return [];
    const lineResponse = toLoanLineResponse(store, loanLine);
    return [
      {
        type: "issue" as const,
        at: loan.issuedAt,
        loanId: loan.id,
        itemId: lineResponse.itemId,
        kind: lineResponse.kind,
        modelName: lineResponse.modelName,
        serialNumber: lineResponse.serialNumber,
        unitSymbol: lineResponse.unitSymbol,
        qty: loanLine.qtyIssued,
        performedBy: toPersonRef(store, loan.issuedById),
        borrower: toPersonRef(store, loan.borrowerId),
      },
    ];
  });
  const returnOperations = store.loanReturns.flatMap((loanReturn) => {
    const loanLine = store.loanLines.find((storedLine) => storedLine.id === loanReturn.loanLineId);
    const loan = store.loans.find((storedLoan) => storedLoan.id === loanLine?.loanId);
    if (!loanLine || !loan) return [];
    const lineResponse = toLoanLineResponse(store, loanLine);
    return [
      {
        type: "return" as const,
        at: loanReturn.returnedAt,
        loanId: loan.id,
        itemId: lineResponse.itemId,
        kind: lineResponse.kind,
        modelName: lineResponse.modelName,
        serialNumber: lineResponse.serialNumber,
        unitSymbol: lineResponse.unitSymbol,
        qty: loanReturn.qty,
        condition: loanReturn.condition,
        performedBy: toPersonRef(store, loanReturn.receivedById),
        borrower: toPersonRef(store, loan.borrowerId),
      },
    ];
  });
  return [...issueOperations, ...returnOperations]
    .filter(
      (operation) =>
        (!filters.type || operation.type === filters.type) &&
        (!filters.from || getLocalIsoDate(new Date(operation.at)) >= filters.from) &&
        (!filters.to || getLocalIsoDate(new Date(operation.at)) <= filters.to) &&
        (filters.borrowerId === null || operation.borrower.id === filters.borrowerId) &&
        (filters.performedById === null || operation.performedBy.id === filters.performedById),
    )
    .sort((leftOperation, rightOperation) => rightOperation.at.localeCompare(leftOperation.at));
}
