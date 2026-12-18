import { useId, type ReactNode } from "react";
import { Button } from "./Button";

type ConfirmDialogProps = {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  isPending?: boolean;
  errorMessage?: string;
};

// Modal asking to confirm a destructive action.
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  onConfirm,
  onCancel,
  isPending = false,
  errorMessage,
}: ConfirmDialogProps) {
  const titleId = useId();
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onKeyDown={(event) => {
          if (event.key === "Escape") onCancel();
        }}
      >
        <h2 id={titleId} className="text-lg font-semibold text-ink">
          {title}
        </h2>
        <div className="mt-2 text-sm text-ink-soft">{children}</div>
        {errorMessage && (
          <p role="alert" className="mt-4 rounded-lg bg-[#fdeaea] px-3 py-2 text-sm text-danger">
            {errorMessage}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} autoFocus>
            Anuluj
          </Button>
          <Button onClick={onConfirm} disabled={isPending} className="bg-danger hover:bg-[#a52020]">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
