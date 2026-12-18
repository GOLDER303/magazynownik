import { beforeEach, describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { setToken } from "../../api/token";
import { createFakeJwt } from "../jwt";

type CountryResponse = { id: number; code: string; name: string };
type CityResponse = { id: number; country: CountryResponse; name: string };
type AddressResponse = { id: number; city: CityResponse; postalCode: string; buildingNumber: string };

describe("mock dictionary handlers", () => {
  beforeEach(() => {
    setToken(createFakeJwt("admin", Math.floor(Date.now() / 1000) + 3600), false);
  });

  it("lists the seed countries", async () => {
    const countries = await apiFetch<CountryResponse[]>("/countries");

    expect(countries).toEqual([
      { id: 1, code: "PL", name: "Poland" },
      { id: 2, code: "DE", name: "Germany" },
    ]);
  });

  it("creates a country and rejects a duplicate code with 409", async () => {
    const createdCountry = await apiFetch<CountryResponse>("/countries", {
      method: "POST",
      body: { code: "CZ", name: "Czechy" },
    });

    expect(createdCountry).toEqual({ id: 3, code: "CZ", name: "Czechy" });
    await expect(
      apiFetch("/countries", { method: "POST", body: { code: "CZ", name: "Czechia" } }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("rejects a country code longer than 2 characters with 400", async () => {
    await expect(
      apiFetch("/countries", { method: "POST", body: { code: "CZE", name: "Czechy" } }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("refuses to delete a country that has cities", async () => {
    await expect(apiFetch("/countries/1", { method: "DELETE" })).rejects.toMatchObject({ status: 409 });
  });

  it("returns 404 for a missing country", async () => {
    await expect(apiFetch("/countries/99", { method: "PATCH", body: { name: "X" } })).rejects.toMatchObject({
      status: 404,
    });
  });

  it("creates a city nested with its country", async () => {
    const createdCity = await apiFetch<CityResponse>("/cities", {
      method: "POST",
      body: { countryId: 2, name: "Munich" },
    });

    expect(createdCity).toEqual({ id: 4, country: { id: 2, code: "DE", name: "Germany" }, name: "Munich" });
  });

  it("rejects a city with an unknown country with 404", async () => {
    await expect(
      apiFetch("/cities", { method: "POST", body: { countryId: 99, name: "Nowhere" } }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("patches an address and refuses to delete one used by a user", async () => {
    const updatedAddress = await apiFetch<AddressResponse>("/addresses/1", {
      method: "PATCH",
      body: { postalCode: "50-002" },
    });

    expect(updatedAddress).toMatchObject({ id: 1, postalCode: "50-002", city: { id: 1, name: "Wrocław" } });
    await expect(apiFetch("/addresses/1", { method: "DELETE" })).rejects.toMatchObject({ status: 409 });
  });

  it("deletes an unused city with 204", async () => {
    const createdCity = await apiFetch<CityResponse>("/cities", {
      method: "POST",
      body: { countryId: 1, name: "Gdańsk" },
    });

    await expect(apiFetch(`/cities/${createdCity.id}`, { method: "DELETE" })).resolves.toBeUndefined();
    await expect(apiFetch(`/cities/${createdCity.id}`)).rejects.toMatchObject({ status: 404 });
  });
});
