import type { UseMutationResult } from "@tanstack/react-query";
import { describeError } from "../../api/errors";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { useToast } from "../../ui/toastContext";

type DeleteRecordDialogProps = {
  title: string;
  recordLabel: string;
  recordId: number;
  deleteMutation: UseMutationResult<void, Error, number>;
  errorOverrides: Partial<Record<number, string>>;
  successMessage: string;
  onClose: () => void;
};

// Confirms a delete, shows its Polish error inline and a toast on success.
export function DeleteRecordDialog({
  title,
  recordLabel,
  recordId,
  deleteMutation,
  errorOverrides,
  successMessage,
  onClose,
}: DeleteRecordDialogProps) {
  const { showToast } = useToast();

  // Deletes the record and closes the dialog when it worked.
  function confirmDelete() {
    deleteMutation.mutate(recordId, {
      onSuccess: () => {
        showToast(successMessage);
        onClose();
      },
    });
  }

  // Closes the dialog and forgets the last error.
  function cancelDelete() {
    deleteMutation.reset();
    onClose();
  }

  return (
    <ConfirmDialog
      title={title}
      confirmLabel="Usuń"
      onConfirm={confirmDelete}
      onCancel={cancelDelete}
      isPending={deleteMutation.isPending}
      errorMessage={deleteMutation.error ? describeError(deleteMutation.error, errorOverrides) : undefined}
    >
      Czy na pewno usunąć <strong>{recordLabel}</strong>? Tej operacji nie można cofnąć.
    </ConfirmDialog>
  );
}
