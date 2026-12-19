import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import type { ItemKind } from "../../api/types";
import type { LoanUserRef, ReturnCondition } from "../loans/api";

export type OperationType = "issue" | "return";

export type Operation = {
  type: OperationType;
  at: string;
  loanId: number;
  itemId: number;
  kind: ItemKind;
  modelName: string;
  serialNumber: string | null;
  unitSymbol: string;
  qty: number;
  condition?: ReturnCondition;
  performedBy: LoanUserRef;
  borrower: LoanUserRef;
};

export type OperationListParams = {
  from?: string;
  to?: string;
  type?: OperationType;
  performedById?: number;
  borrowerId?: number;
};

// Query string of the operation filters.
function getOperationSearch(operationListParams: OperationListParams): string {
  const searchParams = new URLSearchParams();
  Object.entries(operationListParams).forEach(([paramName, paramValue]) => {
    if (paramValue !== undefined && paramValue !== "") searchParams.set(paramName, String(paramValue));
  });
  const searchText = searchParams.toString();
  return searchText ? `?${searchText}` : "";
}

// Issues and returns matching the filters, newest first.
export function useOperations(operationListParams: OperationListParams = {}, { isEnabled = true }: { isEnabled?: boolean } = {}) {
  return useQuery({
    queryKey: ["operations", "list", operationListParams],
    queryFn: () => apiFetch<Operation[]>(`/operations${getOperationSearch(operationListParams)}`),
    enabled: isEnabled,
  });
}
