import { Globe } from "lucide-react";
import { useState, type FormEvent } from "react";
import { describeError } from "../../api/errors";
import { countriesResource } from "../../api/resource";
import type { CountryResponse } from "../../api/types";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { FormActions } from "../../ui/FormActions";
import { SidePanel } from "../../ui/SidePanel";
import { TextField } from "../../ui/TextField";
import { useToast } from "../../ui/toastContext";
import { DeleteRecordDialog } from "../shared/DeleteRecordDialog";
import { DictionaryTabLayout, RowActions } from "./DictionaryTabLayout";
import { useEditingState } from "../shared/useEditingState";

const COUNTRY_ERROR_MESSAGES = {
  404: "Nie znaleziono kraju",
  409: "Kraj o tym kodzie już istnieje",
};

const COUNTRY_DELETE_ERROR_MESSAGES = {
  404: "Nie znaleziono kraju",
  409: "Nie można usunąć kraju, do którego należą miasta",
};

type CountryFieldErrors = {
  code?: string;
  name?: string;
};

export function CountriesTab() {
  const countriesQuery = countriesResource.useList();
  const deleteMutation = countriesResource.useDelete();
  const editingState = useEditingState<CountryResponse>();

  const countryColumns: DataTableColumn<CountryResponse>[] = [
    { key: "code", header: "Kod", render: (country) => country.code, getSortValue: (country) => country.code, className: "w-28 font-semibold" },
    { key: "name", header: "Nazwa", render: (country) => country.name, getSortValue: (country) => country.name },
    {
      key: "actions",
      header: "Akcje",
      className: "w-28",
      render: (country) => (
        <RowActions onEdit={() => editingState.openEditPanel(country)} onDelete={() => editingState.setDeleteTarget(country)} />
      ),
    },
  ];

  return (
    <>
      <DictionaryTabLayout
        addLabel="Dodaj kraj"
        onAdd={editingState.openCreatePanel}
        isLoading={countriesQuery.isPending}
        loadError={countriesQuery.error}
        onRetry={() => countriesQuery.refetch()}
        table={
          <DataTable
            ariaLabel="Kraje"
            columns={countryColumns}
            rows={countriesQuery.data ?? []}
            getRowKey={(country) => country.id}
            emptyContent={<EmptyState title="Brak krajów" description="Dodaj pierwszy kraj." />}
          />
        }
        panel={
          editingState.panelState && (
            <CountryPanel
              key={editingState.editedRecord?.id ?? "new"}
              editedCountry={editingState.editedRecord}
              onClose={editingState.closePanel}
            />
          )
        }
      />
      {editingState.deleteTarget && (
        <DeleteRecordDialog
          title="Usunąć kraj?"
          recordLabel={editingState.deleteTarget.name}
          recordId={editingState.deleteTarget.id}
          deleteMutation={deleteMutation}
          errorOverrides={COUNTRY_DELETE_ERROR_MESSAGES}
          successMessage={`Usunięto kraj ${editingState.deleteTarget.name}`}
          onClose={() => editingState.setDeleteTarget(null)}
        />
      )}
    </>
  );
}

type CountryPanelProps = {
  editedCountry: CountryResponse | undefined;
  onClose: () => void;
};

// Side panel form creating or editing one country.
function CountryPanel({ editedCountry, onClose }: CountryPanelProps) {
  const [codeValue, setCodeValue] = useState(editedCountry?.code ?? "");
  const [nameValue, setNameValue] = useState(editedCountry?.name ?? "");
  const [fieldErrors, setFieldErrors] = useState<CountryFieldErrors>({});
  const createMutation = countriesResource.useCreate();
  const updateMutation = countriesResource.useUpdate();
  const saveMutation = editedCountry ? updateMutation : createMutation;
  const { showToast } = useToast();

  // Validates and saves the country, then closes the panel.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const countryCode = codeValue.trim().toUpperCase();
    const countryName = nameValue.trim();
    const nextFieldErrors: CountryFieldErrors = {
      code: /^[A-Z]{2}$/.test(countryCode) ? undefined : "Kod kraju to 2 litery",
      name: countryName ? undefined : "Podaj nazwę kraju",
    };
    setFieldErrors(nextFieldErrors);
    if (nextFieldErrors.code || nextFieldErrors.name) return;

    const countryBody = { code: countryCode, name: countryName };
    try {
      if (editedCountry) {
        await updateMutation.mutateAsync({ id: editedCountry.id, body: countryBody });
        showToast(`Zapisano kraj ${countryName}`);
      } else {
        await createMutation.mutateAsync(countryBody);
        showToast(`Dodano kraj ${countryName}`);
      }
      onClose();
    } catch {
      // The mutation error is shown inside the form.
    }
  }

  return (
    <SidePanel title={editedCountry ? "Edycja kraju" : "Nowy kraj"} icon={Globe} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          label="Kod kraju"
          value={codeValue}
          onChange={(event) => setCodeValue(event.target.value)}
          error={fieldErrors.code}
          placeholder="PL"
        />
        <TextField label="Nazwa" value={nameValue} onChange={(event) => setNameValue(event.target.value)} error={fieldErrors.name} maxLength={80} />
        <FormActions
          onCancel={onClose}
          isPending={saveMutation.isPending}
          errorMessage={saveMutation.error ? describeError(saveMutation.error, COUNTRY_ERROR_MESSAGES) : undefined}
        />
      </form>
    </SidePanel>
  );
}
