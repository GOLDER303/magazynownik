import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DataTable, type DataTableColumn } from "./DataTable";

type FruitRow = { id: number; name: string; weight: number };

const FRUIT_ROWS: FruitRow[] = [
  { id: 1, name: "Banan", weight: 120 },
  { id: 2, name: "Ananas", weight: 900 },
  { id: 3, name: "Cytryna", weight: 80 },
];

const FRUIT_COLUMNS: DataTableColumn<FruitRow>[] = [
  { key: "name", header: "Nazwa", render: (row) => row.name, getSortValue: (row) => row.name },
  { key: "weight", header: "Waga", render: (row) => `${row.weight} g`, getSortValue: (row) => row.weight },
  { key: "actions", header: "Akcje", render: () => "-" },
];

// First cell text of every body row.
function getFirstColumnTexts() {
  const bodyRows = screen.getAllByRole("row").slice(1);
  return bodyRows.map((row) => within(row).getAllByRole("cell")[0].textContent);
}

describe("DataTable", () => {
  it("renders rows in the given order", () => {
    render(<DataTable columns={FRUIT_COLUMNS} rows={FRUIT_ROWS} getRowKey={(row) => row.id} />);

    expect(getFirstColumnTexts()).toEqual(["Banan", "Ananas", "Cytryna"]);
  });

  it("sorts ascending then descending by a clicked header", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={FRUIT_COLUMNS} rows={FRUIT_ROWS} getRowKey={(row) => row.id} />);

    await user.click(screen.getByRole("button", { name: "Waga" }));
    expect(getFirstColumnTexts()).toEqual(["Cytryna", "Banan", "Ananas"]);
    expect(screen.getByRole("columnheader", { name: "Waga" })).toHaveAttribute("aria-sort", "ascending");

    await user.click(screen.getByRole("button", { name: "Waga" }));
    expect(getFirstColumnTexts()).toEqual(["Ananas", "Banan", "Cytryna"]);
    expect(screen.getByRole("columnheader", { name: "Waga" })).toHaveAttribute("aria-sort", "descending");
  });

  it("sorts text with Polish collation", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={FRUIT_COLUMNS} rows={FRUIT_ROWS} getRowKey={(row) => row.id} />);

    await user.click(screen.getByRole("button", { name: "Nazwa" }));

    expect(getFirstColumnTexts()).toEqual(["Ananas", "Banan", "Cytryna"]);
  });

  it("does not make columns without a sort value sortable", () => {
    render(<DataTable columns={FRUIT_COLUMNS} rows={FRUIT_ROWS} getRowKey={(row) => row.id} />);

    expect(screen.queryByRole("button", { name: "Akcje" })).not.toBeInTheDocument();
  });

  it("shows the empty content when there are no rows", () => {
    render(
      <DataTable columns={FRUIT_COLUMNS} rows={[]} getRowKey={(row) => row.id} emptyContent="Brak owoców" />,
    );

    expect(screen.getByText("Brak owoców")).toBeInTheDocument();
  });

  it("calls the row click handler with the clicked row", async () => {
    const user = userEvent.setup();
    const clickedNames: string[] = [];
    render(
      <DataTable columns={FRUIT_COLUMNS} rows={FRUIT_ROWS} getRowKey={(row) => row.id} onRowClick={(row) => clickedNames.push(row.name)} />,
    );

    await user.click(screen.getByText("Ananas"));

    expect(clickedNames).toEqual(["Ananas"]);
  });

  it("ignores row clicks that land on a link or a button inside the row", async () => {
    const user = userEvent.setup();
    const clickedNames: string[] = [];
    const columns: DataTableColumn<FruitRow>[] = [
      { key: "link", header: "Link", render: (row) => <a href={`#${row.id}`}>{`Otwórz ${row.name}`}</a> },
      { key: "button", header: "Przycisk", render: (row) => <button type="button">{`Usuń ${row.name}`}</button> },
      ...FRUIT_COLUMNS,
    ];
    render(<DataTable columns={columns} rows={FRUIT_ROWS} getRowKey={(row) => row.id} onRowClick={(row) => clickedNames.push(row.name)} />);

    await user.click(screen.getByRole("link", { name: "Otwórz Banan" }));
    await user.click(screen.getByRole("button", { name: "Usuń Banan" }));

    expect(clickedNames).toEqual([]);
  });

  it("ignores row clicks made with a modifier key", async () => {
    const user = userEvent.setup();
    const clickedNames: string[] = [];
    render(
      <DataTable columns={FRUIT_COLUMNS} rows={FRUIT_ROWS} getRowKey={(row) => row.id} onRowClick={(row) => clickedNames.push(row.name)} />,
    );

    await user.keyboard("{Control>}");
    await user.click(screen.getByText("Ananas"));
    await user.keyboard("{/Control}{Meta>}");
    await user.click(screen.getByText("Ananas"));
    await user.keyboard("{/Meta}{Shift>}");
    await user.click(screen.getByText("Ananas"));
    await user.keyboard("{/Shift}");

    expect(clickedNames).toEqual([]);
  });
});
