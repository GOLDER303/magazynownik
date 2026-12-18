import { citiesResource, countriesResource } from "../../api/resource";
import { Select } from "../../ui/Select";
import { TextField } from "../../ui/TextField";
import type { AddressFieldErrors, AddressFormValues } from "./addressForm";

type AddressFieldsProps = {
  addressValues: AddressFormValues;
  onChange: (addressValues: AddressFormValues) => void;
  fieldErrors: AddressFieldErrors;
};

// Country and city cascading selects plus postal code, street and numbers.
export function AddressFields({ addressValues, onChange, fieldErrors }: AddressFieldsProps) {
  const countriesQuery = countriesResource.useList();
  const citiesQuery = citiesResource.useList();
  const countryCities = (citiesQuery.data ?? []).filter((city) => String(city.country.id) === addressValues.countryId);

  // Updates one address field.
  function setAddressField(fieldName: keyof AddressFormValues, fieldValue: string) {
    onChange({ ...addressValues, [fieldName]: fieldValue });
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Kraj"
          isRequired
          value={addressValues.countryId}
          onChange={(event) => onChange({ ...addressValues, countryId: event.target.value, cityId: "" })}
          error={fieldErrors.countryId}
        >
          <option value="">Wybierz kraj</option>
          {(countriesQuery.data ?? []).map((country) => (
            <option key={country.id} value={country.id}>
              {country.name}
            </option>
          ))}
        </Select>
        <Select
          label="Miasto"
          isRequired
          value={addressValues.cityId}
          onChange={(event) => setAddressField("cityId", event.target.value)}
          disabled={!addressValues.countryId}
          error={fieldErrors.cityId}
        >
          <option value="">Wybierz miasto</option>
          {countryCities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Kod pocztowy"
          isRequired
          value={addressValues.postalCode}
          onChange={(event) => setAddressField("postalCode", event.target.value)}
          error={fieldErrors.postalCode}
          maxLength={10}
        />
        <TextField
          label="Ulica"
          value={addressValues.street}
          onChange={(event) => setAddressField("street", event.target.value)}
          maxLength={150}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Nr budynku"
          isRequired
          value={addressValues.buildingNumber}
          onChange={(event) => setAddressField("buildingNumber", event.target.value)}
          error={fieldErrors.buildingNumber}
          maxLength={20}
        />
        <TextField
          label="Nr lokalu"
          value={addressValues.apartmentNumber}
          onChange={(event) => setAddressField("apartmentNumber", event.target.value)}
          maxLength={20}
        />
      </div>
    </>
  );
}
