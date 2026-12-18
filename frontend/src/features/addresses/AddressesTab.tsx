import { MapPin } from "lucide-react";
import { useState, type FormEvent } from "react";
import { describeError } from "../../api/errors";
import { addressesResource } from "../../api/resource";
import type { AddressResponse } from "../../api/types";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { FormActions } from "../../ui/FormActions";
import { SidePanel } from "../../ui/SidePanel";
import { useToast } from "../../ui/toastContext";
import { AddressFields } from "./AddressFields";
import {
  formatStreetLine,
  getAddressFormValues,
  toAddressRequest,
  toAddressUpdateRequest,
  validateAddressValues,
  type AddressFieldErrors,
} from "./addressForm";
import { DeleteRecordDialog } from "../shared/DeleteRecordDialog";
import { DictionaryTabLayout, RowActions } from "./DictionaryTabLayout";
import { useEditingState } from "../shared/useEditingState";

const ADDRESS_ERROR_MESSAGES = {
  404: "Nie znaleziono adresu lub miasta",
};

const ADDRESS_DELETE_ERROR_MESSAGES = {
  404: "Nie znaleziono adresu",
  409: "Nie można usunąć adresu przypisanego do użytkownika",
};

export function AddressesTab() {
  const addressesQuery = addressesResource.useList();
  const deleteMutation = addressesResource.useDelete();
  const editingState = useEditingState<AddressResponse>();

  const addressColumns: DataTableColumn<AddressResponse>[] = [
    {
      key: "street",
      header: "Ulica i numer",
      render: (address) => formatStreetLine(address),
      getSortValue: (address) => formatStreetLine(address),
      className: "font-semibold",
    },
    { key: "postalCode", header: "Kod pocztowy", render: (address) => address.postalCode, getSortValue: (address) => address.postalCode },
    { key: "city", header: "Miasto", render: (address) => address.city.name, getSortValue: (address) => address.city.name },
    { key: "country", header: "Kraj", render: (address) => address.city.country.name, getSortValue: (address) => address.city.country.name },
    {
      key: "actions",
      header: "Akcje",
      className: "w-28",
      render: (address) => (
        <RowActions onEdit={() => editingState.openEditPanel(address)} onDelete={() => editingState.setDeleteTarget(address)} />
      ),
    },
  ];

  return (
    <>
      <DictionaryTabLayout
        addLabel="Dodaj adres"
        onAdd={editingState.openCreatePanel}
        isLoading={addressesQuery.isPending}
        loadError={addressesQuery.error}
        onRetry={() => addressesQuery.refetch()}
        table={
          <DataTable
            ariaLabel="Adresy"
            columns={addressColumns}
            rows={addressesQuery.data ?? []}
            getRowKey={(address) => address.id}
            emptyContent={<EmptyState title="Brak adresów" description="Dodaj pierwszy adres." />}
          />
        }
        panel={
          editingState.panelState && (
            <AddressPanel
              key={editingState.editedRecord?.id ?? "new"}
              editedAddress={editingState.editedRecord}
              onClose={editingState.closePanel}
            />
          )
        }
      />
      {editingState.deleteTarget && (
        <DeleteRecordDialog
          title="Usunąć adres?"
          recordLabel={formatStreetLine(editingState.deleteTarget)}
          recordId={editingState.deleteTarget.id}
          deleteMutation={deleteMutation}
          errorOverrides={ADDRESS_DELETE_ERROR_MESSAGES}
          successMessage="Usunięto adres"
          onClose={() => editingState.setDeleteTarget(null)}
        />
      )}
    </>
  );
}

type AddressPanelProps = {
  editedAddress: AddressResponse | undefined;
  onClose: () => void;
};

// Side panel form creating or editing one address.
function AddressPanel({ editedAddress, onClose }: AddressPanelProps) {
  const [addressValues, setAddressValues] = useState(() => getAddressFormValues(editedAddress));
  const [fieldErrors, setFieldErrors] = useState<AddressFieldErrors>({});
  const createMutation = addressesResource.useCreate();
  const updateMutation = addressesResource.useUpdate();
  const saveMutation = editedAddress ? updateMutation : createMutation;
  const { showToast } = useToast();

  // Validates and saves the address, then closes the panel.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextFieldErrors = validateAddressValues(addressValues);
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) return;

    try {
      if (editedAddress) {
        await updateMutation.mutateAsync({ id: editedAddress.id, body: toAddressUpdateRequest(addressValues, editedAddress) });
        showToast("Zapisano adres");
      } else {
        await createMutation.mutateAsync(toAddressRequest(addressValues));
        showToast("Dodano adres");
      }
      onClose();
    } catch {
      // The mutation error is shown inside the form.
    }
  }

  return (
    <SidePanel title={editedAddress ? "Edycja adresu" : "Nowy adres"} icon={MapPin} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <AddressFields addressValues={addressValues} onChange={setAddressValues} fieldErrors={fieldErrors} />
        <FormActions
          onCancel={onClose}
          isPending={saveMutation.isPending}
          errorMessage={saveMutation.error ? describeError(saveMutation.error, ADDRESS_ERROR_MESSAGES) : undefined}
        />
      </form>
    </SidePanel>
  );
}
