import { Ruler } from "lucide-react";
import { useState, type FormEvent } from "react";
import { describeError } from "../../api/errors";
import { unitsResource } from "../../api/resource";
import type { UnitResponse } from "../../api/types";
import { Checkbox } from "../../ui/Checkbox";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { FormActions } from "../../ui/FormActions";
import { SidePanel } from "../../ui/SidePanel";
import { TextField } from "../../ui/TextField";
import { useToast } from "../../ui/toastContext";
import { DictionaryTabLayout, RowActions } from "../addresses/DictionaryTabLayout";
import { ActivePill } from "../shared/ActivePill";
import { DeleteRecordDialog } from "../shared/DeleteRecordDialog";
import { useEditingState } from "../shared/useEditingState";

const UNIT_ERROR_MESSAGES = {
  404: "Nie znaleziono jednostki",
  409: "Jednostka o tym symbolu już istnieje",
};

const UNIT_DELETE_ERROR_MESSAGES = {
  404: "Nie znaleziono jednostki",
  409: "Nie można usunąć jednostki używanej przez modele",
};

type UnitFieldErrors = {
  symbol?: string;
  name?: string;
};

export function UnitsTab() {
  const unitsQuery = unitsResource.useList();
  const deleteMutation = unitsResource.useDelete();
  const editingState = useEditingState<UnitResponse>();

  const unitColumns: DataTableColumn<UnitResponse>[] = [
    { key: "symbol", header: "Symbol", render: (unit) => unit.symbol, getSortValue: (unit) => unit.symbol, className: "w-28 font-semibold" },
    { key: "name", header: "Nazwa", render: (unit) => unit.name, getSortValue: (unit) => unit.name },
    { key: "allowsFraction", header: "Ułamki", render: (unit) => (unit.allowsFraction ? "Tak" : "Nie") },
    { key: "isActive", header: "Aktywna", render: (unit) => <ActivePill isActive={unit.isActive} activeLabel="Aktywna" inactiveLabel="Nieaktywna" /> },
    {
      key: "actions",
      header: "Akcje",
      className: "w-28",
      render: (unit) => <RowActions onEdit={() => editingState.openEditPanel(unit)} onDelete={() => editingState.setDeleteTarget(unit)} />,
    },
  ];

  return (
    <>
      <DictionaryTabLayout
        addLabel="Dodaj jednostkę"
        onAdd={editingState.openCreatePanel}
        isLoading={unitsQuery.isPending}
        loadError={unitsQuery.error}
        onRetry={() => unitsQuery.refetch()}
        table={
          <DataTable
            ariaLabel="Jednostki"
            columns={unitColumns}
            rows={unitsQuery.data ?? []}
            getRowKey={(unit) => unit.id}
            emptyContent={<EmptyState title="Brak jednostek" description="Dodaj pierwszą jednostkę." />}
          />
        }
        panel={
          editingState.panelState && (
            <UnitPanel key={editingState.editedRecord?.id ?? "new"} editedUnit={editingState.editedRecord} onClose={editingState.closePanel} />
          )
        }
      />
      {editingState.deleteTarget && (
        <DeleteRecordDialog
          title="Usunąć jednostkę?"
          recordLabel={editingState.deleteTarget.symbol}
          recordId={editingState.deleteTarget.id}
          deleteMutation={deleteMutation}
          errorOverrides={UNIT_DELETE_ERROR_MESSAGES}
          successMessage={`Usunięto jednostkę ${editingState.deleteTarget.symbol}`}
          onClose={() => editingState.setDeleteTarget(null)}
        />
      )}
    </>
  );
}

type UnitPanelProps = {
  editedUnit: UnitResponse | undefined;
  onClose: () => void;
};

// Side panel form creating or editing one unit.
function UnitPanel({ editedUnit, onClose }: UnitPanelProps) {
  const [symbolValue, setSymbolValue] = useState(editedUnit?.symbol ?? "");
  const [nameValue, setNameValue] = useState(editedUnit?.name ?? "");
  const [allowsFractionValue, setAllowsFractionValue] = useState(editedUnit?.allowsFraction ?? false);
  const [isActiveValue, setIsActiveValue] = useState(editedUnit?.isActive ?? true);
  const [fieldErrors, setFieldErrors] = useState<UnitFieldErrors>({});
  const createMutation = unitsResource.useCreate();
  const updateMutation = unitsResource.useUpdate();
  const saveMutation = editedUnit ? updateMutation : createMutation;
  const { showToast } = useToast();

  // Validates and saves the unit, then closes the panel.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const unitSymbol = symbolValue.trim();
    const unitName = nameValue.trim();
    const nextFieldErrors: UnitFieldErrors = {
      symbol: unitSymbol ? undefined : "Podaj symbol jednostki",
      name: unitName ? undefined : "Podaj nazwę jednostki",
    };
    setFieldErrors(nextFieldErrors);
    if (nextFieldErrors.symbol || nextFieldErrors.name) return;

    try {
      if (editedUnit) {
        const changedFields: Partial<{ symbol: string; name: string; allowsFraction: boolean; isActive: boolean }> = {};
        if (unitSymbol !== editedUnit.symbol) changedFields.symbol = unitSymbol;
        if (unitName !== editedUnit.name) changedFields.name = unitName;
        if (allowsFractionValue !== editedUnit.allowsFraction) changedFields.allowsFraction = allowsFractionValue;
        if (isActiveValue !== editedUnit.isActive) changedFields.isActive = isActiveValue;
        await updateMutation.mutateAsync({ id: editedUnit.id, body: changedFields });
        showToast(`Zapisano jednostkę ${unitName}`);
      } else {
        await createMutation.mutateAsync({ symbol: unitSymbol, name: unitName, allowsFraction: allowsFractionValue, isActive: isActiveValue });
        showToast(`Dodano jednostkę ${unitName}`);
      }
      onClose();
    } catch {
      // The mutation error is shown inside the form.
    }
  }

  return (
    <SidePanel title={editedUnit ? "Edycja jednostki" : "Nowa jednostka"} icon={Ruler} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField label="Symbol" isRequired value={symbolValue} onChange={(event) => setSymbolValue(event.target.value)} error={fieldErrors.symbol} maxLength={10} />
        <TextField label="Nazwa" isRequired value={nameValue} onChange={(event) => setNameValue(event.target.value)} error={fieldErrors.name} maxLength={50} />
        <Checkbox label="Dopuszcza ułamki" checked={allowsFractionValue} onChange={(event) => setAllowsFractionValue(event.target.checked)} />
        <Checkbox label="Aktywna" checked={isActiveValue} onChange={(event) => setIsActiveValue(event.target.checked)} />
        <FormActions
          onCancel={onClose}
          isPending={saveMutation.isPending}
          errorMessage={saveMutation.error ? describeError(saveMutation.error, UNIT_ERROR_MESSAGES) : undefined}
        />
      </form>
    </SidePanel>
  );
}
