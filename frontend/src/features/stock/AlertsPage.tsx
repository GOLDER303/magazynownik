import { describeError } from "../../api/errors";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { ErrorState } from "../../ui/ErrorState";
import { PageHeader } from "../../ui/PageHeader";
import { Spinner } from "../../ui/Spinner";
import { formatQuantity } from "../shared/numberFormat";
import { useLowStock, type LowStockRow } from "./api";

const lowStockColumns: DataTableColumn<LowStockRow>[] = [
  { key: "model", header: "Model", render: (lowStockRow) => lowStockRow.modelName, getSortValue: (lowStockRow) => lowStockRow.modelName, className: "font-semibold" },
  { key: "category", header: "Kategoria", render: (lowStockRow) => lowStockRow.categoryName, getSortValue: (lowStockRow) => lowStockRow.categoryName },
  { key: "unit", header: "Jednostka", render: (lowStockRow) => lowStockRow.unitSymbol },
  { key: "min", header: "Min. ilość", render: (lowStockRow) => formatQuantity(lowStockRow.minQuantity), getSortValue: (lowStockRow) => lowStockRow.minQuantity },
  { key: "available", header: "Dostępne", render: (lowStockRow) => formatQuantity(lowStockRow.qtyAvailable), getSortValue: (lowStockRow) => lowStockRow.qtyAvailable },
  {
    key: "missing",
    header: "Brakuje",
    render: (lowStockRow) => <span className="font-semibold text-danger">{formatQuantity(lowStockRow.qtyMissing)}</span>,
    getSortValue: (lowStockRow) => lowStockRow.qtyMissing,
  },
];

// Models whose available quantity fell below their minimum.
export function AlertsPage() {
  const lowStockQuery = useLowStock();
  return (
    <>
      <PageHeader title="Alerty stanów" description="Modele, których dostępna ilość spadła poniżej stanu minimalnego." />
      <div className="rounded-xl border border-line bg-white">
        {lowStockQuery.isPending ? (
          <div className="flex justify-center p-8">
            <Spinner />
          </div>
        ) : lowStockQuery.error ? (
          <ErrorState message={describeError(lowStockQuery.error)} onRetry={() => lowStockQuery.refetch()} />
        ) : (
          <DataTable
            ariaLabel="Alerty stanów"
            columns={lowStockColumns}
            rows={lowStockQuery.data}
            getRowKey={(lowStockRow) => lowStockRow.itemModelId}
            emptyContent={<EmptyState title="Wszystkie modele powyżej stanu minimalnego" />}
          />
        )}
      </div>
    </>
  );
}
