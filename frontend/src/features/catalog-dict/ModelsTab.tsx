import { Package } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { describeError } from "../../api/errors";
import { categoriesResource, itemModelsResource, unitsResource } from "../../api/resource";
import type { ItemModelResponse } from "../../api/types";
import { Checkbox } from "../../ui/Checkbox";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { FormActions } from "../../ui/FormActions";
import { Select } from "../../ui/Select";
import { SidePanel } from "../../ui/SidePanel";
import { StatusPill } from "../../ui/StatusPill";
import { TextField } from "../../ui/TextField";
import { useToast } from "../../ui/toastContext";
import { DictionaryTabLayout, RowActions } from "../addresses/DictionaryTabLayout";
import { ActivePill } from "../shared/ActivePill";
import { DeleteRecordDialog } from "../shared/DeleteRecordDialog";
import { formatQuantity } from "../shared/numberFormat";
import { buildTreeRows, getIndentedLabel } from "../shared/tree";
import { useEditingState } from "../shared/useEditingState";
import { ITEM_KIND_LABELS, ITEM_KIND_TONES, ITEM_KINDS } from "./itemKind";
import {
  getModelFormValues,
  toModelRequest,
  toModelUpdateRequest,
  validateModelValues,
  type ModelFieldErrors,
  type ModelFormValues,
} from "./modelForm";

const MODEL_ERROR_MESSAGES = {
  404: "Nie znaleziono modelu, kategorii lub jednostki",
};

const MODEL_DELETE_ERROR_MESSAGES = {
  404: "Nie znaleziono modelu",
  409: "Nie można usunąć modelu, który ma przedmioty w magazynie lub historię",
};

const NAME_CONFLICT_MESSAGE = "Model o tej nazwie już istnieje";
const SHORT_NAME_CONFLICT_MESSAGE = "Skrót jest już zajęty";

// Which unique field a 409 refers to, judged by the other models first and the server message second.
function getConflictFieldErrors(error: unknown, values: ModelFormValues, otherModels: ItemModelResponse[]): ModelFieldErrors | undefined {
  if (!(error instanceof ApiError) || error.status !== 409) return undefined;
  if (otherModels.some((model) => model.name === values.name.trim())) return { name: NAME_CONFLICT_MESSAGE };
  if (otherModels.some((model) => model.shortName === values.shortName.trim())) return { shortName: SHORT_NAME_CONFLICT_MESSAGE };
  if (/short name/i.test(error.message ?? "")) return { shortName: SHORT_NAME_CONFLICT_MESSAGE };
  if (/name/i.test(error.message ?? "")) return { name: NAME_CONFLICT_MESSAGE };
  return undefined;
}

export function ModelsTab() {
  const modelsQuery = itemModelsResource.useList();
  const categoriesQuery = categoriesResource.useList();
  const unitsQuery = unitsResource.useList();
  const deleteMutation = itemModelsResource.useDelete();
  const editingState = useEditingState<ItemModelResponse>();
  const categoryNames = new Map((categoriesQuery.data ?? []).map((category) => [category.id, category.name]));
  const unitSymbols = new Map((unitsQuery.data ?? []).map((unit) => [unit.id, unit.symbol]));

  const modelColumns: DataTableColumn<ItemModelResponse>[] = [
    { key: "name", header: "Nazwa", render: (model) => model.name, getSortValue: (model) => model.name, className: "font-semibold" },
    { key: "shortName", header: "Skrót", render: (model) => model.shortName, getSortValue: (model) => model.shortName },
    {
      key: "kind",
      header: "Rodzaj",
      render: (model) => <StatusPill tone={ITEM_KIND_TONES[model.kind]}>{ITEM_KIND_LABELS[model.kind]}</StatusPill>,
      getSortValue: (model) => ITEM_KIND_LABELS[model.kind],
    },
    {
      key: "category",
      header: "Kategoria",
      render: (model) => categoryNames.get(model.categoryId) ?? "—",
      getSortValue: (model) => categoryNames.get(model.categoryId) ?? "",
    },
    {
      key: "unit",
      header: "Jednostka",
      render: (model) => unitSymbols.get(model.unitId) ?? "—",
      getSortValue: (model) => unitSymbols.get(model.unitId) ?? "",
    },
    {
      key: "minQuantity",
      header: "Min. ilość",
      render: (model) => formatQuantity(model.minQuantity),
      getSortValue: (model) => model.minQuantity ?? 0,
    },
    { key: "isActive", header: "Aktywny", render: (model) => <ActivePill isActive={model.isActive} /> },
    {
      key: "actions",
      header: "Akcje",
      className: "w-28",
      render: (model) => <RowActions onEdit={() => editingState.openEditPanel(model)} onDelete={() => editingState.setDeleteTarget(model)} />,
    },
  ];

  return (
    <>
      <DictionaryTabLayout
        addLabel="Dodaj model"
        onAdd={editingState.openCreatePanel}
        isLoading={modelsQuery.isPending}
        loadError={modelsQuery.error}
        onRetry={() => modelsQuery.refetch()}
        table={
          <DataTable
            ariaLabel="Modele"
            columns={modelColumns}
            rows={modelsQuery.data ?? []}
            getRowKey={(model) => model.id}
            emptyContent={<EmptyState title="Brak modeli" description="Dodaj pierwszy model przedmiotu." />}
          />
        }
        panel={
          editingState.panelState && (
            <ModelPanel
              key={editingState.editedRecord?.id ?? "new"}
              editedModel={editingState.editedRecord}
              allModels={modelsQuery.data ?? []}
              onClose={editingState.closePanel}
            />
          )
        }
      />
      {editingState.deleteTarget && (
        <DeleteRecordDialog
          title="Usunąć model?"
          recordLabel={editingState.deleteTarget.name}
          recordId={editingState.deleteTarget.id}
          deleteMutation={deleteMutation}
          errorOverrides={MODEL_DELETE_ERROR_MESSAGES}
          successMessage={`Usunięto model ${editingState.deleteTarget.name}`}
          onClose={() => editingState.setDeleteTarget(null)}
        />
      )}
    </>
  );
}

type ModelPanelProps = {
  editedModel: ItemModelResponse | undefined;
  allModels: ItemModelResponse[];
  onClose: () => void;
};

// Side panel form creating or editing one item model.
function ModelPanel({ editedModel, allModels, onClose }: ModelPanelProps) {
  const categoriesQuery = categoriesResource.useList();
  const unitsQuery = unitsResource.useList();
  const [modelValues, setModelValues] = useState(getModelFormValues(editedModel));
  const [fieldErrors, setFieldErrors] = useState<ModelFieldErrors>({});
  const [isConflictShownInFields, setIsConflictShownInFields] = useState(false);
  const createMutation = itemModelsResource.useCreate();
  const updateMutation = itemModelsResource.useUpdate();
  const saveMutation = editedModel ? updateMutation : createMutation;
  const { showToast } = useToast();
  const categoryRows = buildTreeRows(categoriesQuery.data ?? [], (category) => category.name);

  // Sets one form field and clears its error.
  function setModelField<TKey extends keyof ModelFormValues>(fieldKey: TKey, fieldValue: ModelFormValues[TKey]) {
    setModelValues((previousValues) => ({ ...previousValues, [fieldKey]: fieldValue }));
    setFieldErrors((previousErrors) => ({ ...previousErrors, [fieldKey]: undefined }));
  }

  // Validates and saves the model, then closes the panel.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextFieldErrors = validateModelValues(modelValues, editedModel);
    setFieldErrors(nextFieldErrors);
    setIsConflictShownInFields(false);
    if (Object.keys(nextFieldErrors).length > 0) return;

    try {
      if (editedModel) {
        await updateMutation.mutateAsync({ id: editedModel.id, body: toModelUpdateRequest(modelValues, editedModel) });
        showToast(`Zapisano model ${modelValues.name.trim()}`);
      } else {
        await createMutation.mutateAsync(toModelRequest(modelValues));
        showToast(`Dodano model ${modelValues.name.trim()}`);
      }
      onClose();
    } catch (saveError) {
      const otherModels = allModels.filter((model) => model.id !== editedModel?.id);
      const conflictFieldErrors = getConflictFieldErrors(saveError, modelValues, otherModels);
      setFieldErrors(conflictFieldErrors ?? {});
      setIsConflictShownInFields(Boolean(conflictFieldErrors));
    }
  }

  return (
    <SidePanel title={editedModel ? "Edycja modelu" : "Nowy model"} icon={Package} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          label="Nazwa"
          isRequired
          value={modelValues.name}
          onChange={(event) => setModelField("name", event.target.value)}
          error={fieldErrors.name}
          maxLength={150}
        />
        <TextField
          label="Skrót"
          isRequired
          value={modelValues.shortName}
          onChange={(event) => setModelField("shortName", event.target.value)}
          error={fieldErrors.shortName}
          maxLength={50}
        />
        <Select
          label="Kategoria"
          isRequired
          value={modelValues.categoryId}
          onChange={(event) => setModelField("categoryId", event.target.value)}
          error={fieldErrors.categoryId}
        >
          <option value="">— wybierz kategorię —</option>
          {categoryRows.map(({ record: category, depth }) => (
            <option key={category.id} value={category.id}>
              {getIndentedLabel(category.name, depth)}
            </option>
          ))}
        </Select>
        <Select label="Rodzaj" isRequired value={modelValues.kind} onChange={(event) => setModelField("kind", event.target.value as ModelFormValues["kind"])}>
          {ITEM_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {ITEM_KIND_LABELS[kind]}
            </option>
          ))}
        </Select>
        <Select
          label="Jednostka"
          isRequired
          value={modelValues.unitId}
          onChange={(event) => setModelField("unitId", event.target.value)}
          error={fieldErrors.unitId}
        >
          <option value="">— wybierz jednostkę —</option>
          {(unitsQuery.data ?? []).map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.symbol}
            </option>
          ))}
        </Select>
        <TextField
          label="Min. ilość"
          inputMode="decimal"
          value={modelValues.minQuantity}
          onChange={(event) => setModelField("minQuantity", event.target.value)}
          error={fieldErrors.minQuantity}
          hint="Poniżej tej ilości system zgłosi alert stanu."
        />
        <TextField label="Opis" value={modelValues.description} onChange={(event) => setModelField("description", event.target.value)} />
        <Checkbox label="Aktywny" checked={modelValues.isActive} onChange={(event) => setModelField("isActive", event.target.checked)} />
        <FormActions
          onCancel={onClose}
          isPending={saveMutation.isPending}
          errorMessage={saveMutation.error && !isConflictShownInFields ? describeError(saveMutation.error, MODEL_ERROR_MESSAGES) : undefined}
        />
      </form>
    </SidePanel>
  );
}
