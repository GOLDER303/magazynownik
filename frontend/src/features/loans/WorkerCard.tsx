import { useId } from "react";
import { Link } from "react-router";
import { ROLE_LABELS } from "../../auth/roles";
import { getFullName, getInitials } from "../shared/personName";
import type { UserResponse } from "../users/api";
import { useLoans } from "./api";
import { getDocumentCountLabel, getLoanDisplayStatus } from "./loanList";

// Picked worker with their active loan and overdue return counts and a link to their history.
export function WorkerCard({ worker, todayIsoDate }: { worker: UserResponse; todayIsoDate: string }) {
  const activeLabelId = useId();
  const overdueLabelId = useId();
  const workerLoansQuery = useLoans({ borrowerId: worker.id, status: ["open", "partially_returned"] });
  const activeLoans = workerLoansQuery.data ?? [];
  const overdueCount = activeLoans.filter((loan) => getLoanDisplayStatus(loan, todayIsoDate) === "overdue").length;
  const isCountKnown = workerLoansQuery.data !== undefined;

  return (
    <section aria-label="Karta pracownika" className="flex items-center gap-4 rounded-xl border border-line bg-[#fafbfc] px-5 py-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#fff1e5] text-sm font-bold text-accent">
        {getInitials(worker.firstName, worker.lastName)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{getFullName(worker)}</p>
        <p className="text-xs text-muted">
          {ROLE_LABELS[worker.role]} · {worker.isActive ? "konto aktywne" : "konto nieaktywne"}
        </p>
      </div>
      <dl className="flex gap-6 text-right">
        <div>
          <dt id={activeLabelId} className="text-xs text-muted">
            Aktywne wypożyczenia
          </dt>
          <dd aria-labelledby={activeLabelId} className="font-semibold text-ink">
            {isCountKnown ? getDocumentCountLabel(activeLoans.length) : "…"}
          </dd>
        </div>
        <div>
          <dt id={overdueLabelId} className="text-xs text-muted">
            Zaległe zwroty
          </dt>
          <dd aria-labelledby={overdueLabelId} className={`font-semibold ${overdueCount > 0 ? "text-danger" : "text-[#1e7b3c]"}`}>
            {isCountKnown ? (overdueCount > 0 ? overdueCount : "brak") : "…"}
          </dd>
        </div>
      </dl>
      <Link
        to={`/history/worker/${worker.id}`}
        className="rounded-lg border border-field-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:bg-page"
      >
        Historia pracownika
      </Link>
    </section>
  );
}
