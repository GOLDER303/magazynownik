import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { createErrorResponse, getApiUrl } from "../../mocks/handlers/http";
import { server } from "../../mocks/server";
import { renderWithProviders } from "../../test/render";

// Opens the models page as warehouseman on the given tab.
function renderCatalogDictPage(tab = "models") {
  return renderWithProviders(<AppRoutes />, { route: `/warehouse/models?tab=${tab}`, as: "warehouseman" });
}

// Finds the table row containing the given cell text.
async function findRow(text: string) {
  const cell = await screen.findByRole("cell", { name: text });
  return cell.closest("tr") as HTMLElement;
}

describe("CatalogDictPage models tab", () => {
  it("lists models with Polish kind pills, category, unit and min quantity", async () => {
    renderCatalogDictPage();

    expect(await screen.findByRole("tab", { name: "Modele" })).toHaveAttribute("aria-selected", "true");
    const laptopRow = await findRow("Laptop");
    expect(laptopRow).toHaveTextContent("LAPTOP");
    expect(laptopRow).toHaveTextContent("Narzędzie");
    expect(laptopRow).toHaveTextContent("Electronics");
    expect(laptopRow).toHaveTextContent("pcs");
    expect(laptopRow).toHaveTextContent("2");
    expect(await findRow("Cordless Drill")).toHaveTextContent("Zwrotny");
    expect(await findRow("Work Gloves")).toHaveTextContent("Zużywalny");
  });

  it("offers Polish kind labels in the form", async () => {
    const { user } = renderCatalogDictPage();
    await findRow("Laptop");

    await user.click(screen.getByRole("button", { name: "Dodaj model" }));
    const panel = screen.getByRole("region", { name: "Nowy model" });

    const kindOptionNames = within(within(panel).getByLabelText("Rodzaj")).getAllByRole("option").map((option) => option.textContent);
    expect(kindOptionNames).toEqual(["Narzędzie", "Zwrotny", "Zużywalny"]);
  });

  it("requires name, short name, category and unit", async () => {
    const { user } = renderCatalogDictPage();
    await findRow("Laptop");

    await user.click(screen.getByRole("button", { name: "Dodaj model" }));
    const panel = screen.getByRole("region", { name: "Nowy model" });
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(within(panel).getByText("Podaj nazwę modelu")).toBeInTheDocument();
    expect(within(panel).getByText("Podaj skrót modelu")).toBeInTheDocument();
    expect(within(panel).getByText("Wybierz kategorię")).toBeInTheDocument();
    expect(within(panel).getByText("Wybierz jednostkę")).toBeInTheDocument();
  });

  it("blocks a negative or too precise min quantity without a request", async () => {
    let createRequestCount = 0;
    server.use(
      http.post(getApiUrl("/item-models"), () => {
        createRequestCount += 1;
        return createErrorResponse(500, "Internal Server Error");
      }),
    );
    const { user } = renderCatalogDictPage();
    await findRow("Laptop");

    await user.click(screen.getByRole("button", { name: "Dodaj model" }));
    const panel = screen.getByRole("region", { name: "Nowy model" });
    await user.type(within(panel).getByLabelText("Nazwa"), "Monitor");
    await user.type(within(panel).getByLabelText("Skrót"), "MON");
    await user.selectOptions(within(panel).getByLabelText("Kategoria"), "Electronics");
    await user.selectOptions(within(panel).getByLabelText("Jednostka"), "pcs");
    await user.type(within(panel).getByLabelText("Min. ilość"), "-1");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));
    expect(within(panel).getByText("Min. ilość nie może być ujemna")).toBeInTheDocument();

    await user.clear(within(panel).getByLabelText("Min. ilość"));
    await user.type(within(panel).getByLabelText("Min. ilość"), "1.2345");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));
    expect(within(panel).getByText("Min. ilość: maksymalnie 3 miejsca po przecinku")).toBeInTheDocument();
    expect(createRequestCount).toBe(0);
  });

  it("adds a model", async () => {
    const { user } = renderCatalogDictPage();
    await findRow("Laptop");

    await user.click(screen.getByRole("button", { name: "Dodaj model" }));
    const panel = screen.getByRole("region", { name: "Nowy model" });
    await user.type(within(panel).getByLabelText("Nazwa"), "Monitor");
    await user.type(within(panel).getByLabelText("Skrót"), "MON");
    await user.selectOptions(within(panel).getByLabelText("Kategoria"), "Electronics");
    await user.selectOptions(within(panel).getByLabelText("Jednostka"), "pcs");
    await user.type(within(panel).getByLabelText("Min. ilość"), "1,5");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    const monitorRow = await findRow("Monitor");
    expect(monitorRow).toHaveTextContent("Narzędzie");
    expect(monitorRow).toHaveTextContent("1,5");
    expect(db.itemModels.at(-1)).toMatchObject({ name: "Monitor", minQuantity: 1.5, description: null });
  });

  it("shows a duplicate name and short name as field errors", async () => {
    const { user } = renderCatalogDictPage();
    await findRow("Laptop");

    await user.click(screen.getByRole("button", { name: "Dodaj model" }));
    const panel = screen.getByRole("region", { name: "Nowy model" });
    await user.type(within(panel).getByLabelText("Nazwa"), "Laptop");
    await user.type(within(panel).getByLabelText("Skrót"), "NEW");
    await user.selectOptions(within(panel).getByLabelText("Kategoria"), "Electronics");
    await user.selectOptions(within(panel).getByLabelText("Jednostka"), "pcs");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));
    expect(await within(panel).findByText("Model o tej nazwie już istnieje")).toBeInTheDocument();

    await user.clear(within(panel).getByLabelText("Nazwa"));
    await user.type(within(panel).getByLabelText("Nazwa"), "Inny");
    await user.clear(within(panel).getByLabelText("Skrót"));
    await user.type(within(panel).getByLabelText("Skrót"), "DRILL");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));
    expect(await within(panel).findByText("Skrót jest już zajęty")).toBeInTheDocument();
  });

  it("sends only changed fields on edit and deactivates the model", async () => {
    let patchBody: unknown;
    server.use(
      http.patch(getApiUrl("/item-models/:id"), async ({ request }) => {
        patchBody = await request.clone().json();
      }),
    );
    const { user } = renderCatalogDictPage();
    const drillRow = await findRow("Cordless Drill");

    await user.click(within(drillRow).getByRole("button", { name: "Edytuj" }));
    const panel = screen.getByRole("region", { name: "Edycja modelu" });
    await user.clear(within(panel).getByLabelText("Opis"));
    await user.click(within(panel).getByRole("checkbox", { name: "Aktywny" }));
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    await screen.findByText("Zapisano model Cordless Drill");
    expect(patchBody).toEqual({ description: "", isActive: false });
  });

  it("updates the low stock badge in the nav after a min quantity change", async () => {
    const { user } = renderCatalogDictPage();
    expect(await screen.findByLabelText("Liczba alertów: 2")).toBeInTheDocument();
    const drillRow = await findRow("Cordless Drill");

    await user.click(within(drillRow).getByRole("button", { name: "Edytuj" }));
    const panel = screen.getByRole("region", { name: "Edycja modelu" });
    await user.clear(within(panel).getByLabelText("Min. ilość"));
    await user.type(within(panel).getByLabelText("Min. ilość"), "10");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await screen.findByLabelText("Liczba alertów: 3")).toBeInTheDocument();
  });

  it("deletes a model after confirmation", async () => {
    const { user } = renderCatalogDictPage();
    const gloveRow = await findRow("Work Gloves");

    await user.click(within(gloveRow).getByRole("button", { name: "Usuń" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Usuń" }));

    expect(await screen.findByText("Usunięto model Work Gloves")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("cell", { name: "Work Gloves" })).not.toBeInTheDocument());
  });

  it("explains why a model in stock cannot be deleted", async () => {
    server.use(http.delete(getApiUrl("/item-models/:id"), () => createErrorResponse(409, "Conflict", "Item model is referenced by existing stock")));
    const { user } = renderCatalogDictPage();
    const laptopRow = await findRow("Laptop");

    await user.click(within(laptopRow).getByRole("button", { name: "Usuń" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Usuń" }));

    expect(await within(dialog).findByText("Nie można usunąć modelu, który ma przedmioty w magazynie lub historię")).toBeInTheDocument();
  });
});

describe("CatalogDictPage categories tab", () => {
  it("renders the tree indented", async () => {
    db.categories.push({ id: 4, parentId: 2, name: "Elektronarzędzia", isActive: true });
    renderCatalogDictPage("categories");

    const childCell = await screen.findByRole("cell", { name: "Elektronarzędzia" });
    const rootCell = await screen.findByRole("cell", { name: "Tools" });
    expect(childCell.firstElementChild).toHaveAttribute("style", expect.stringContaining("padding-left: 1.5rem"));
    expect(rootCell.firstElementChild).toHaveAttribute("style", expect.stringContaining("padding-left: 0rem"));
    const rowNames = screen.getAllByRole("row").map((row) => row.textContent);
    expect(rowNames.findIndex((text) => text?.includes("Elektronarzędzia"))).toBe(
      rowNames.findIndex((text) => text?.includes("Tools")) + 1,
    );
  });

  it("adds a subcategory under a parent", async () => {
    const { user } = renderCatalogDictPage("categories");
    await findRow("Tools");

    await user.click(screen.getByRole("button", { name: "Dodaj kategorię" }));
    const panel = screen.getByRole("region", { name: "Nowa kategoria" });
    await user.type(within(panel).getByLabelText("Nazwa"), "Elektronarzędzia");
    await user.selectOptions(within(panel).getByLabelText("Kategoria nadrzędna"), "2");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await findRow("Elektronarzędzia")).toBeInTheDocument();
    expect(db.categories.at(-1)).toMatchObject({ name: "Elektronarzędzia", parentId: 2 });
  });

  it("excludes the edited category and its descendants from the parent select", async () => {
    db.categories.push({ id: 4, parentId: 2, name: "Elektronarzędzia", isActive: true });
    const { user } = renderCatalogDictPage("categories");
    const toolsRow = await findRow("Tools");

    await user.click(within(toolsRow).getByRole("button", { name: "Edytuj" }));
    const panel = screen.getByRole("region", { name: "Edycja kategorii" });

    const parentOptionValues = within(within(panel).getByLabelText("Kategoria nadrzędna"))
      .getAllByRole("option")
      .map((option) => (option as HTMLOptionElement).value);
    expect(parentOptionValues).toEqual(["", "1", "3"]);
  });

  it("does not offer moving a nested category to the root", async () => {
    db.categories.push({ id: 4, parentId: 2, name: "Elektronarzędzia", isActive: true });
    const { user } = renderCatalogDictPage("categories");
    const childRow = await findRow("Elektronarzędzia");

    await user.click(within(childRow).getByRole("button", { name: "Edytuj" }));
    const panel = screen.getByRole("region", { name: "Edycja kategorii" });

    const parentOptionValues = within(within(panel).getByLabelText("Kategoria nadrzędna"))
      .getAllByRole("option")
      .map((option) => (option as HTMLOptionElement).value);
    expect(parentOptionValues).toEqual(["1", "3", "2"]);
  });

  it("explains why a category with children cannot be deleted", async () => {
    db.categories.push({ id: 4, parentId: 2, name: "Elektronarzędzia", isActive: true });
    const { user } = renderCatalogDictPage("categories");
    const toolsRow = await findRow("Tools");

    await user.click(within(toolsRow).getByRole("button", { name: "Usuń" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Usuń" }));

    expect(await within(dialog).findByText("Nie można usunąć kategorii, która ma podkategorie lub modele")).toBeInTheDocument();
  });
});

describe("CatalogDictPage units tab", () => {
  it("lists units with fraction flag", async () => {
    renderCatalogDictPage("units");

    expect(await findRow("Kilogram")).toHaveTextContent("kg");
    expect(await findRow("Kilogram")).toHaveTextContent("Tak");
    expect(await findRow("Pieces")).toHaveTextContent("Nie");
  });

  it("adds a unit and deactivates it", async () => {
    const { user } = renderCatalogDictPage("units");
    await findRow("Kilogram");

    await user.click(screen.getByRole("button", { name: "Dodaj jednostkę" }));
    const panel = screen.getByRole("region", { name: "Nowa jednostka" });
    await user.type(within(panel).getByLabelText("Symbol"), "m");
    await user.type(within(panel).getByLabelText("Nazwa"), "Metr");
    await user.click(within(panel).getByRole("checkbox", { name: "Dopuszcza ułamki" }));
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));
    const meterRow = await findRow("Metr");
    expect(db.units.at(-1)).toMatchObject({ symbol: "m", allowsFraction: true, isActive: true });

    await user.click(within(meterRow).getByRole("button", { name: "Edytuj" }));
    const editPanel = screen.getByRole("region", { name: "Edycja jednostki" });
    await user.click(within(editPanel).getByRole("checkbox", { name: "Aktywna" }));
    await user.click(within(editPanel).getByRole("button", { name: "Zapisz" }));

    await screen.findByText("Zapisano jednostkę Metr");
    expect(db.units.at(-1)?.isActive).toBe(false);
    expect(within(await findRow("Metr")).getByText("Nieaktywna")).toBeInTheDocument();
  });

  it("shows a duplicate symbol conflict in Polish", async () => {
    const { user } = renderCatalogDictPage("units");
    await findRow("Kilogram");

    await user.click(screen.getByRole("button", { name: "Dodaj jednostkę" }));
    const panel = screen.getByRole("region", { name: "Nowa jednostka" });
    await user.type(within(panel).getByLabelText("Symbol"), "kg");
    await user.type(within(panel).getByLabelText("Nazwa"), "Inne");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await within(panel).findByText("Jednostka o tym symbolu już istnieje")).toBeInTheDocument();
  });

  it("explains why a unit used by models cannot be deleted", async () => {
    const { user } = renderCatalogDictPage("units");
    const piecesRow = await findRow("Pieces");

    await user.click(within(piecesRow).getByRole("button", { name: "Usuń" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Usuń" }));

    expect(await within(dialog).findByText("Nie można usunąć jednostki używanej przez modele")).toBeInTheDocument();
  });
});
