import { Search } from "lucide-react";
import { useState } from "react";
import { describeError } from "../../api/errors";
import { categoriesResource } from "../../api/resource";
import { Checkbox } from "../../ui/Checkbox";
import { EmptyState } from "../../ui/EmptyState";
import { ErrorState } from "../../ui/ErrorState";
import { PageHeader } from "../../ui/PageHeader";
import { Select } from "../../ui/Select";
import { Spinner } from "../../ui/Spinner";
import { getLoanDisplayStatus } from "../loans/loanList";
import { getLocalIsoDate } from "../shared/dateFormat";
import { formatQuantity } from "../shared/numberFormat";
import { useStockRows } from "../stock/api";
import { StockStatusPill } from "../stock/StockStatusPill";
import { useMyLoans } from "./api";
import {
  filterModelAvailabilities,
  getModelAvailabilities,
  getOverdueBannerText,
  sortModelAvailabilities,
  type CatalogFilters,
  type CatalogSortKey,
  type CatalogTab,
} from "./workerCatalog";

const CATALOG_TABS: { key: CatalogTab; label: string }[] = [
  { key: "tools", label: "Narzędzia" },
  { key: "materials", label: "Materiały" },
];

// Read-only catalog of available equipment per model for workers, with an overdue loan banner.
export function WorkerCatalogPage() {
  const stockQuery = useStockRows();
  const categoriesQuery = categoriesResource.useList();
  const myLoansQuery = useMyLoans();
  const [catalogFilters, setCatalogFilters] = useState<CatalogFilters>({ searchText: "", categoryId: "", isOnlyAvailable: false, tab: "tools" });
  const [sortKey, setSortKey] = useState<CatalogSortKey>("name");
  const todayIsoDate = getLocalIsoDate(new Date());

  const shownModels = sortModelAvailabilities(
    filterModelAvailabilities(getModelAvailabilities(stockQuery.data ?? []), catalogFilters),
    sortKey,
  );
  const overdueLoans = (myLoansQuery.data ?? []).filter((loan) => getLoanDisplayStatus(loan, todayIsoDate) === "overdue");
  const overdueBannerText = getOverdueBannerText(overdueLoans);

  // Updates one filter.
  function setCatalogFilter<TKey extends keyof CatalogFilters>(filterKey: TKey, filterValue: CatalogFilters[TKey]) {
    setCatalogFilters((previousFilters) => ({ ...previousFilters, [filterKey]: filterValue }));
  }

  return (
    <>
      <PageHeader title="Dostępny sprzęt" description="Podgląd sprzętu i materiałów dostępnych w magazynie." />
      {overdueBannerText && (
        <div role="alert" aria-label="Przeterminowane wypożyczenia" className="mb-5 rounded-xl border border-[#f5c2c2] bg-[#fdeaea] px-5 py-3 text-sm font-semibold text-danger">
          {overdueBannerText}
        </div>
      )}
      <div role="tablist" aria-label="Rodzaj sprzętu" className="mb-5 flex gap-1 border-b border-line">
        {CATALOG_TABS.map((catalogTab) => {
          const isSelected = catalogFilters.tab === catalogTab.key;
          return (
            <button
              key={catalogTab.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setCatalogFilter("tab", catalogTab.key)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                isSelected ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {catalogTab.label}
            </button>
          );
        })}
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <label className="relative min-w-64 flex-1">
          <Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
          <input
            type="search"
            aria-label="Szukaj sprzętu"
            placeholder="Szukaj po nazwie…"
            value={catalogFilters.searchText}
            onChange={(event) => setCatalogFilter("searchText", event.target.value)}
            className="h-11 w-full rounded-lg border border-field-line bg-white pr-3 pl-9 text-sm text-ink outline-none focus:border-accent"
          />
        </label>
        <Select
          label="Filtr kategorii"
          isLabelHidden
          value={catalogFilters.categoryId}
          onChange={(event) => setCatalogFilter("categoryId", event.target.value)}
          className="w-52"
        >
          <option value="">Kategoria: wszystkie</option>
          {(categoriesQuery.data ?? []).map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <Select label="Sortowanie" isLabelHidden value={sortKey} onChange={(event) => setSortKey(event.target.value as CatalogSortKey)} className="w-52">
          <option value="name">Nazwa A–Z</option>
          <option value="availability">Dostępność</option>
        </Select>
        <Checkbox label="Tylko dostępne" checked={catalogFilters.isOnlyAvailable} onChange={(event) => setCatalogFilter("isOnlyAvailable", event.target.checked)} />
      </div>
      {stockQuery.isPending ? (
        <div className="flex justify-center p-8">
          <Spinner />
        </div>
      ) : stockQuery.error ? (
        <ErrorState message={describeError(stockQuery.error)} onRetry={() => stockQuery.refetch()} />
      ) : shownModels.length === 0 ? (
        <div className="rounded-xl border border-line bg-white p-8">
          <EmptyState title="Brak pozycji spełniających kryteria" />
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {shownModels.map((model) => (
            <article key={model.itemModelId} className="rounded-xl border border-line bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold text-ink">{model.modelName}</h2>
                <StockStatusPill stockStatus={model.status} />
              </div>
              <p className="mt-1 text-xs text-muted">{model.categoryName}</p>
              <p className="mt-4 text-sm text-ink-soft">
                Dostępne <strong>{formatQuantity(model.qtyAvailable)}</strong> {model.unitSymbol}
              </p>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
