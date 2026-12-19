import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import type { ItemKind } from "../../api/types";

export type LoanStatus = "open" | "partially_returned" | "settled" | "cancelled";

export type LoanUserRef = {
  id: number;
  firstName: string;
  lastName: string;
};

export type LoanSummary = {
  id: number;
  issuedBy: LoanUserRef;
  borrower: LoanUserRef & { contactNumber: string | null };
  issuedAt: string;
  dueDate: string | null;
  settledAt: string | null;
  status: LoanStatus;
  remarks: string | null;
  lineCount: number;
  openLineCount: number;
  isOverdue: boolean;
};

export type LoanLine = {
  id: number;
  itemId: number;
  itemModelId: number;
  modelName: string;
  serialNumber: string | null;
  kind: ItemKind;
  unitSymbol: string;
  unitAllowsFraction: boolean;
  qtyIssued: number;
  qtyReturned: number;
  qtyOutstanding: number;
};

export type ReturnCondition = "ok" | "damaged" | "lost";

export type LoanReturn = {
  id: number;
  loanLineId: number;
  qty: number;
  condition: ReturnCondition;
  returnedAt: string;
  receivedBy: LoanUserRef;
  comment: string | null;
};

export type LoanDetail = LoanSummary & {
  lines: LoanLine[];
  returns: LoanReturn[];
};

export type LoanCreateRequest = {
  borrowerId: number;
  dueDate?: string | null;
  remarks?: string | null;
  lines: { itemId: number; qty: number }[];
};

export type LoanReturnRequest = {
  returns: { loanLineId: number; qty: number; condition: ReturnCondition; comment?: string }[];
};

export type LoanListParams = {
  status?: LoanStatus[];
  borrowerId?: number;
};

// Resources whose data changes when a loan is issued or cancelled.
const LOAN_RELATED_RESOURCES = ["loans", "stock", "lowStock", "items", "overdue", "operations"];

// Query string of the list filters.
function getLoanListSearch(loanListParams: LoanListParams): string {
  const searchParams = new URLSearchParams();
  if (loanListParams.status?.length) searchParams.set("status", loanListParams.status.join(","));
  if (loanListParams.borrowerId !== undefined) searchParams.set("borrowerId", String(loanListParams.borrowerId));
  const searchText = searchParams.toString();
  return searchText ? `?${searchText}` : "";
}

// Loans matching the status list and borrower.
export function useLoans(loanListParams: LoanListParams = {}, { isEnabled = true }: { isEnabled?: boolean } = {}) {
  return useQuery({
    queryKey: ["loans", "list", loanListParams],
    queryFn: () => apiFetch<LoanSummary[]>(`/loans${getLoanListSearch(loanListParams)}`),
    enabled: isEnabled,
  });
}

// Loans still out: open or partially returned.
export function useActiveLoans() {
  return useLoans({ status: ["open", "partially_returned"] });
}

// One loan with lines and returns.
export function useLoan(loanId: number) {
  return useQuery({ queryKey: ["loans", loanId], queryFn: () => apiFetch<LoanDetail>(`/loans/${loanId}`) });
}

// Invalidates loans and every resource a loan changes.
function useInvalidateLoanResources() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(LOAN_RELATED_RESOURCES.map((resourceName) => queryClient.invalidateQueries({ queryKey: [resourceName] })));
}

// Issues a loan.
export function useCreateLoan() {
  const invalidateLoanResources = useInvalidateLoanResources();
  return useMutation({
    mutationFn: (loanRequest: LoanCreateRequest) => apiFetch<LoanDetail>("/loans", { method: "POST", body: loanRequest }),
    onSuccess: invalidateLoanResources,
  });
}

// Cancels an open loan without returns.
export function useCancelLoan() {
  const invalidateLoanResources = useInvalidateLoanResources();
  return useMutation({
    mutationFn: (loanId: number) => apiFetch<LoanDetail>(`/loans/${loanId}/cancel`, { method: "POST" }),
    onSuccess: invalidateLoanResources,
  });
}
