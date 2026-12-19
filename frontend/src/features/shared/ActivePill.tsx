import { StatusPill } from "../../ui/StatusPill";

// Green or grey pill showing whether a record is active; the label depends on grammatical gender.
export function ActivePill({ isActive, inactiveLabel = "Nieaktywny", activeLabel = "Aktywny" }: { isActive: boolean; activeLabel?: string; inactiveLabel?: string }) {
  return <StatusPill tone={isActive ? "success" : "neutral"}>{isActive ? activeLabel : inactiveLabel}</StatusPill>;
}
