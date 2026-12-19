import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { createFakeJwt } from "../mocks/jwt";
import { countriesResource, createResource } from "./resource";
import { setToken } from "./token";

// Renders the list hook and a mutation hook against one query client.
function renderCountryHooks() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(
    () => ({
      countriesQuery: countriesResource.useList(),
      createMutation: countriesResource.useCreate(),
      updateMutation: countriesResource.useUpdate(),
      deleteMutation: countriesResource.useDelete(),
    }),
    { wrapper },
  );
}

// Country codes currently shown by the list hook.
function getCountryCodes(hookResult: ReturnType<typeof renderCountryHooks>["result"]) {
  return hookResult.current.countriesQuery.data?.map((country) => country.code);
}

describe("createResource", () => {
  beforeEach(() => {
    setToken(createFakeJwt("admin", Math.floor(Date.now() / 1000) + 3600), false);
  });

  it("lists the resource", async () => {
    const { result } = renderCountryHooks();

    await waitFor(() => expect(getCountryCodes(result)).toEqual(["PL", "DE"]));
  });

  it("refreshes the list after create", async () => {
    const { result } = renderCountryHooks();
    await waitFor(() => expect(result.current.countriesQuery.isSuccess).toBe(true));

    await act(() => result.current.createMutation.mutateAsync({ code: "CZ", name: "Czechy" }));

    await waitFor(() => expect(getCountryCodes(result)).toEqual(["PL", "DE", "CZ"]));
  });

  it("refreshes the list after update", async () => {
    const { result } = renderCountryHooks();
    await waitFor(() => expect(result.current.countriesQuery.isSuccess).toBe(true));

    await act(() => result.current.updateMutation.mutateAsync({ id: 2, body: { code: "AT" } }));

    await waitFor(() => expect(getCountryCodes(result)).toEqual(["PL", "AT"]));
  });

  it("refreshes the list after delete", async () => {
    const { result } = renderCountryHooks();
    await act(() => result.current.createMutation.mutateAsync({ code: "CZ", name: "Czechy" }));
    await waitFor(() => expect(getCountryCodes(result)).toEqual(["PL", "DE", "CZ"]));

    await act(() => result.current.deleteMutation.mutateAsync(3));

    await waitFor(() => expect(getCountryCodes(result)).toEqual(["PL", "DE"]));
  });

  it("also invalidates related resources after a change", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    queryClient.setQueryData(["stock", "list", {}], []);
    const countriesWithStock = createResource<{ id: number }, { code: string; name: string }>("countries", "/countries", ["stock"]);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => countriesWithStock.useCreate(), { wrapper });

    await act(() => result.current.mutateAsync({ code: "CZ", name: "Czechy" }));

    expect(queryClient.getQueryState(["stock", "list", {}])?.isInvalidated).toBe(true);
  });
});
