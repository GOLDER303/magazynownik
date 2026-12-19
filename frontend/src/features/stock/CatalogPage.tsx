import { Pencil, Plus, Search, Tag } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { describeError } from "../../api/errors";
import { categoriesResource, sectionsResource } from "../../api/resource";
import { Button } from "../../ui/Button";
import { Checkbox } from "../../ui/Checkbox";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { ErrorState } from "../../ui/ErrorState";
import { IconButton } from "../../ui/IconButton";
import { PageHeader } from "../../ui/PageHeader";
import { Select } from "../../ui/Select";
import { Spinner } from "../../ui/Spinner";
import { StatCard } from "../../ui/StatCard";
import { StatusPill } from "../../ui/StatusPill";
import { ITEM_KIND_LABELS, ITEM_KIND_TONES, ITEM_KINDS } from "../catalog-dict/itemKind";
import { ItemPanel } from "../items/ItemPanel";
import { formatQuantity } from "../shared/numberFormat";
import { buildTreeRows, getIndentedLabel } from "../shared/tree";
import { useLowStock, useStockRows, type StockRow } from "./api";
import { LowStockBanner } from "./LowStockBanner";
import { StockStatusPill } from "./StockStatusPill";
import {
  EMPTY_STOCK_FILTERS,
  filterStockRows,
  formatSectionPath,
  getItemCode,
  getStockSortValue,
  getStockStats,
  getStockStatus,
  type StockFilters,
} from "./stockList";

// Warehouse catalog with stats, search, filters, sortable stock table, low stock banner and the item panel.
export function CatalogPage() {
  const stockQuery = useStockRows();
  const lowStockQuery = useLowStock();
  const categoriesQuery = categoriesResource.useList();
  const sectionsQuery = sectionsResource.useList();
  const [stockFilters, setStockFilters] = useState<StockFilters>(EMPTY_STOCK_FILTERS);
  const [editedItemId, setEditedItemId] = useState<number | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const isCreatePanelOpen = searchParams.get("new") === "1";

  const allStockRows = stockQuery.data ?? [];
  const lowStockRows = lowStockQuery.data ?? [];
  const lowStockModelIds = new Set(lowStockRows.map((lowStockRow) => lowStockRow.itemModelId));
  const stockStats = getStockStats(allStockRows, lowStockRows.length);
  const shownStockRows = filterStockRows(allStockRows, stockFilters, {
    categories: categoriesQuery.data ?? [],
    sections: sectionsQuery.data ?? [],
  });
  const categoryRows = buildTreeRows(categoriesQuery.data ?? [], (category) => category.name);
  const sectionRows = buildTreeRows(sectionsQuery.data ?? [], (section) => section.name);
  const editedStockRow = allStockRows.find((stockRow) => stockRow.itemId === editedItemId);

  // Updates one filter.
  function setStockFilter<TKey extends keyof StockFilters>(filterKey: TKey, filterValue: StockFilters[TKey]) {
    setStockFilters((previousFilters) => ({ ...previousFilters, [filterKey]: filterValue }));
  }

  // Opens the add panel through the query so the nav entry is marked.
  function openCreatePanel() {
    setEditedItemId(null);
    setSearchParams({ new: "1" });
  }

  // Opens the edit panel of one row.
  function openEditPanel(stockRow: StockRow) {
    if (isCreatePanelOpen) setSearchParams({});
    setEditedItemId(stockRow.itemId);
  }

  // Closes whichever panel is open.
  function closePanel() {
    setEditedItemId(null);
    if (isCreatePanelOpen) setSearchParams({});
  }

  const stockColumns: DataTableColumn<StockRow>[] = [
    {
      key: "code",
      header: "ID",
      render: (stockRow) => <span className="font-mono text-[13px] text-ink-soft">{getItemCode(stockRow)}</span>,
      getSortValue: (stockRow) => getStockSortValue(stockRow, "code", lowStockModelIds),
    },
    {
      key: "name",
      header: "Nazwa przedmiotu",
      render: (stockRow) => (
        <>
          <span className="block font-semibold">{stockRow.modelName}</span>
          <span className="block text-xs text-muted">{stockRow.categoryName}</span>
        </>
      ),
      getSortValue: (stockRow) => getStockSortValue(stockRow, "name", lowStockModelIds),
    },
    {
      key: "kind",
      header: "Rodzaj",
      render: (stockRow) => <StatusPill tone={ITEM_KIND_TONES[stockRow.kind]}>{ITEM_KIND_LABELS[stockRow.kind]}</StatusPill>,
      getSortValue: (stockRow) => ITEM_KIND_LABELS[stockRow.kind],
    },
    {
      key: "serial",
      header: "Nr seryjny",
      render: (stockRow) => <span className="font-mono text-[13px]">{stockRow.serialNumber ?? "—"}</span>,
      getSortValue: (stockRow) => getStockSortValue(stockRow, "serial", lowStockModelIds),
    },
    {
      key: "location",
      header: "Lokalizacja",
      render: (stockRow) => formatSectionPath(stockRow.sectionPath),
      getSortValue: (stockRow) => getStockSortValue(stockRow, "location", lowStockModelIds),
    },
    {
      key: "available",
      header: "Dostępne / stan",
      render: (stockRow) => (
        <span className="whitespace-nowrap">
          <strong>{formatQuantity(stockRow.qtyAvailable)}</strong> / {formatQuantity(stockRow.qtyTotal)} {stockRow.unitSymbol}
        </span>
      ),
      getSortValue: (stockRow) => getStockSortValue(stockRow, "available", lowStockModelIds),
    },
    {
      key: "status",
      header: "Status",
      render: (stockRow) => <StockStatusPill stockStatus={getStockStatus(stockRow, lowStockModelIds)} />,
      getSortValue: (stockRow) => getStockSortValue(stockRow, "status", lowStockModelIds),
    },
    {
      key: "actions",
      header: "Akcje",
      className: "w-20",
      render: (stockRow) => <IconButton icon={Pencil} label="Edytuj" onClick={() => openEditPanel(stockRow)} />,
    },
  ];

  const isPanelOpen = isCreatePanelOpen || editedStockRow !== undefined;

  return (
    <>
      <PageHeader
        title="Katalog przedmiotów"
        actions={
          <>
            <Link
              to="/warehouse/models"
              className="inline-flex items-center gap-2 rounded-lg border border-field-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-page"
            >
              <Tag aria-hidden="true" className="size-4" />
              Modele i kategorie
            </Link>
            <Button onClick={openCreatePanel}>
              <Plus aria-hidden="true" className="size-4" />
              Dodaj przedmiot
            </Button>
          </>
        }
      />
      <div className="mb-5 grid grid-cols-4 gap-4">
        <StatCard label="Pozycje w ewidencji" value={stockStats.itemCount} />
        <StatCard label="Dostępne teraz" value={stockStats.availableCount} />
        <StatCard label="Wypożyczone" value={stockStats.onLoanCount} />
        <StatCard label="Poniżej stanu min." value={stockStats.lowStockCount} isHighlighted={stockStats.lowStockCount > 0} />
      </div>
      <div className={`grid gap-5 ${isPanelOpen ? "grid-cols-[minmax(0,1fr)_400px]" : "grid-cols-1"}`}>
        <div className="self-start rounded-xl border border-line bg-white">
          <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
            <label className="relative min-w-64 flex-1">
              <Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
              <input
                type="search"
                aria-label="Szukaj przedmiotów"
                placeholder="Szukaj po nazwie, identyfikatorze lub numerze seryjnym…"
                value={stockFilters.searchText}
                onChange={(event) => setStockFilter("searchText", event.target.value)}
                className="h-11 w-full rounded-lg border border-field-line bg-white pr-3 pl-9 text-sm text-ink outline-none focus:border-accent"
              />
            </label>
            <Select
              label="Filtr kategorii"
              isLabelHidden
              value={stockFilters.categoryId}
              onChange={(event) => setStockFilter("categoryId", event.target.value)}
              className="w-52"
            >
              <option value="">Kategoria: wszystkie</option>
              {categoryRows.map(({ record: category, depth }) => (
                <option key={category.id} value={category.id}>
                  {getIndentedLabel(category.name, depth)}
                </option>
              ))}
            </Select>
            <Select
              label="Filtr rodzaju"
              isLabelHidden
              value={stockFilters.kind}
              onChange={(event) => setStockFilter("kind", event.target.value as StockFilters["kind"])}
              className="w-44"
            >
              <option value="">Rodzaj: wszystkie</option>
              {ITEM_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {ITEM_KIND_LABELS[kind]}
                </option>
              ))}
            </Select>
            <Select
              label="Filtr sekcji"
              isLabelHidden
              value={stockFilters.sectionId}
              onChange={(event) => setStockFilter("sectionId", event.target.value)}
              className="w-52"
            >
              <option value="">Sekcja: wszystkie</option>
              {sectionRows.map(({ record: section, depth }) => (
                <option key={section.id} value={section.id}>
                  {getIndentedLabel(section.name, depth)}
                </option>
              ))}
            </Select>
            <Checkbox
              label="Tylko dostępne"
              checked={stockFilters.isOnlyAvailable}
              onChange={(event) => setStockFilter("isOnlyAvailable", event.target.checked)}
            />
            <Checkbox
              label="Pokaż wycofane"
              checked={stockFilters.isWithdrawnShown}
              onChange={(event) => setStockFilter("isWithdrawnShown", event.target.checked)}
            />
          </div>
          {stockQuery.isPending ? (
            <div className="flex justify-center p-8">
              <Spinner />
            </div>
          ) : stockQuery.error ? (
            <ErrorState message={describeError(stockQuery.error)} onRetry={() => stockQuery.refetch()} />
          ) : (
            <DataTable
              ariaLabel="Katalog przedmiotów"
              columns={stockColumns}
              rows={shownStockRows}
              getRowKey={(stockRow) => stockRow.itemId}
              emptyContent={<EmptyState title="Brak przedmiotów spełniających kryteria" />}
            />
          )}
        </div>
        {isPanelOpen && (
          <ItemPanel
            key={isCreatePanelOpen ? "new" : editedStockRow?.itemId}
            editedStockRow={isCreatePanelOpen ? undefined : editedStockRow}
            stockRows={allStockRows}
            onClose={closePanel}
          />
        )}
      </div>
      <LowStockBanner lowStockRows={lowStockRows} />
    </>
  );
}
