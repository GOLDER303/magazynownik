import { Pencil, Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { describeError } from "../../api/errors";
import { Button } from "../../ui/Button";
import { ErrorState } from "../../ui/ErrorState";
import { IconButton } from "../../ui/IconButton";
import { Spinner } from "../../ui/Spinner";

type DictionaryTabLayoutProps = {
  addLabel: string;
  onAdd: () => void;
  isLoading: boolean;
  loadError: unknown;
  onRetry: () => void;
  table: ReactNode;
  panel: ReactNode;
};

// Toolbar, table card and optional side panel shared by the dictionary tabs.
export function DictionaryTabLayout({ addLabel, onAdd, isLoading, loadError, onRetry, table, panel }: DictionaryTabLayoutProps) {
  return (
    <div className={`grid gap-5 ${panel ? "grid-cols-[minmax(0,1fr)_380px]" : "grid-cols-1"}`}>
      <div className="flex flex-col gap-4">
        <div className="flex justify-end">
          <Button onClick={onAdd}>
            <Plus aria-hidden="true" className="size-4" />
            {addLabel}
          </Button>
        </div>
        {isLoading ? (
          <div className="flex justify-center p-8">
            <Spinner />
          </div>
        ) : loadError ? (
          <ErrorState message={describeError(loadError)} onRetry={onRetry} />
        ) : (
          <div className="rounded-xl border border-line bg-white">{table}</div>
        )}
      </div>
      {panel}
    </div>
  );
}

// Edit and delete buttons of one table row.
export function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex gap-1.5">
      <IconButton icon={Pencil} label="Edytuj" onClick={onEdit} />
      <IconButton icon={Trash2} label="Usuń" onClick={onDelete} />
    </div>
  );
}
