import { Warehouse } from "lucide-react";
import { useState, type FormEvent } from "react";
import { describeError } from "../../api/errors";
import { sectionsResource, sectionTypesResource } from "../../api/resource";
import type { SectionResponse } from "../../api/types";
import { Checkbox } from "../../ui/Checkbox";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { FormActions } from "../../ui/FormActions";
import { Select } from "../../ui/Select";
import { SidePanel } from "../../ui/SidePanel";
import { TextField } from "../../ui/TextField";
import { useToast } from "../../ui/toastContext";
import { DictionaryTabLayout, RowActions } from "../addresses/DictionaryTabLayout";
import { ActivePill } from "../shared/ActivePill";
import { DeleteRecordDialog } from "../shared/DeleteRecordDialog";
import { buildTreeRows, getIndentedLabel, getParentOptionRows, type TreeRow } from "../shared/tree";
import { TreeNameCell } from "../shared/TreeNameCell";
import { useEditingState } from "../shared/useEditingState";

const SECTION_ERROR_MESSAGES = {
  404: "Nie znaleziono sekcji lub jej typu",
};

const SECTION_DELETE_ERROR_MESSAGES = {
  404: "Nie znaleziono sekcji",
  409: "Sekcja zawiera podsekcje lub przedmioty",
};

type SectionFieldErrors = {
  name?: string;
  sectionTypeId?: string;
};

const getSectionName = (section: SectionResponse) => section.name;

export function SectionsTab() {
  const sectionsQuery = sectionsResource.useList();
  const deleteMutation = sectionsResource.useDelete();
  const editingState = useEditingState<SectionResponse>();
  const sectionRows = buildTreeRows(sectionsQuery.data ?? [], getSectionName);

  const sectionColumns: DataTableColumn<TreeRow<SectionResponse>>[] = [
    {
      key: "name",
      header: "Nazwa",
      render: ({ record, depth }) => <TreeNameCell depth={depth}>{record.name}</TreeNameCell>,
      className: "font-semibold",
    },
    { key: "type", header: "Typ", render: ({ record }) => record.sectionTypeName },
    { key: "path", header: "Ścieżka", render: ({ record }) => record.path },
    { key: "isActive", header: "Aktywna", render: ({ record }) => <ActivePill isActive={record.isActive} activeLabel="Aktywna" inactiveLabel="Nieaktywna" /> },
    {
      key: "actions",
      header: "Akcje",
      className: "w-28",
      render: ({ record }) => <RowActions onEdit={() => editingState.openEditPanel(record)} onDelete={() => editingState.setDeleteTarget(record)} />,
    },
  ];

  return (
    <>
      <DictionaryTabLayout
        addLabel="Dodaj sekcję"
        onAdd={editingState.openCreatePanel}
        isLoading={sectionsQuery.isPending}
        loadError={sectionsQuery.error}
        onRetry={() => sectionsQuery.refetch()}
        table={
          <DataTable
            ariaLabel="Sekcje"
            columns={sectionColumns}
            rows={sectionRows}
            getRowKey={({ record }) => record.id}
            emptyContent={<EmptyState title="Brak sekcji" description="Dodaj pierwszą sekcję magazynu." />}
          />
        }
        panel={
          editingState.panelState && (
            <SectionPanel
              key={editingState.editedRecord?.id ?? "new"}
              editedSection={editingState.editedRecord}
              allSections={sectionsQuery.data ?? []}
              onClose={editingState.closePanel}
            />
          )
        }
      />
      {editingState.deleteTarget && (
        <DeleteRecordDialog
          title="Usunąć sekcję?"
          recordLabel={editingState.deleteTarget.path}
          recordId={editingState.deleteTarget.id}
          deleteMutation={deleteMutation}
          errorOverrides={SECTION_DELETE_ERROR_MESSAGES}
          successMessage={`Usunięto sekcję ${editingState.deleteTarget.name}`}
          onClose={() => editingState.setDeleteTarget(null)}
        />
      )}
    </>
  );
}

type SectionPanelProps = {
  editedSection: SectionResponse | undefined;
  allSections: SectionResponse[];
  onClose: () => void;
};

// Side panel form creating or editing one section; the server validates nesting rules.
function SectionPanel({ editedSection, allSections, onClose }: SectionPanelProps) {
  const sectionTypesQuery = sectionTypesResource.useList();
  const [nameValue, setNameValue] = useState(editedSection?.name ?? "");
  const [sectionTypeIdValue, setSectionTypeIdValue] = useState(editedSection ? String(editedSection.sectionTypeId) : "");
  const [parentIdValue, setParentIdValue] = useState(editedSection?.parentId ? String(editedSection.parentId) : "");
  const [isActiveValue, setIsActiveValue] = useState(editedSection?.isActive ?? true);
  const [fieldErrors, setFieldErrors] = useState<SectionFieldErrors>({});
  const createMutation = sectionsResource.useCreate();
  const updateMutation = sectionsResource.useUpdate();
  const saveMutation = editedSection ? updateMutation : createMutation;
  const { showToast } = useToast();
  const parentOptionRows = getParentOptionRows(allSections, getSectionName, editedSection?.id);
  // The backend cannot clear a parent, so a nested section cannot move to the root.
  const canChooseNoParent = !editedSection || editedSection.parentId === null;

  // Validates and saves the section, then closes the panel.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const sectionName = nameValue.trim();
    const nextFieldErrors: SectionFieldErrors = {
      name: sectionName ? undefined : "Podaj nazwę sekcji",
      sectionTypeId: sectionTypeIdValue ? undefined : "Wybierz typ sekcji",
    };
    setFieldErrors(nextFieldErrors);
    if (nextFieldErrors.name || nextFieldErrors.sectionTypeId) return;

    const nextSectionTypeId = Number(sectionTypeIdValue);
    const nextParentId = parentIdValue ? Number(parentIdValue) : null;
    try {
      if (editedSection) {
        const changedFields: Partial<{ name: string; sectionTypeId: number; parentId: number; isActive: boolean }> = {};
        if (sectionName !== editedSection.name) changedFields.name = sectionName;
        if (nextSectionTypeId !== editedSection.sectionTypeId) changedFields.sectionTypeId = nextSectionTypeId;
        if (nextParentId !== null && nextParentId !== editedSection.parentId) changedFields.parentId = nextParentId;
        if (isActiveValue !== editedSection.isActive) changedFields.isActive = isActiveValue;
        await updateMutation.mutateAsync({ id: editedSection.id, body: changedFields });
        showToast(`Zapisano sekcję ${sectionName}`);
      } else {
        await createMutation.mutateAsync({ name: sectionName, sectionTypeId: nextSectionTypeId, parentId: nextParentId, isActive: isActiveValue });
        showToast(`Dodano sekcję ${sectionName}`);
      }
      onClose();
    } catch {
      // The mutation error is shown inside the form.
    }
  }

  return (
    <SidePanel title={editedSection ? "Edycja sekcji" : "Nowa sekcja"} icon={Warehouse} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          label="Nazwa"
          isRequired
          value={nameValue}
          onChange={(event) => setNameValue(event.target.value)}
          error={fieldErrors.name}
          maxLength={100}
        />
        <Select
          label="Typ sekcji"
          isRequired
          value={sectionTypeIdValue}
          onChange={(event) => setSectionTypeIdValue(event.target.value)}
          error={fieldErrors.sectionTypeId}
        >
          <option value="">— wybierz typ —</option>
          {(sectionTypesQuery.data ?? []).map((sectionType) => (
            <option key={sectionType.id} value={sectionType.id}>
              {sectionType.name}
            </option>
          ))}
        </Select>
        <Select label="Sekcja nadrzędna" value={parentIdValue} onChange={(event) => setParentIdValue(event.target.value)}>
          {canChooseNoParent && <option value="">Brak (sekcja główna)</option>}
          {parentOptionRows.map(({ record: section, depth }) => (
            <option key={section.id} value={section.id}>
              {getIndentedLabel(section.name, depth)}
            </option>
          ))}
        </Select>
        <Checkbox label="Aktywna" checked={isActiveValue} onChange={(event) => setIsActiveValue(event.target.checked)} />
        <FormActions
          onCancel={onClose}
          isPending={saveMutation.isPending}
          errorMessage={saveMutation.error ? describeError(saveMutation.error, SECTION_ERROR_MESSAGES) : undefined}
        />
      </form>
    </SidePanel>
  );
}
