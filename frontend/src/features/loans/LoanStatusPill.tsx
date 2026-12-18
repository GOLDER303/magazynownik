import { StatusPill, type StatusTone } from "../../ui/StatusPill";
import { LOAN_STATUS_LABELS, type LoanDisplayStatus } from "./loanList";

const LOAN_STATUS_TONES: Record<LoanDisplayStatus, StatusTone> = {
  open: "info",
  partially_returned: "warning",
  settled: "success",
  cancelled: "neutral",
  overdue: "danger",
};

export function LoanStatusPill({ displayStatus }: { displayStatus: LoanDisplayStatus }) {
  return <StatusPill tone={LOAN_STATUS_TONES[displayStatus]}>{LOAN_STATUS_LABELS[displayStatus]}</StatusPill>;
}
