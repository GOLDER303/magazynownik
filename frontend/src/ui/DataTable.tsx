import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import { useMemo, useState, type MouseEvent, type ReactNode } from "react";

export type DataTableColumn<TRow> = {
  key: string;
  header: string;
  render: (row: TRow) => ReactNode;
  getSortValue?: (row: TRow) => string | number;
  className?: string;
};

type DataTableProps<TRow> = {
  columns: DataTableColumn<TRow>[];
  rows: TRow[];
  getRowKey: (row: TRow) => string | number;
  emptyContent?: ReactNode;
  ariaLabel?: string;
  onRowClick?: (row: TRow) => void;
};

type SortState = {
  columnKey: string;
  direction: "ascending" | "descending";
};

const polishCollator = new Intl.Collator("pl-PL", { sensitivity: "base", numeric: true });

// Compares two sort values, text with Polish collation.
function compareSortValues(leftValue: string | number, rightValue: string | number): number {
  if (typeof leftValue === "number" && typeof rightValue === "number") return leftValue - rightValue;
  return polishCollator.compare(String(leftValue), String(rightValue));
}

// Whether the click is a plain click on the row itself, not on a link or button inside it, nor with a modifier key.
function isPlainRowClick(event: MouseEvent<HTMLElement>): boolean {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  return !(event.target instanceof Element && event.target.closest("a,button"));
}

// Table whose headers sort the rows when the column has a sort value.
export function DataTable<TRow>({ columns, rows, getRowKey, emptyContent, ariaLabel, onRowClick }: DataTableProps<TRow>) {
  const [sortState, setSortState] = useState<SortState | null>(null);

  const sortedRows = useMemo(() => {
    const sortColumn = columns.find((column) => column.key === sortState?.columnKey);
    if (!sortState || !sortColumn?.getSortValue) return rows;
    const getSortValue = sortColumn.getSortValue;
    const directionFactor = sortState.direction === "ascending" ? 1 : -1;
    return [...rows].sort((leftRow, rightRow) => directionFactor * compareSortValues(getSortValue(leftRow), getSortValue(rightRow)));
  }, [columns, rows, sortState]);

  // Sorts by the column ascending, or flips the direction when it is already sorted.
  function toggleSort(columnKey: string) {
    setSortState((previousSort) =>
      previousSort?.columnKey === columnKey
        ? { columnKey, direction: previousSort.direction === "ascending" ? "descending" : "ascending" }
        : { columnKey, direction: "ascending" },
    );
  }

  return (
    <div className="overflow-x-auto">
      <table aria-label={ariaLabel} className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-line bg-[#fafbfc]">
            {columns.map((column) => {
              const columnSort = sortState?.columnKey === column.key ? sortState.direction : undefined;
              const SortIcon =
                columnSort === "ascending" ? ChevronUp : columnSort === "descending" ? ChevronDown : ChevronsUpDown;
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={column.getSortValue ? (columnSort ?? "none") : undefined}
                  className={`px-4 py-3 text-left text-[11px] font-semibold tracking-wider text-muted uppercase ${column.className ?? ""}`}
                >
                  {column.getSortValue ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(column.key)}
                      className="inline-flex items-center gap-1 uppercase hover:text-ink"
                    >
                      {column.header}
                      <SortIcon aria-hidden="true" className="size-3.5" />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => (
            <tr
              key={getRowKey(row)}
              onClick={
                onRowClick
                  ? (event) => {
                      if (isPlainRowClick(event)) onRowClick(row);
                    }
                  : undefined
              }
              className={`border-b border-line last:border-b-0 ${onRowClick ? "cursor-pointer hover:bg-page" : ""}`}
            >
              {columns.map((column) => (
                <td key={column.key} className={`px-4 py-3 align-middle text-ink ${column.className ?? ""}`}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {sortedRows.length === 0 && emptyContent && <div className="px-4 py-8">{emptyContent}</div>}
    </div>
  );
}
