import { useQueryClient } from "@tanstack/react-query";
import { Undo2, XCircle } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { ApiError } from "../../api/client";
import { describeError } from "../../api/errors";
import { Button } from "../../ui/Button";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { ErrorState } from "../../ui/ErrorState";
import { PageHeader } from "../../ui/PageHeader";
import { Spinner } from "../../ui/Spinner";
import { useToast } from "../../ui/toastContext";
import { formatDate, getLocalIsoDate } from "../shared/dateFormat";
import { formatQuantity } from "../shared/numberFormat";
import { getFullName } from "../shared/personName";
import { getItemCode } from "../stock/stockList";
import { useCancelLoan, useLoan, type LoanDetail, type LoanLine, type LoanReturn } from "./api";
import { getLoanDisplayStatus, getLoanNumber } from "./loanList";
import { LoanStatusPill } from "./LoanStatusPill";

const RETURN_CONDITION_LABELS: Record<LoanReturn["condition"], string> = {
  ok: "Sprawny",
  damaged: "Uszkodzony",
  lost: "Zagubiony",
};

const LINK_BUTTON_CLASS =
  "inline-flex items-center gap-2 rounded-lg border border-field-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-page";

// One label and value of the document header.
function HeaderField({ label, children }: { label: string; children: ReactNode }) {
  const labelId = useId();
  return (
    <div>
      <dt id={labelId} className="text-xs text-muted">
        {label}
      </dt>
      <dd aria-labelledby={labelId} className="mt-1 text-sm font-semibold text-ink">
        {children}
      </dd>
    </div>
  );
}

// Card with a title above a table.
function TableCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white">
      <h2 className="border-b border-line px-6 py-4 font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

const lineColumns: DataTableColumn<LoanLine>[] = [
  { key: "item", header: "Przedmiot", render: (loanLine) => <span className="font-semibold">{loanLine.modelName}</span> },
  {
    key: "code",
    header: "Kod",
    render: (loanLine) => <span className="font-mono text-[13px] text-ink-soft">{getItemCode(loanLine)}</span>,
  },
  { key: "serial", header: "Nr seryjny", render: (loanLine) => <span className="font-mono text-[13px]">{loanLine.serialNumber ?? "—"}</span> },
  { key: "unit", header: "Jedn.", render: (loanLine) => loanLine.unitSymbol },
  { key: "issued", header: "Wydano", render: (loanLine) => formatQuantity(loanLine.qtyIssued) },
  { key: "returned", header: "Zwrócono", render: (loanLine) => formatQuantity(loanLine.qtyReturned) },
  {
    key: "outstanding",
    header: "Pozostało",
    render: (loanLine) => <strong>{formatQuantity(loanLine.qtyOutstanding)}</strong>,
  },
];

// Columns of the returns history; the item comes from the loan's lines.
function getReturnColumns(loanLines: LoanLine[]): DataTableColumn<LoanReturn>[] {
  const getLine = (loanReturn: LoanReturn) => loanLines.find((loanLine) => loanLine.id === loanReturn.loanLineId);
  return [
    { key: "date", header: "Data", render: (loanReturn) => formatDate(loanReturn.returnedAt) },
    { key: "item", header: "Przedmiot", render: (loanReturn) => getLine(loanReturn)?.modelName ?? "—" },
    {
      key: "qty",
      header: "Ilość",
      render: (loanReturn) => `${formatQuantity(loanReturn.qty)} ${getLine(loanReturn)?.unitSymbol ?? ""}`,
    },
    { key: "condition", header: "Stan", render: (loanReturn) => RETURN_CONDITION_LABELS[loanReturn.condition] },
    { key: "receivedBy", header: "Przyjął", render: (loanReturn) => getFullName(loanReturn.receivedBy) },
    { key: "comment", header: "Komentarz", render: (loanReturn) => loanReturn.comment ?? "—" },
  ];
}

// Header, lines and returns of a loaded loan, with cancel and return actions.
function LoanDetailView({ loan }: { loan: LoanDetail }) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const cancelLoanMutation = useCancelLoan();
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const loanNumber = getLoanNumber(loan);
  const displayStatus = getLoanDisplayStatus(loan, getLocalIsoDate(new Date()));
  const canCancel = loan.status === "open" && loan.returns.length === 0;
  const canReturn = loan.status === "open" || loan.status === "partially_returned";

  // Opens the cancel dialog without an error of an earlier attempt.
  function openCancelDialog() {
    cancelLoanMutation.reset();
    setIsCancelDialogOpen(true);
  }

  // Closes the cancel dialog and drops its error.
  function closeCancelDialog() {
    cancelLoanMutation.reset();
    setIsCancelDialogOpen(false);
  }

  // Cancels the loan and closes the dialog; a conflict reloads the loan data.
  function cancelLoan() {
    cancelLoanMutation.mutate(loan.id, {
      onSuccess: () => {
        setIsCancelDialogOpen(false);
        showToast(`Anulowano ${loanNumber}`);
      },
      onError: (error) => {
        if (error instanceof ApiError && error.status === 409) void queryClient.invalidateQueries({ queryKey: ["loans"] });
      },
    });
  }

  return (
    <>
      <PageHeader
        title={loanNumber}
        actions={
          <>
            <LoanStatusPill displayStatus={displayStatus} />
            {canReturn && (
              <Link to={`/loans/return?loanId=${loan.id}`} className={LINK_BUTTON_CLASS}>
                <Undo2 aria-hidden="true" className="size-4" />
                Przyjmij zwrot
              </Link>
            )}
            {canCancel && (
              <Button variant="secondary" onClick={openCancelDialog}>
                <XCircle aria-hidden="true" className="size-4" />
                Anuluj wypożyczenie
              </Button>
            )}
          </>
        }
      />
      <div className="flex flex-col gap-5">
        <section aria-label="Dane dokumentu" className="rounded-xl border border-line bg-white p-6">
          <dl className="grid grid-cols-3 gap-x-6 gap-y-4">
            <HeaderField label="Pracownik">{getFullName(loan.borrower)}</HeaderField>
            <HeaderField label="Wydał">{getFullName(loan.issuedBy)}</HeaderField>
            <HeaderField label="Kontakt">{loan.borrower.contactNumber ?? "—"}</HeaderField>
            <HeaderField label="Data wydania">{formatDate(loan.issuedAt)}</HeaderField>
            <HeaderField label="Termin zwrotu">{formatDate(loan.dueDate)}</HeaderField>
            <HeaderField label="Data rozliczenia">{formatDate(loan.settledAt)}</HeaderField>
            <div className="col-span-3">
              <HeaderField label="Uwagi">{loan.remarks ?? "—"}</HeaderField>
            </div>
          </dl>
        </section>
        <TableCard title="Pozycje">
          <DataTable ariaLabel="Pozycje dokumentu" columns={lineColumns} rows={loan.lines} getRowKey={(loanLine) => loanLine.id} />
        </TableCard>
        <TableCard title="Historia zwrotów">
          <DataTable
            ariaLabel="Historia zwrotów"
            columns={getReturnColumns(loan.lines)}
            rows={loan.returns}
            getRowKey={(loanReturn) => loanReturn.id}
            emptyContent={<EmptyState title="Brak zwrotów" />}
          />
        </TableCard>
      </div>
      {isCancelDialogOpen && (
        <ConfirmDialog
          title="Anulować wypożyczenie?"
          confirmLabel="Anuluj wypożyczenie"
          onConfirm={cancelLoan}
          onCancel={closeCancelDialog}
          isPending={cancelLoanMutation.isPending}
          errorMessage={
            cancelLoanMutation.error
              ? describeError(cancelLoanMutation.error, { 409: "Można anulować tylko otwarte wypożyczenie bez zwrotów" })
              : undefined
          }
        >
          Dokument {loanNumber} zostanie anulowany, a wydane przedmioty i materiały wrócą na stan.
        </ConfirmDialog>
      )}
    </>
  );
}

// Loan detail page at /loans/:loanId.
export function LoanDetailPage() {
  const { loanId } = useParams();
  const loanQuery = useLoan(Number(loanId));
  if (loanQuery.isPending) {
    return (
      <div className="flex justify-center p-8">
        <Spinner />
      </div>
    );
  }
  if (loanQuery.error) {
    return (
      <ErrorState
        message={describeError(loanQuery.error, { 404: "Nie znaleziono wypożyczenia" })}
        onRetry={() => loanQuery.refetch()}
      />
    );
  }
  return <LoanDetailView loan={loanQuery.data} />;
}
