import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import type { LoanLine, LoanSummary } from "../loans/api";
import type { UserResponse } from "../users/api";

export type MyLoan = LoanSummary & { lines: LoanLine[] };

// Loans of the signed in worker with their lines, newest first.
export function useMyLoans() {
  return useQuery({ queryKey: ["me", "loans"], queryFn: () => apiFetch<MyLoan[]>("/me/loans") });
}

// Full personal data of the signed in user.
export function useMyProfile() {
  return useQuery({ queryKey: ["me", "profile"], queryFn: () => apiFetch<UserResponse>("/me") });
}
