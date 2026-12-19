import { Building2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { describeError } from "../../api/errors";
import { citiesResource, countriesResource } from "../../api/resource";
import type { CityResponse } from "../../api/types";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { FormActions } from "../../ui/FormActions";
import { Select } from "../../ui/Select";
import { SidePanel } from "../../ui/SidePanel";
import { TextField } from "../../ui/TextField";
import { useToast } from "../../ui/toastContext";
import { DeleteRecordDialog } from "../shared/DeleteRecordDialog";
import { DictionaryTabLayout, RowActions } from "./DictionaryTabLayout";
import { useEditingState } from "../shared/useEditingState";

const CITY_ERROR_MESSAGES = {
  404: "Nie znaleziono miasta lub kraju",
  409: "Miasto o tej nazwie już istnieje w tym kraju",
};

const CITY_DELETE_ERROR_MESSAGES = {
  404: "Nie znaleziono miasta",
  409: "Nie można usunąć miasta używanego w adresach",
};

type CityFieldErrors = {
  countryId?: string;
  name?: string;
};

export function CitiesTab() {
  const citiesQuery = citiesResource.useList();
  const deleteMutation = citiesResource.useDelete();
  const editingState = useEditingState<CityResponse>();

  const cityColumns: DataTableColumn<CityResponse>[] = [
    { key: "name", header: "Miasto", render: (city) => city.name, getSortValue: (city) => city.name, className: "font-semibold" },
    { key: "country", header: "Kraj", render: (city) => city.country.name, getSortValue: (city) => city.country.name },
    {
      key: "actions",
      header: "Akcje",
      className: "w-28",
      render: (city) => (
        <RowActions onEdit={() => editingState.openEditPanel(city)} onDelete={() => editingState.setDeleteTarget(city)} />
      ),
    },
  ];

  return (
    <>
      <DictionaryTabLayout
        addLabel="Dodaj miasto"
        onAdd={editingState.openCreatePanel}
        isLoading={citiesQuery.isPending}
        loadError={citiesQuery.error}
        onRetry={() => citiesQuery.refetch()}
        table={
          <DataTable
            ariaLabel="Miasta"
            columns={cityColumns}
            rows={citiesQuery.data ?? []}
            getRowKey={(city) => city.id}
            emptyContent={<EmptyState title="Brak miast" description="Dodaj pierwsze miasto." />}
          />
        }
        panel={
          editingState.panelState && (
            <CityPanel key={editingState.editedRecord?.id ?? "new"} editedCity={editingState.editedRecord} onClose={editingState.closePanel} />
          )
        }
      />
      {editingState.deleteTarget && (
        <DeleteRecordDialog
          title="Usunąć miasto?"
          recordLabel={editingState.deleteTarget.name}
          recordId={editingState.deleteTarget.id}
          deleteMutation={deleteMutation}
          errorOverrides={CITY_DELETE_ERROR_MESSAGES}
          successMessage={`Usunięto miasto ${editingState.deleteTarget.name}`}
          onClose={() => editingState.setDeleteTarget(null)}
        />
      )}
    </>
  );
}

type CityPanelProps = {
  editedCity: CityResponse | undefined;
  onClose: () => void;
};

// Side panel form creating or editing one city.
function CityPanel({ editedCity, onClose }: CityPanelProps) {
  const countriesQuery = countriesResource.useList();
  const [countryIdValue, setCountryIdValue] = useState(editedCity ? String(editedCity.country.id) : "");
  const [nameValue, setNameValue] = useState(editedCity?.name ?? "");
  const [fieldErrors, setFieldErrors] = useState<CityFieldErrors>({});
  const createMutation = citiesResource.useCreate();
  const updateMutation = citiesResource.useUpdate();
  const saveMutation = editedCity ? updateMutation : createMutation;
  const { showToast } = useToast();

  // Validates and saves the city, then closes the panel.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cityName = nameValue.trim();
    const nextFieldErrors: CityFieldErrors = {
      countryId: countryIdValue ? undefined : "Wybierz kraj",
      name: cityName ? undefined : "Podaj nazwę miasta",
    };
    setFieldErrors(nextFieldErrors);
    if (nextFieldErrors.countryId || nextFieldErrors.name) return;

    const cityBody = { countryId: Number(countryIdValue), name: cityName };
    try {
      if (editedCity) {
        await updateMutation.mutateAsync({ id: editedCity.id, body: cityBody });
        showToast(`Zapisano miasto ${cityName}`);
      } else {
        await createMutation.mutateAsync(cityBody);
        showToast(`Dodano miasto ${cityName}`);
      }
      onClose();
    } catch {
      // The mutation error is shown inside the form.
    }
  }

  return (
    <SidePanel title={editedCity ? "Edycja miasta" : "Nowe miasto"} icon={Building2} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Select label="Kraj" value={countryIdValue} onChange={(event) => setCountryIdValue(event.target.value)} error={fieldErrors.countryId}>
          <option value="">Wybierz kraj</option>
          {(countriesQuery.data ?? []).map((country) => (
            <option key={country.id} value={country.id}>
              {country.name}
            </option>
          ))}
        </Select>
        <TextField
          label="Nazwa miasta"
          value={nameValue}
          onChange={(event) => setNameValue(event.target.value)}
          error={fieldErrors.name}
          maxLength={100}
        />
        <FormActions
          onCancel={onClose}
          isPending={saveMutation.isPending}
          errorMessage={saveMutation.error ? describeError(saveMutation.error, CITY_ERROR_MESSAGES) : undefined}
        />
      </form>
    </SidePanel>
  );
}
