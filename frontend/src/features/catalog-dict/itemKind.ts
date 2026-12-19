import type { ItemKind } from "../../api/types";
import type { StatusTone } from "../../ui/StatusPill";

export const ITEM_KIND_LABELS: Record<ItemKind, string> = {
  serializable: "Narzędzie",
  returnable: "Zwrotny",
  consumable: "Zużywalny",
};

export const ITEM_KIND_TONES: Record<ItemKind, StatusTone> = {
  serializable: "info",
  returnable: "warning",
  consumable: "neutral",
};

export const ITEM_KINDS: ItemKind[] = ["serializable", "returnable", "consumable"];
