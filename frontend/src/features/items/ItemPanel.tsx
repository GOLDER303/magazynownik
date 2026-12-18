import { Archive, ArchiveRestore, PackagePlus, Pencil } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { describeError } from "../../api/errors";
import { itemModelsResource, sectionsResource, unitsResource } from "../../api/resource";
import { Button } from "../../ui/Button";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { FormActions } from "../../ui/FormActions";
import { Select } from "../../ui/Select";
import { SidePanel } from "../../ui/SidePanel";
import { Spinner } from "../../ui/Spinner";
import { TextField } from "../../ui/TextField";
import { useToast } from "../../ui/toastContext";
import { ITEM_KIND_LABELS } from "../catalog-dict/itemKind";
import { buildTreeRows, getIndentedLabel } from "../shared/tree";
import type { StockRow } from "../stock/api";
import { getItemCode } from "../stock/stockList";
import { itemsResource, type ItemResponse } from "./api";
import { getItemSaveConflict, getWithdrawConflictMessage, VERSION_CONFLICT_MESSAGE, VERSION_REFRESHED_MESSAGE } from "./itemConflicts";
import {
  EMPTY_ITEM_VALUES,
  getItemFormRules,
  getItemFormValues,
  toItemCreateRequest,
  toItemUpdateRequest,
  validateItemValues,
  type ItemFieldErrors,
  type ItemFormValues,
  type ItemModelRules,
} from "./itemForm";

const ITEM_SAVE_ERROR_MESSAGES = {
  404: "Nie znaleziono przedmiotu, modelu lub sekcji",
};

type ItemPanelProps = {
  editedStockRow: StockRow | undefined;
  stockRows: StockRow[];
  onClose: () => void;
};

// Side panel adding an item or editing one, loading the stored item for its version first.
export function ItemPanel({ editedStockRow, stockRows, onClose }: ItemPanelProps) {
  if (!editedStockRow) {
    return (
      <SidePanel title="Dodaj przedmiot" icon={PackagePlus} onClose={onClose}>
        <ItemForm storedItem={undefined} editedStockRow={undefined} isRefreshing={false} stockRows={stockRows} onClose={onClose} />
      </SidePanel>
    );
  }
  return (
    <SidePanel title="Edycja przedmiotu" icon={Pencil} onClose={onClose}>
      <StoredItemForm editedStockRow={editedStockRow} stockRows={stockRows} onClose={onClose} />
    </SidePanel>
  );
}

type StoredItemFormProps = {
  editedStockRow: StockRow;
  stockRows: StockRow[];
  onClose: () => void;
};

// Loads the edited item and shows its form.
function StoredItemForm({ editedStockRow, stockRows, onClose }: StoredItemFormProps) {
  const itemQuery = itemsResource.useDetail(editedStockRow.itemId);
  if (itemQuery.isPending) return <Spinner />;
  if (itemQuery.error) return <p role="alert" className="text-sm text-danger">{describeError(itemQuery.error)}</p>;
  return (
    <ItemForm
      storedItem={itemQuery.data}
      editedStockRow={editedStockRow}
      isRefreshing={itemQuery.isFetching}
      stockRows={stockRows}
      onClose={onClose}
    />
  );
}

type ItemFormProps = {
  storedItem: ItemResponse | undefined;
  editedStockRow: StockRow | undefined;
  isRefreshing: boolean;
  stockRows: StockRow[];
  onClose: () => void;
};

// Item form whose serial and quantity fields follow the chosen model's kind and unit.
function ItemForm({ storedItem, editedStockRow, isRefreshing, stockRows, onClose }: ItemFormProps) {
  const queryClient = useQueryClient();
  const modelsQuery = itemModelsResource.useList();
  const unitsQuery = unitsResource.useList();
  const sectionsQuery = sectionsResource.useList();
  const [itemValues, setItemValues] = useState<ItemFormValues>(() => (storedItem ? getItemFormValues(storedItem) : EMPTY_ITEM_VALUES));
  const [fieldErrors, setFieldErrors] = useState<ItemFieldErrors>({});
  const [conflictMessage, setConflictMessage] = useState<string>();
  const [isConflictShown, setIsConflictShown] = useState(false);
  const [isWithdrawDialogOpen, setIsWithdrawDialogOpen] = useState(false);
  const createMutation = itemsResource.useCreate();
  const updateMutation = itemsResource.useUpdate();
  const withdrawMutation = itemsResource.useUpdate();
  const restoreMutation = itemsResource.useUpdate();
  const saveMutation = storedItem ? updateMutation : createMutation;
  const { showToast } = useToast();

  const selectedModel = (modelsQuery.data ?? []).find((itemModel) => String(itemModel.id) === itemValues.itemModelId);
  const selectedUnit = (unitsQuery.data ?? []).find((unit) => unit.id === selectedModel?.unitId);
  const modelRules: ItemModelRules | undefined = selectedModel && {
    kind: selectedModel.kind,
    unitSymbol: selectedUnit?.symbol ?? "",
    allowsFraction: selectedUnit?.allowsFraction ?? false,
  };
  const formRules = modelRules ? getItemFormRules(modelRules.kind) : undefined;
  const activeModels = (modelsQuery.data ?? []).filter((itemModel) => itemModel.isActive || String(itemModel.id) === itemValues.itemModelId);
  const sectionRows = buildTreeRows(
    (sectionsQuery.data ?? []).filter((section) => section.isActive || String(section.id) === itemValues.sectionId),
    (section) => section.name,
  );

  // Sets one form field and clears its error.
  function setItemField(fieldKey: keyof ItemFormValues, fieldValue: string) {
    setItemValues((previousValues) => ({ ...previousValues, [fieldKey]: fieldValue }));
    setFieldErrors((previousErrors) => ({ ...previousErrors, [fieldKey]: undefined }));
  }

  // Refetches the stored item and the stock so the next save carries the fresh version.
  function refreshStoredItem() {
    if (storedItem) void queryClient.invalidateQueries({ queryKey: itemsResource.queryKeys.detail(storedItem.id) });
    void queryClient.invalidateQueries({ queryKey: ["stock"] });
  }

  // Validates and saves the item, then closes the panel.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextFieldErrors = validateItemValues(itemValues, modelRules, !storedItem, editedStockRow?.qtyOnLoan);
    setFieldErrors(nextFieldErrors);
    setConflictMessage(undefined);
    setIsConflictShown(false);
    if (Object.keys(nextFieldErrors).length > 0 || !modelRules) return;

    const createRequest = toItemCreateRequest(itemValues, modelRules);
    try {
      if (storedItem && editedStockRow) {
        await updateMutation.mutateAsync({ id: storedItem.id, body: toItemUpdateRequest(itemValues, storedItem, modelRules) });
        showToast(`Zapisano przedmiot ${getItemCode(editedStockRow)}`);
      } else {
        const createdItem = await createMutation.mutateAsync(createRequest);
        showToast(`Dodano przedmiot ${getItemCode({ itemId: createdItem.id, kind: modelRules.kind })}`);
      }
      onClose();
    } catch (saveError) {
      const savedItem = { ...createRequest, serialNumber: createRequest.serialNumber ?? null, itemId: storedItem?.id };
      const itemConflict = getItemSaveConflict(saveError, savedItem, stockRows);
      setFieldErrors(itemConflict?.fieldErrors ?? {});
      setConflictMessage(itemConflict?.formMessage);
      setIsConflictShown(Boolean(itemConflict));
      if (itemConflict?.formMessage === VERSION_CONFLICT_MESSAGE) refreshStoredItem();
    }
  }

  // Withdraws the item from the register and closes the panel.
  function confirmWithdraw() {
    if (!storedItem || !editedStockRow) return;
    withdrawMutation.mutate(
      { id: storedItem.id, body: { isActive: false, version: storedItem.version } },
      {
        onSuccess: () => {
          showToast(`Wycofano przedmiot ${getItemCode(editedStockRow)}`);
          setIsWithdrawDialogOpen(false);
          onClose();
        },
        onError: (withdrawError) => {
          if (getWithdrawConflictMessage(withdrawError, editedStockRow) === VERSION_CONFLICT_MESSAGE) refreshStoredItem();
        },
      },
    );
  }

  // Puts a withdrawn item back in the register and closes the panel.
  function restoreItem() {
    if (!storedItem || !editedStockRow) return;
    restoreMutation.mutate(
      { id: storedItem.id, body: { isActive: true, version: storedItem.version } },
      {
        onSuccess: () => {
          showToast(`Przywrócono przedmiot ${getItemCode(editedStockRow)}`);
          onClose();
        },
        onError: (restoreError) => {
          if (getItemSaveConflict(restoreError, { ...storedItem, itemId: storedItem.id }, stockRows)?.formMessage === VERSION_CONFLICT_MESSAGE) {
            refreshStoredItem();
          }
        },
      },
    );
  }

  // Closes the withdraw dialog and forgets its error.
  function cancelWithdraw() {
    withdrawMutation.reset();
    setIsWithdrawDialogOpen(false);
  }

  // Swaps the version conflict text for the refreshed one once the refetch is done.
  function getVersionMessage(message: string | undefined) {
    return message === VERSION_CONFLICT_MESSAGE && !isRefreshing ? VERSION_REFRESHED_MESSAGE : message;
  }

  const formErrorMessage =
    getVersionMessage(conflictMessage) ?? (saveMutation.error && !isConflictShown ? describeError(saveMutation.error, ITEM_SAVE_ERROR_MESSAGES) : undefined);
  const restoreErrorMessage =
    restoreMutation.error && storedItem
      ? (getVersionMessage(getItemSaveConflict(restoreMutation.error, { ...storedItem, itemId: storedItem.id }, stockRows)?.formMessage) ??
        describeError(restoreMutation.error, ITEM_SAVE_ERROR_MESSAGES))
      : undefined;
  const withdrawErrorMessage =
    withdrawMutation.error && editedStockRow
      ? (getVersionMessage(getWithdrawConflictMessage(withdrawMutation.error, editedStockRow)) ?? describeError(withdrawMutation.error))
      : undefined;

  return (
    <>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {editedStockRow ? (
          <div className="rounded-lg bg-page px-3 py-2 text-sm">
            <p className="font-semibold text-ink">{editedStockRow.modelName}</p>
            <p className="text-xs text-muted">
              {getItemCode(editedStockRow)} · {ITEM_KIND_LABELS[editedStockRow.kind]}
            </p>
          </div>
        ) : (
          <Select
            label="Model"
            isRequired
            value={itemValues.itemModelId}
            onChange={(event) => setItemField("itemModelId", event.target.value)}
            error={fieldErrors.itemModelId}
          >
            <option value="">— wybierz model —</option>
            {activeModels.map((itemModel) => (
              <option key={itemModel.id} value={itemModel.id}>
                {itemModel.name}
              </option>
            ))}
          </Select>
        )}
        <Select
          label="Sekcja"
          isRequired
          value={itemValues.sectionId}
          onChange={(event) => setItemField("sectionId", event.target.value)}
          error={fieldErrors.sectionId}
        >
          <option value="">— wybierz sekcję —</option>
          {sectionRows.map(({ record: section, depth }) => (
            <option key={section.id} value={section.id}>
              {getIndentedLabel(section.name, depth)}
            </option>
          ))}
        </Select>
        {formRules?.isSerialShown !== false && (
          <TextField
            label="Numer seryjny"
            isRequired={formRules?.isSerialRequired}
            value={itemValues.serialNumber}
            onChange={(event) => setItemField("serialNumber", event.target.value)}
            error={fieldErrors.serialNumber}
            hint={formRules && !formRules.isSerialRequired ? "Opcjonalny dla przedmiotów zwrotnych" : undefined}
            maxLength={100}
          />
        )}
        <TextField
          label="Ilość"
          isRequired
          inputMode={modelRules?.allowsFraction ? "decimal" : "numeric"}
          value={formRules?.isQuantityLocked ? "1" : itemValues.quantity}
          disabled={formRules?.isQuantityLocked}
          onChange={(event) => setItemField("quantity", event.target.value)}
          error={fieldErrors.quantity}
          hint={
            formRules?.isQuantityLocked
              ? "Przedmiot seryjny ma zawsze ilość 1"
              : modelRules
                ? `Jednostka: ${modelRules.unitSymbol}${modelRules.allowsFraction ? "" : " (tylko liczby całkowite)"}`
                : undefined
          }
        />
        <FormActions
          submitLabel={storedItem ? "Zapisz" : "Dodaj przedmiot"}
          onCancel={onClose}
          isPending={saveMutation.isPending || isRefreshing}
          errorMessage={formErrorMessage}
        />
        {restoreErrorMessage && (
          <p role="alert" className="rounded-lg bg-[#fdeaea] px-3 py-2 text-sm text-danger">
            {restoreErrorMessage}
          </p>
        )}
        {storedItem && !storedItem.isActive && (
          <Button variant="secondary" onClick={restoreItem} disabled={restoreMutation.isPending || isRefreshing}>
            <ArchiveRestore aria-hidden="true" className="size-4" />
            Przywróć do ewidencji
          </Button>
        )}
        {storedItem?.isActive && (
          <Button variant="secondary" className="text-danger" onClick={() => setIsWithdrawDialogOpen(true)} disabled={isRefreshing}>
            <Archive aria-hidden="true" className="size-4" />
            Wycofaj z ewidencji
          </Button>
        )}
      </form>
      {isWithdrawDialogOpen && editedStockRow && (
        <ConfirmDialog
          title="Wycofać przedmiot z ewidencji?"
          confirmLabel="Wycofaj"
          onConfirm={confirmWithdraw}
          onCancel={cancelWithdraw}
          isPending={withdrawMutation.isPending || isRefreshing}
          errorMessage={withdrawErrorMessage}
        >
          Przedmiot <strong>{getItemCode(editedStockRow)}</strong> ({editedStockRow.modelName}) zniknie z katalogu i nie będzie można go wydać.
        </ConfirmDialog>
      )}
    </>
  );
}
