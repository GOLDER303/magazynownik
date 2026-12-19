import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { renderWithProviders } from "../../test/render";

// Opens the warehouse catalog as warehouseman.
function renderCatalogPage(query = "") {
  return renderWithProviders(<AppRoutes />, { route: `/warehouse/catalog${query}`, as: "warehouseman" });
}

// Finds the catalog table once its rows are loaded.
async function findCatalogTable() {
  const catalogTable = await screen.findByRole("table", { name: "Katalog przedmiotów" });
  await within(catalogTable).findByText("IT-0001");
  return catalogTable;
}

// Item codes of the visible table rows in order.
function getShownCodes(catalogTable: HTMLElement): string[] {
  return within(catalogTable)
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent ?? "");
}

// Table row showing the given item code.
function getRowByCode(catalogTable: HTMLElement, itemCode: string): HTMLElement {
  return within(catalogTable).getByText(itemCode).closest("tr") as HTMLElement;
}

describe("CatalogPage", () => {
  it("shows stat cards computed from the stock", async () => {
    renderCatalogPage();
    await findCatalogTable();

    expect(screen.getByRole("region", { name: "Pozycje w ewidencji" })).toHaveTextContent("3");
    expect(screen.getByRole("region", { name: "Dostępne teraz" })).toHaveTextContent("2");
    expect(screen.getByRole("region", { name: "Wypożyczone" })).toHaveTextContent("2");
    expect(await screen.findByRole("region", { name: "Poniżej stanu min." })).toHaveTextContent("2");
  });

  it("lists items with code, model, category, kind, serial, location, quantities and status", async () => {
    renderCatalogPage();
    const catalogTable = await findCatalogTable();

    const laptopRow = getRowByCode(catalogTable, "IT-0001");
    expect(laptopRow).toHaveTextContent("Laptop");
    expect(laptopRow).toHaveTextContent("Electronics");
    expect(laptopRow).toHaveTextContent("Narzędzie");
    expect(laptopRow).toHaveTextContent("LT-2025-001");
    expect(laptopRow).toHaveTextContent("Main Warehouse / Room A / Shelf A1");
    expect(laptopRow).toHaveTextContent("0 / 1 pcs");
    expect(within(laptopRow).getByText("Wypożyczony")).toBeInTheDocument();
    expect(getRowByCode(catalogTable, "IT-0002")).toHaveTextContent("Dostępny");
    expect(await within(getRowByCode(catalogTable, "MT-0003")).findByText("Stan minimalny")).toBeInTheDocument();
    expect(getRowByCode(catalogTable, "MT-0003")).toHaveTextContent("3 / 3 box");
  });

  it("searches by serial number and by code", async () => {
    const { user } = renderCatalogPage();
    const catalogTable = await findCatalogTable();
    const searchInput = screen.getByRole("searchbox", { name: "Szukaj przedmiotów" });

    await user.type(searchInput, "LT-2025");
    expect(getShownCodes(catalogTable)).toEqual(["IT-0001"]);

    await user.clear(searchInput);
    await user.type(searchInput, "mt-0003");
    expect(getShownCodes(catalogTable)).toEqual(["MT-0003"]);
  });

  it("combines the kind, section, category and availability filters", async () => {
    const { user } = renderCatalogPage();
    const catalogTable = await findCatalogTable();
    await screen.findByRole("option", { name: /Room A/ });

    await user.click(screen.getByRole("checkbox", { name: "Tylko dostępne" }));
    expect(getShownCodes(catalogTable)).toEqual(["IT-0002", "MT-0003"]);

    await user.selectOptions(screen.getByRole("combobox", { name: "Filtr sekcji" }), "3");
    expect(getShownCodes(catalogTable)).toEqual(["IT-0002"]);

    await user.selectOptions(screen.getByRole("combobox", { name: "Filtr sekcji" }), "1");
    await user.selectOptions(screen.getByRole("combobox", { name: "Filtr rodzaju" }), "consumable");
    expect(getShownCodes(catalogTable)).toEqual(["MT-0003"]);

    await screen.findByRole("option", { name: /Tools/ });
    await user.selectOptions(screen.getByRole("combobox", { name: "Filtr kategorii" }), "2");
    expect(screen.getByText("Brak przedmiotów spełniających kryteria")).toBeInTheDocument();
  });

  it("toggles sorting by name", async () => {
    const { user } = renderCatalogPage();
    const catalogTable = await findCatalogTable();
    const nameHeader = within(catalogTable).getByRole("button", { name: /Nazwa przedmiotu/ });

    await user.click(nameHeader);
    expect(getShownCodes(catalogTable)).toEqual(["IT-0002", "IT-0001", "MT-0003"]);

    await user.click(nameHeader);
    expect(getShownCodes(catalogTable)).toEqual(["MT-0003", "IT-0001", "IT-0002"]);
  });

  it("hides withdrawn items until they are asked for", async () => {
    db.items[1].isActive = false;
    const { user } = renderCatalogPage();
    const catalogTable = await findCatalogTable();

    expect(getShownCodes(catalogTable)).toEqual(["IT-0001", "MT-0003"]);

    await user.click(screen.getByRole("checkbox", { name: "Pokaż wycofane" }));
    expect(within(getRowByCode(catalogTable, "IT-0002")).getByText("Wycofany")).toBeInTheDocument();
  });

  it("shows the low stock banner with the missing models", async () => {
    renderCatalogPage();

    const lowStockBanner = await screen.findByRole("region", { name: "Alert stanów minimalnych" });
    expect(lowStockBanner).toHaveTextContent("2 pozycje spadły poniżej progu");
    expect(lowStockBanner).toHaveTextContent("Laptop (0 pcs)");
    expect(lowStockBanner).toHaveTextContent("Work Gloves (3 box)");
  });

  it("opens the add item panel from the new query", async () => {
    renderCatalogPage("?new=1");

    expect(await screen.findByRole("region", { name: "Dodaj przedmiot" })).toBeInTheDocument();
  });

  it("opens the add item panel from the header button and closes it", async () => {
    const { user } = renderCatalogPage();
    await findCatalogTable();

    await user.click(screen.getByRole("button", { name: "Dodaj przedmiot" }));
    const addPanel = await screen.findByRole("region", { name: "Dodaj przedmiot" });

    await user.click(within(addPanel).getByRole("button", { name: "Zamknij panel" }));
    expect(screen.queryByRole("region", { name: "Dodaj przedmiot" })).not.toBeInTheDocument();
  });
});
