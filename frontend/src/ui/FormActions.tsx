import { Check } from "lucide-react";
import { Button } from "./Button";

type FormActionsProps = {
  submitLabel?: string;
  onCancel: () => void;
  isPending?: boolean;
  errorMessage?: string;
};

// Form-level error plus submit and cancel buttons at the bottom of a panel form.
export function FormActions({ submitLabel = "Zapisz", onCancel, isPending = false, errorMessage }: FormActionsProps) {
  return (
    <>
      {errorMessage && (
        <p role="alert" className="rounded-lg bg-[#fdeaea] px-3 py-2 text-sm text-danger">
          {errorMessage}
        </p>
      )}
      <div className="flex gap-2 pt-1">
        <Button type="submit" className="h-10 flex-1" disabled={isPending}>
          <Check aria-hidden="true" className="size-4" />
          {submitLabel}
        </Button>
        <Button variant="secondary" className="h-10" onClick={onCancel}>
          Anuluj
        </Button>
      </div>
    </>
  );
}
