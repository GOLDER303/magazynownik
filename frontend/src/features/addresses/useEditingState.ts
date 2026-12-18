import { useState } from "react";

type PanelState<TRecord> = { mode: "create" } | { mode: "edit"; record: TRecord } | null;

// Tracks which record the side panel edits and which one awaits delete confirmation.
export function useEditingState<TRecord>() {
  const [panelState, setPanelState] = useState<PanelState<TRecord>>(null);
  const [deleteTarget, setDeleteTarget] = useState<TRecord | null>(null);
  return {
    panelState,
    editedRecord: panelState?.mode === "edit" ? panelState.record : undefined,
    openCreatePanel: () => setPanelState({ mode: "create" }),
    openEditPanel: (record: TRecord) => setPanelState({ mode: "edit", record }),
    closePanel: () => setPanelState(null),
    deleteTarget,
    setDeleteTarget,
  };
}
