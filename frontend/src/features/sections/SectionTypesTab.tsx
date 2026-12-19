import { Layers } from "lucide-react";
import { useState, type FormEvent } from "react";
import { describeError } from "../../api/errors";
import { sectionTypesResource } from "../../api/resource";
import type { SectionTypeResponse } from "../../api/types";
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

const SECTION_TYPE_ERROR_MESSAGES = {
  404: "Nie znaleziono typu sekcji",
  409: "Typ sekcji o tym kodzie już istnieje",
};

const SECTION_TYPE_DELETE_ERROR_MESSAGES = {
  404: "Nie znaleziono typu sekcji",
  409: "Nie można usunąć typu używanego przez sekcje",
};

type SectionTypeFieldErrors = {
  code?: string;
  name?: string;
};

export function SectionTypesTab() {
  const sectionTypesQuery = sectionTypesResource.useList();
  const deleteMutation = sectionTypesResource.useDelete();
  const editingState = useEditingState<SectionTypeResponse>();

  const sectionTypeColumns: DataTableColumn<SectionTypeResponse>[] = [
    { key: "code", header: "Kod", render: (sectionType) => sectionType.code, getSortValue: (sectionType) => sectionType.code, className: "font-semibold" },
    { key: "name", header: "Nazwa", render: (sectionType) => sectionType.name, getSortValue: (sectionType) => sectionType.name },
    { key: "canBeRoot", header: "Sekcja główna", render: (sectionType) => (sectionType.canBeRoot ? "Tak" : "Nie") },
    { key: "isActive", header: "Aktywny", render: (sectionType) => <ActivePill isActive={sectionType.isActive} /> },
    {
      key: "actions",
      header: "Akcje",
      className: "w-28",
      render: (sectionType) => (
        <RowActions onEdit={() => editingState.openEditPanel(sectionType)} onDelete={() => editingState.setDeleteTarget(sectionType)} />
      ),
    },
  ];

  return (
    <>
      <DictionaryTabLayout
        addLabel="Dodaj typ sekcji"
        onAdd={editingState.openCreatePanel}
        isLoading={sectionTypesQuery.isPending}
        loadError={sectionTypesQuery.error}
        onRetry={() => sectionTypesQuery.refetch()}
        table={
          <DataTable
            ariaLabel="Typy sekcji"
            columns={sectionTypeColumns}
            rows={sectionTypesQuery.data ?? []}
            getRowKey={(sectionType) => sectionType.id}
            emptyContent={<EmptyState title="Brak typów sekcji" description="Dodaj pierwszy typ sekcji." />}
          />
        }
        panel={
          editingState.panelState && (
            <SectionTypePanel
              key={editingState.editedRecord?.id ?? "new"}
              editedSectionType={editingState.editedRecord}
              onClose={editingState.closePanel}
            />
          )
        }
      />
      {editingState.deleteTarget && (
        <DeleteRecordDialog
          title="Usunąć typ sekcji?"
          recordLabel={editingState.deleteTarget.name}
          recordId={editingState.deleteTarget.id}
          deleteMutation={deleteMutation}
          errorOverrides={SECTION_TYPE_DELETE_ERROR_MESSAGES}
          successMessage={`Usunięto typ sekcji ${editingState.deleteTarget.name}`}
          onClose={() => editingState.setDeleteTarget(null)}
        />
      )}
    </>
  );
}

type SectionTypePanelProps = {
  editedSectionType: SectionTypeResponse | undefined;
  onClose: () => void;
};

// Side panel form creating or editing one section type.
function SectionTypePanel({ editedSectionType, onClose }: SectionTypePanelProps) {
  const [codeValue, setCodeValue] = useState(editedSectionType?.code ?? "");
  const [nameValue, setNameValue] = useState(editedSectionType?.name ?? "");
  const [canBeRootValue, setCanBeRootValue] = useState(editedSectionType?.canBeRoot ?? false);
  const [isActiveValue, setIsActiveValue] = useState(editedSectionType?.isActive ?? true);
  const [fieldErrors, setFieldErrors] = useState<SectionTypeFieldErrors>({});
  const createMutation = sectionTypesResource.useCreate();
  const updateMutation = sectionTypesResource.useUpdate();
  const saveMutation = editedSectionType ? updateMutation : createMutation;
  const { showToast } = useToast();

  // Validates and saves the section type, then closes the panel.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const sectionTypeCode = codeValue.trim();
    const sectionTypeName = nameValue.trim();
    const nextFieldErrors: SectionTypeFieldErrors = {
      code: sectionTypeCode ? undefined : "Podaj kod typu sekcji",
      name: sectionTypeName ? undefined : "Podaj nazwę typu sekcji",
    };
    setFieldErrors(nextFieldErrors);
    if (nextFieldErrors.code || nextFieldErrors.name) return;

    try {
      if (editedSectionType) {
        const changedFields: Partial<{ code: string; name: string; canBeRoot: boolean; isActive: boolean }> = {};
        if (sectionTypeCode !== editedSectionType.code) changedFields.code = sectionTypeCode;
        if (sectionTypeName !== editedSectionType.name) changedFields.name = sectionTypeName;
        if (canBeRootValue !== editedSectionType.canBeRoot) changedFields.canBeRoot = canBeRootValue;
        if (isActiveValue !== editedSectionType.isActive) changedFields.isActive = isActiveValue;
        await updateMutation.mutateAsync({ id: editedSectionType.id, body: changedFields });
        showToast(`Zapisano typ sekcji ${sectionTypeName}`);
      } else {
        await createMutation.mutateAsync({ code: sectionTypeCode, name: sectionTypeName, canBeRoot: canBeRootValue, isActive: isActiveValue });
        showToast(`Dodano typ sekcji ${sectionTypeName}`);
      }
      onClose();
    } catch {
      // The mutation error is shown inside the form.
    }
  }

  return (
    <SidePanel title={editedSectionType ? "Edycja typu sekcji" : "Nowy typ sekcji"} icon={Layers} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField label="Kod" isRequired value={codeValue} onChange={(event) => setCodeValue(event.target.value)} error={fieldErrors.code} maxLength={30} />
        <TextField label="Nazwa" isRequired value={nameValue} onChange={(event) => setNameValue(event.target.value)} error={fieldErrors.name} maxLength={80} />
        <Checkbox label="Może być sekcją główną" checked={canBeRootValue} onChange={(event) => setCanBeRootValue(event.target.checked)} />
        <Checkbox label="Aktywny" checked={isActiveValue} onChange={(event) => setIsActiveValue(event.target.checked)} />
        <FormActions
          onCancel={onClose}
          isPending={saveMutation.isPending}
          errorMessage={saveMutation.error ? describeError(saveMutation.error, SECTION_TYPE_ERROR_MESSAGES) : undefined}
        />
      </form>
    </SidePanel>
  );
}
