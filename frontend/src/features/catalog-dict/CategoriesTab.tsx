import { FolderTree } from "lucide-react";
import { useState, type FormEvent } from "react";
import { describeError } from "../../api/errors";
import { categoriesResource } from "../../api/resource";
import type { CategoryResponse } from "../../api/types";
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

const CATEGORY_ERROR_MESSAGES = {
  404: "Nie znaleziono kategorii",
  409: "Kategoria o tej nazwie już istnieje w tej kategorii nadrzędnej",
};

const CATEGORY_DELETE_ERROR_MESSAGES = {
  404: "Nie znaleziono kategorii",
  409: "Nie można usunąć kategorii, która ma podkategorie lub modele",
};

const getCategoryName = (category: CategoryResponse) => category.name;

export function CategoriesTab() {
  const categoriesQuery = categoriesResource.useList();
  const deleteMutation = categoriesResource.useDelete();
  const editingState = useEditingState<CategoryResponse>();
  const categoryRows = buildTreeRows(categoriesQuery.data ?? [], getCategoryName);

  const categoryColumns: DataTableColumn<TreeRow<CategoryResponse>>[] = [
    {
      key: "name",
      header: "Nazwa",
      render: ({ record, depth }) => <TreeNameCell depth={depth}>{record.name}</TreeNameCell>,
      className: "font-semibold",
    },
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
        addLabel="Dodaj kategorię"
        onAdd={editingState.openCreatePanel}
        isLoading={categoriesQuery.isPending}
        loadError={categoriesQuery.error}
        onRetry={() => categoriesQuery.refetch()}
        table={
          <DataTable
            ariaLabel="Kategorie"
            columns={categoryColumns}
            rows={categoryRows}
            getRowKey={({ record }) => record.id}
            emptyContent={<EmptyState title="Brak kategorii" description="Dodaj pierwszą kategorię." />}
          />
        }
        panel={
          editingState.panelState && (
            <CategoryPanel
              key={editingState.editedRecord?.id ?? "new"}
              editedCategory={editingState.editedRecord}
              allCategories={categoriesQuery.data ?? []}
              onClose={editingState.closePanel}
            />
          )
        }
      />
      {editingState.deleteTarget && (
        <DeleteRecordDialog
          title="Usunąć kategorię?"
          recordLabel={editingState.deleteTarget.name}
          recordId={editingState.deleteTarget.id}
          deleteMutation={deleteMutation}
          errorOverrides={CATEGORY_DELETE_ERROR_MESSAGES}
          successMessage={`Usunięto kategorię ${editingState.deleteTarget.name}`}
          onClose={() => editingState.setDeleteTarget(null)}
        />
      )}
    </>
  );
}

type CategoryPanelProps = {
  editedCategory: CategoryResponse | undefined;
  allCategories: CategoryResponse[];
  onClose: () => void;
};

// Side panel form creating or editing one category.
function CategoryPanel({ editedCategory, allCategories, onClose }: CategoryPanelProps) {
  const [nameValue, setNameValue] = useState(editedCategory?.name ?? "");
  const [parentIdValue, setParentIdValue] = useState(editedCategory?.parentId ? String(editedCategory.parentId) : "");
  const [isActiveValue, setIsActiveValue] = useState(editedCategory?.isActive ?? true);
  const [nameError, setNameError] = useState<string>();
  const createMutation = categoriesResource.useCreate();
  const updateMutation = categoriesResource.useUpdate();
  const saveMutation = editedCategory ? updateMutation : createMutation;
  const { showToast } = useToast();
  const parentOptionRows = getParentOptionRows(allCategories, getCategoryName, editedCategory?.id);
  // The backend cannot clear a parent, so a nested category cannot move to the root.
  const canChooseNoParent = !editedCategory || editedCategory.parentId === null;

  // Validates and saves the category, then closes the panel.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const categoryName = nameValue.trim();
    setNameError(categoryName ? undefined : "Podaj nazwę kategorii");
    if (!categoryName) return;

    const nextParentId = parentIdValue ? Number(parentIdValue) : null;
    try {
      if (editedCategory) {
        const changedFields: Partial<{ name: string; parentId: number; isActive: boolean }> = {};
        if (categoryName !== editedCategory.name) changedFields.name = categoryName;
        if (nextParentId !== null && nextParentId !== editedCategory.parentId) changedFields.parentId = nextParentId;
        if (isActiveValue !== editedCategory.isActive) changedFields.isActive = isActiveValue;
        await updateMutation.mutateAsync({ id: editedCategory.id, body: changedFields });
        showToast(`Zapisano kategorię ${categoryName}`);
      } else {
        await createMutation.mutateAsync({ name: categoryName, parentId: nextParentId, isActive: isActiveValue });
        showToast(`Dodano kategorię ${categoryName}`);
      }
      onClose();
    } catch {
      // The mutation error is shown inside the form.
    }
  }

  return (
    <SidePanel title={editedCategory ? "Edycja kategorii" : "Nowa kategoria"} icon={FolderTree} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          label="Nazwa"
          isRequired
          value={nameValue}
          onChange={(event) => setNameValue(event.target.value)}
          error={nameError}
          maxLength={100}
        />
        <Select label="Kategoria nadrzędna" value={parentIdValue} onChange={(event) => setParentIdValue(event.target.value)}>
          {canChooseNoParent && <option value="">Brak (kategoria główna)</option>}
          {parentOptionRows.map(({ record: category, depth }) => (
            <option key={category.id} value={category.id}>
              {getIndentedLabel(category.name, depth)}
            </option>
          ))}
        </Select>
        <Checkbox label="Aktywna" checked={isActiveValue} onChange={(event) => setIsActiveValue(event.target.checked)} />
        <FormActions
          onCancel={onClose}
          isPending={saveMutation.isPending}
          errorMessage={saveMutation.error ? describeError(saveMutation.error, CATEGORY_ERROR_MESSAGES) : undefined}
        />
      </form>
    </SidePanel>
  );
}
