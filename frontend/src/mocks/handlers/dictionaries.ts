import { db, type MockAddress, type MockCity, type MockCountry } from "../db";
import { createErrorResponse } from "./http";
import { createBadRequest, createCrudHandlers, readOptionalString, readRequiredString, type RequestFields } from "./crud";

// Country as returned by the API.
export function toCountryResponse(country: MockCountry) {
  return { id: country.id, code: country.code, name: country.name };
}

// City as returned by the API, with its country nested.
export function toCityResponse(city: MockCity) {
  const country = db.countries.find((storedCountry) => storedCountry.id === city.countryId);
  return { id: city.id, country: country ? toCountryResponse(country) : null, name: city.name };
}

// Address as returned by the API, with its city nested.
export function toAddressResponse(address: MockAddress) {
  const city = db.cities.find((storedCity) => storedCity.id === address.cityId);
  return {
    id: address.id,
    city: city ? toCityResponse(city) : null,
    postalCode: address.postalCode,
    street: address.street,
    buildingNumber: address.buildingNumber,
    apartmentNumber: address.apartmentNumber,
  };
}

// Validates address fields, or returns an error response.
export function buildAddressFields(fields: RequestFields): Omit<MockAddress, "id"> | Response {
  if (fields.cityId === undefined || fields.cityId === null) return createBadRequest("cityId must not be null");
  const city = db.cities.find((storedCity) => storedCity.id === fields.cityId);
  if (!city) return createErrorResponse(404, "Not Found", "City not found");
  const postalCode = readRequiredString(fields, "postalCode", 10);
  if (postalCode instanceof Response) return postalCode;
  const street = readOptionalString(fields, "street", 150);
  if (street instanceof Response) return street;
  const buildingNumber = readRequiredString(fields, "buildingNumber", 20);
  if (buildingNumber instanceof Response) return buildingNumber;
  const apartmentNumber = readOptionalString(fields, "apartmentNumber", 20);
  if (apartmentNumber instanceof Response) return apartmentNumber;
  return { cityId: city.id, postalCode, street, buildingNumber, apartmentNumber };
}

const countryHandlers = createCrudHandlers<MockCountry>({
  path: "/countries",
  readRoles: ["admin"],
  writeRoles: ["admin"],
  getRecords: () => db.countries,
  toResponse: toCountryResponse,
  notFoundMessage: "Country not found",
  buildRecord: (fields, recordId) => {
    const code = readRequiredString(fields, "code", 2);
    if (code instanceof Response) return code;
    const name = readRequiredString(fields, "name", 80);
    if (name instanceof Response) return name;
    if (db.countries.some((country) => country.code === code && country.id !== recordId)) {
      return createErrorResponse(409, "Conflict", "Country code already exists");
    }
    return { code, name };
  },
  getDeleteConflict: (country) =>
    db.cities.some((city) => city.countryId === country.id) ? "Country is referenced by cities" : undefined,
});

const cityHandlers = createCrudHandlers<MockCity>({
  path: "/cities",
  readRoles: ["admin"],
  writeRoles: ["admin"],
  getRecords: () => db.cities,
  toResponse: toCityResponse,
  notFoundMessage: "City not found",
  buildRecord: (fields, recordId) => {
    if (fields.countryId === undefined || fields.countryId === null) return createBadRequest("countryId must not be null");
    const country = db.countries.find((storedCountry) => storedCountry.id === fields.countryId);
    if (!country) return createErrorResponse(404, "Not Found", "Country not found");
    const name = readRequiredString(fields, "name", 100);
    if (name instanceof Response) return name;
    if (db.cities.some((city) => city.countryId === country.id && city.name === name && city.id !== recordId)) {
      return createErrorResponse(409, "Conflict", "City name already exists in this country");
    }
    return { countryId: country.id, name };
  },
  getDeleteConflict: (city) =>
    db.addresses.some((address) => address.cityId === city.id) ? "City is referenced by addresses" : undefined,
});

const addressHandlers = createCrudHandlers<MockAddress>({
  path: "/addresses",
  readRoles: ["admin"],
  writeRoles: ["admin"],
  getRecords: () => db.addresses,
  toResponse: toAddressResponse,
  notFoundMessage: "Address not found",
  buildRecord: (fields) => buildAddressFields(fields),
  getDeleteConflict: (address) =>
    db.users.some((user) => user.addressId === address.id) ? "Address is referenced by users" : undefined,
});

export const dictionaryHandlers = [...countryHandlers, ...cityHandlers, ...addressHandlers];
