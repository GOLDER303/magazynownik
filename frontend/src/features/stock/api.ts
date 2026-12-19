import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import type { ItemKind } from "../../api/types";

export type StockRow = {
  itemId: number;
  itemModelId: number;
  modelName: string;
  modelShortName: string;
  kind: ItemKind;
  categoryId: number;
  categoryName: string;
  unitSymbol: string;
  unitAllowsFraction: boolean;
  minQuantity: number | null;
  serialNumber: string | null;
  sectionId: number;
  sectionName: string;
  sectionPath: string;
  qtyTotal: number;
  qtyOnLoan: number;
  qtyAvailable: number;
  isActive: boolean;
};

export type LowStockRow = {
  itemModelId: number;
  modelName: string;
  modelShortName: string;
  categoryName: string;
  unitSymbol: string;
  minQuantity: number;
  qtyTotal: number;
  qtyAvailable: number;
  qtyMissing: number;
};

// Stock rows of every item, withdrawn ones included.
export function useStockRows() {
  return useQuery({
    queryKey: ["stock", "list", { includeInactive: true }],
    queryFn: () => apiFetch<StockRow[]>("/stock?includeInactive=true"),
  });
}

// Active models whose available quantity is below their minimum.
export function useLowStock() {
  return useQuery({ queryKey: ["lowStock", "list", {}], queryFn: () => apiFetch<LowStockRow[]>("/stock/low") });
}
