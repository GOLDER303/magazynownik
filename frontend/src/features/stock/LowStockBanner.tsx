import { TriangleAlert } from "lucide-react";
import { formatQuantity } from "../shared/numberFormat";
import type { LowStockRow } from "./api";

// Polish phrase for how many positions fell below the threshold.
function getFallenPositionsText(positionCount: number): string {
  const lastDigit = positionCount % 10;
  const lastTwoDigits = positionCount % 100;
  if (positionCount === 1) return "1 pozycja spadła";
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) return `${positionCount} pozycje spadły`;
  return `${positionCount} pozycji spadło`;
}

// Orange strip listing models below their minimum quantity; hidden when there are none.
export function LowStockBanner({ lowStockRows }: { lowStockRows: LowStockRow[] }) {
  if (lowStockRows.length === 0) return null;
  const modelSummaries = lowStockRows.map(
    (lowStockRow) => `${lowStockRow.modelName} (${formatQuantity(lowStockRow.qtyAvailable)} ${lowStockRow.unitSymbol})`,
  );
  return (
    <section
      aria-label="Alert stanów minimalnych"
      className="mt-5 flex items-center gap-3 rounded-xl border border-[#f6c9a3] bg-[#fff6ee] px-5 py-3.5 text-sm text-[#b5520a]"
    >
      <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
      <p>
        <strong>Alert stanów minimalnych:</strong> {getFallenPositionsText(lowStockRows.length)} poniżej progu —{" "}
        {modelSummaries.join(", ")}.
      </p>
    </section>
  );
}
