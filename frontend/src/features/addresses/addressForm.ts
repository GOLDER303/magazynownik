import type { AddressRequest, AddressResponse } from "../../api/types";

export type AddressFormValues = {
  countryId: string;
  cityId: string;
  postalCode: string;
  street: string;
  buildingNumber: string;
  apartmentNumber: string;
};

export type AddressFieldErrors = Partial<Record<keyof AddressFormValues, string>>;

export const EMPTY_ADDRESS_VALUES: AddressFormValues = {
  countryId: "",
  cityId: "",
  postalCode: "",
  street: "",
  buildingNumber: "",
  apartmentNumber: "",
};

// Form values prefilled from a stored address.
export function getAddressFormValues(address: AddressResponse | null | undefined): AddressFormValues {
  if (!address) return EMPTY_ADDRESS_VALUES;
  return {
    countryId: String(address.city.country.id),
    cityId: String(address.city.id),
    postalCode: address.postalCode,
    street: address.street ?? "",
    buildingNumber: address.buildingNumber,
    apartmentNumber: address.apartmentNumber ?? "",
  };
}

// Required-field errors of the address part of a form.
export function validateAddressValues(addressValues: AddressFormValues): AddressFieldErrors {
  const addressErrors: AddressFieldErrors = {};
  if (!addressValues.countryId) addressErrors.countryId = "Wybierz kraj";
  if (!addressValues.cityId) addressErrors.cityId = "Wybierz miasto";
  if (!addressValues.postalCode.trim()) addressErrors.postalCode = "Podaj kod pocztowy";
  if (!addressValues.buildingNumber.trim()) addressErrors.buildingNumber = "Podaj numer budynku";
  return addressErrors;
}

// Address request body built from valid form values.
export function toAddressRequest(addressValues: AddressFormValues): AddressRequest {
  return {
    cityId: Number(addressValues.cityId),
    postalCode: addressValues.postalCode.trim(),
    street: addressValues.street.trim() || null,
    buildingNumber: addressValues.buildingNumber.trim(),
    apartmentNumber: addressValues.apartmentNumber.trim() || null,
  };
}

// Address fields that differ from the stored address; a cleared optional field is sent as an empty string.
export function toAddressUpdateRequest(addressValues: AddressFormValues, storedAddress: AddressResponse): Partial<AddressRequest> {
  const storedValues = getAddressFormValues(storedAddress);
  const changedFields: Partial<AddressRequest> = {};
  if (addressValues.cityId !== storedValues.cityId) changedFields.cityId = Number(addressValues.cityId);
  if (addressValues.postalCode.trim() !== storedValues.postalCode) changedFields.postalCode = addressValues.postalCode.trim();
  if (addressValues.street.trim() !== storedValues.street) changedFields.street = addressValues.street.trim();
  if (addressValues.buildingNumber.trim() !== storedValues.buildingNumber) {
    changedFields.buildingNumber = addressValues.buildingNumber.trim();
  }
  if (addressValues.apartmentNumber.trim() !== storedValues.apartmentNumber) {
    changedFields.apartmentNumber = addressValues.apartmentNumber.trim();
  }
  return changedFields;
}

// Street, building and apartment number in one line, e.g. for a table cell.
export function formatStreetLine(address: Pick<AddressResponse, "street" | "buildingNumber" | "apartmentNumber">): string {
  const buildingLine = address.apartmentNumber ? `${address.buildingNumber}/${address.apartmentNumber}` : address.buildingNumber;
  return address.street ? `${address.street} ${buildingLine}` : buildingLine;
}
