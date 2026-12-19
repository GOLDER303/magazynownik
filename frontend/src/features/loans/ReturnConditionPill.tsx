import { StatusPill, type StatusTone } from "../../ui/StatusPill";
import type { ReturnCondition } from "./api";
import { RETURN_CONDITION_LABELS } from "./loanList";

const RETURN_CONDITION_TONES: Record<ReturnCondition, StatusTone> = {
  ok: "success",
  damaged: "warning",
  lost: "danger",
};

export function ReturnConditionPill({ condition }: { condition: ReturnCondition }) {
  return <StatusPill tone={RETURN_CONDITION_TONES[condition]}>{RETURN_CONDITION_LABELS[condition]}</StatusPill>;
}
