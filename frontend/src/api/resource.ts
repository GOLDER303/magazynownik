import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type {
  AddressRequest,
  AddressResponse,
  CategoryRequest,
  CategoryResponse,
  CityRequest,
  CityResponse,
  CountryRequest,
  CountryResponse,
  ItemModelRequest,
  ItemModelResponse,
  SectionTypeRequest,
  SectionTypeResponse,
  UnitRequest,
  SectionRequest,
  SectionResponse,
  UnitResponse,
} from "./types";

export type UpdateVariables<TUpdate> = {
  id: number;
  body: TUpdate;
};

// Plain CRUD calls for one REST collection.
export function createResourceApi<TResponse, TCreate, TUpdate = Partial<TCreate>>(path: string) {
  return {
    list: () => apiFetch<TResponse[]>(path),
    get: (id: number) => apiFetch<TResponse>(`${path}/${id}`),
    create: (body: TCreate) => apiFetch<TResponse>(path, { method: "POST", body }),
    update: (id: number, body: TUpdate) => apiFetch<TResponse>(`${path}/${id}`, { method: "PATCH", body }),
    remove: (id: number) => apiFetch<void>(`${path}/${id}`, { method: "DELETE" }),
  };
}

// CRUD calls plus query hooks that refresh the resource and the related resources after every change.
export function createResource<TResponse, TCreate, TUpdate = Partial<TCreate>>(
  name: string,
  path: string,
  relatedResourceNames: string[] = [],
) {
  const resourceApi = createResourceApi<TResponse, TCreate, TUpdate>(path);
  const queryKeys = {
    all: [name] as const,
    list: () => [name, "list", {}] as const,
    detail: (id: number) => [name, id] as const,
  };

  // Invalidates every query of this resource and of the related ones.
  function useInvalidateResource() {
    const queryClient = useQueryClient();
    return () =>
      Promise.all(
        [name, ...relatedResourceNames].map((resourceName) => queryClient.invalidateQueries({ queryKey: [resourceName] })),
      );
  }

  return {
    api: resourceApi,
    queryKeys,
    useList: () => useQuery({ queryKey: queryKeys.list(), queryFn: resourceApi.list }),
    useDetail: (id: number) => useQuery({ queryKey: queryKeys.detail(id), queryFn: () => resourceApi.get(id) }),
    useCreate: () => {
      const invalidateResource = useInvalidateResource();
      return useMutation({ mutationFn: resourceApi.create, onSuccess: invalidateResource });
    },
    useUpdate: () => {
      const invalidateResource = useInvalidateResource();
      return useMutation({
        mutationFn: ({ id, body }: UpdateVariables<TUpdate>) => resourceApi.update(id, body),
        onSuccess: invalidateResource,
      });
    },
    useDelete: () => {
      const invalidateResource = useInvalidateResource();
      return useMutation({ mutationFn: resourceApi.remove, onSuccess: invalidateResource });
    },
  };
}

export const countriesResource = createResource<CountryResponse, CountryRequest>("countries", "/countries");
export const citiesResource = createResource<CityResponse, CityRequest>("cities", "/cities");
export const addressesResource = createResource<AddressResponse, AddressRequest>("addresses", "/addresses");
// Resources whose changes show up in stock rows and low stock alerts.
const STOCK_RELATED_RESOURCES = ["stock", "lowStock"];

export const categoriesResource = createResource<CategoryResponse, CategoryRequest>(
  "categories",
  "/categories",
  STOCK_RELATED_RESOURCES,
);
export const unitsResource = createResource<UnitResponse, UnitRequest>("units", "/units", STOCK_RELATED_RESOURCES);
export const sectionTypesResource = createResource<SectionTypeResponse, SectionTypeRequest>(
  "sectionTypes",
  "/section-types",
);
export const itemModelsResource = createResource<ItemModelResponse, ItemModelRequest>(
  "itemModels",
  "/item-models",
  STOCK_RELATED_RESOURCES,
);
export const sectionsResource = createResource<SectionResponse, SectionRequest>(
  "sections",
  "/sections",
  STOCK_RELATED_RESOURCES,
);
