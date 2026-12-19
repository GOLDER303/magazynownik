import { createResource } from "../../api/resource";

export type ItemResponse = {
  id: number;
  itemModelId: number;
  sectionId: number;
  serialNumber: string | null;
  quantity: number;
  isActive: boolean;
  version: number;
  createdAt: string;
};

export type ItemCreateRequest = {
  itemModelId: number;
  sectionId: number;
  serialNumber?: string | null;
  quantity: number;
};

export type ItemUpdateRequest = {
  sectionId?: number;
  serialNumber?: string;
  quantity?: number;
  isActive?: boolean;
  version: number;
};

export const itemsResource = createResource<ItemResponse, ItemCreateRequest, ItemUpdateRequest>("items", "/items", [
  "stock",
  "lowStock",
]);
