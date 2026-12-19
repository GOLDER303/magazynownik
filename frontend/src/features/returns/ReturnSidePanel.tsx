import { Check, PencilLine } from "lucide-react";
import { useId } from "react";
import { Button } from "../../ui/Button";
import { REQUIRED_LABEL_CLASS } from "../../ui/fieldStyles";
import { LoanStatusPill } from "../loans/LoanStatusPill";
import type { LoanLine } from "../loans/api";
import { HeaderField } from "../loans/HeaderField";
import { getFormLine, getReturnCommentError, type ReturnFormLine, type ReturnFormLines } from "./returnForm";

type ReturnSidePanelProps = {
  defectLines: LoanLine[];
  formLines: ReturnFormLines;
  receiverName: string;
  returnDateText: string;
  predictedStatus: "partially_returned" | "settled";
  returnedLineCount: number;
  canSubmit: boolean;
  isPending: boolean;
  errorMessage: string | undefined;
  onLineChange: (loanLineId: number, formLinePatch: Partial<ReturnFormLine>) => void;
  onSubmit: () => void;
};

// Required defect description of one damaged or lost line.
function DefectCommentField({ loanLine, formLine, onLineChange }: { loanLine: LoanLine; formLine: ReturnFormLine; onLineChange: ReturnSidePanelProps["onLineChange"] }) {
  const fieldId = useId();
  const commentError = getReturnCommentError(formLine);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className={`text-xs font-semibold text-ink-soft ${REQUIRED_LABEL_CLASS}`}>
        Opis usterki: {loanLine.modelName}
      </label>
      <textarea
        id={fieldId}
        rows={3}
        aria-invalid={commentError ? true : undefined}
        value={formLine.comment}
        onChange={(event) => onLineChange(loanLine.id, { comment: event.target.value })}
        className={`rounded-lg border bg-white px-3 py-2 text-sm text-ink outline-none focus:border-accent ${commentError ? "border-danger" : "border-field-line"}`}
      />
      {commentError && <p className="text-xs text-danger">{commentError}</p>}
    </div>
  );
}

// Defect protocol for damaged or lost lines, the return summary and the submit button.
export function ReturnSidePanel({
  defectLines,
  formLines,
  receiverName,
  returnDateText,
  predictedStatus,
  returnedLineCount,
  canSubmit,
  isPending,
  errorMessage,
  onLineChange,
  onSubmit,
}: ReturnSidePanelProps) {
  return (
    <div className="flex flex-col gap-5">
      {defectLines.length > 0 && (
        <section aria-label="Protokół usterki" className="rounded-xl border border-line bg-white">
          <h2 className="flex items-center gap-2 border-b border-line px-6 py-4 font-semibold text-ink">
            <PencilLine aria-hidden="true" className="size-4" />
            Protokół usterki
          </h2>
          <div className="flex flex-col gap-4 p-6">
            {defectLines.map((loanLine) => (
              <DefectCommentField
                key={loanLine.id}
                loanLine={loanLine}
                formLine={getFormLine(formLines, loanLine.id)}
                onLineChange={onLineChange}
              />
            ))}
          </div>
        </section>
      )}
      <section aria-label="Podsumowanie zwrotu" className="rounded-xl border border-line bg-white p-6">
        <dl className="flex flex-col gap-4">
          <HeaderField label="Przyjmuje">{receiverName}</HeaderField>
          <HeaderField label="Data zwrotu">{returnDateText}</HeaderField>
          <HeaderField label="Nowy status dokumentu">
            {returnedLineCount > 0 ? <LoanStatusPill displayStatus={predictedStatus} /> : "—"}
          </HeaderField>
        </dl>
        {errorMessage && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {errorMessage}
          </p>
        )}
        <Button className="mt-5 w-full" disabled={!canSubmit || isPending} onClick={onSubmit}>
          <Check aria-hidden="true" className="size-4" />
          Zatwierdź zwrot ({returnedLineCount} poz.)
        </Button>
      </section>
    </div>
  );
}
