import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { renderWithProviders } from "../../test/render";

// Opens the sections page as warehouseman on the given tab.
function renderSectionsPage(tab = "sections") {
  return renderWithProviders(<AppRoutes />, { route: `/warehouse/sections?tab=${tab}`, as: "warehouseman" });
}

// Finds the table row containing the given cell text.
async function findRow(text: string) {
  const cell = await screen.findByRole("cell", { name: text });
  return cell.closest("tr") as HTMLElement;
}

describe("SectionsPage sections tab", () => {
  it("renders the tree with indentation, type and path", async () => {
    renderSectionsPage();

    expect(await screen.findByRole("tab", { name: "Sekcje" })).toHaveAttribute("aria-selected", "true");
    const shelfRow = await findRow("Shelf A1");
    expect(shelfRow).toHaveTextContent("Main Warehouse > Room A > Shelf A1");
    expect(shelfRow).toHaveTextContent("Shelf");
    expect(within(shelfRow).getByText("Shelf A1")).toHaveAttribute("style", expect.stringContaining("padding-left: 3rem"));
    const rowTexts = screen.getAllByRole("row").map((row) => row.textContent ?? "");
    expect(rowTexts.findIndex((text) => text.includes("Room A"))).toBeLessThan(rowTexts.findIndex((text) => text.includes("Shelf A1")));
  });

  it("adds a shelf under a room and shows its path", async () => {
    const { user } = renderSectionsPage();
    await findRow("Shelf A1");

    await user.click(screen.getByRole("button", { name: "Dodaj sekcję" }));
    const panel = screen.getByRole("region", { name: "Nowa sekcja" });
    await user.type(within(panel).getByLabelText("Nazwa"), "Shelf A2");
    await user.selectOptions(within(panel).getByLabelText("Typ sekcji"), "Shelf");
    await user.selectOptions(within(panel).getByLabelText("Sekcja nadrzędna"), "2");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await findRow("Shelf A2")).toHaveTextContent("Main Warehouse > Room A > Shelf A2");
  });

  it("shows the trigger message when a shelf is created at the root", async () => {
    const { user } = renderSectionsPage();
    await findRow("Shelf A1");

    await user.click(screen.getByRole("button", { name: "Dodaj sekcję" }));
    const panel = screen.getByRole("region", { name: "Nowa sekcja" });
    await user.type(within(panel).getByLabelText("Nazwa"), "Półka");
    await user.selectOptions(within(panel).getByLabelText("Typ sekcji"), "Shelf");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await within(panel).findByText("Ten typ sekcji nie może być sekcją główną")).toBeInTheDocument();
  });

  it("shows the trigger message for an invalid parent type", async () => {
    const { user } = renderSectionsPage();
    await findRow("Shelf A1");

    await user.click(screen.getByRole("button", { name: "Dodaj sekcję" }));
    const panel = screen.getByRole("region", { name: "Nowa sekcja" });
    await user.type(within(panel).getByLabelText("Nazwa"), "Półka");
    await user.selectOptions(within(panel).getByLabelText("Typ sekcji"), "Shelf");
    await user.selectOptions(within(panel).getByLabelText("Sekcja nadrzędna"), "1");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await within(panel).findByText("Sekcja typu Shelf nie może znajdować się w sekcji typu Warehouse")).toBeInTheDocument();
  });

  it("excludes the edited section and its descendants from the parent select", async () => {
    const { user } = renderSectionsPage();
    const roomRow = await findRow("Room A");

    await user.click(within(roomRow).getByRole("button", { name: "Edytuj" }));
    const panel = screen.getByRole("region", { name: "Edycja sekcji" });

    const parentOptionValues = within(within(panel).getByLabelText("Sekcja nadrzędna"))
      .getAllByRole("option")
      .map((option) => (option as HTMLOptionElement).value);
    expect(parentOptionValues).toEqual(["1"]);
  });

  it("requires a name and a type", async () => {
    const { user } = renderSectionsPage();
    await findRow("Shelf A1");

    await user.click(screen.getByRole("button", { name: "Dodaj sekcję" }));
    const panel = screen.getByRole("region", { name: "Nowa sekcja" });
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(within(panel).getByText("Podaj nazwę sekcji")).toBeInTheDocument();
    expect(within(panel).getByText("Wybierz typ sekcji")).toBeInTheDocument();
  });

  it("explains why a section with children cannot be deleted", async () => {
    const { user } = renderSectionsPage();
    const roomRow = await findRow("Room A");

    await user.click(within(roomRow).getByRole("button", { name: "Usuń" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Usuń" }));

    expect(await within(dialog).findByText("Sekcja zawiera podsekcje lub przedmioty")).toBeInTheDocument();
  });

  it("deletes an empty leaf section", async () => {
    db.items = db.items.filter((item) => item.sectionId !== 3);
    const { user } = renderSectionsPage();
    const shelfRow = await findRow("Shelf A1");

    await user.click(within(shelfRow).getByRole("button", { name: "Usuń" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Usuń" }));

    expect(await screen.findByText("Usunięto sekcję Shelf A1")).toBeInTheDocument();
    expect(db.sections).toHaveLength(2);
  });
});

describe("SectionsPage section types tab", () => {
  it("lists section types", async () => {
    renderSectionsPage("types");

    expect(await screen.findByRole("tab", { name: "Typy sekcji" })).toHaveAttribute("aria-selected", "true");
    expect(await findRow("Warehouse")).toHaveTextContent("warehouse");
    expect(await findRow("Room")).toHaveTextContent("Nie");
  });

  it("adds, edits and deletes a section type", async () => {
    const { user } = renderSectionsPage("types");
    await findRow("Warehouse");

    await user.click(screen.getByRole("button", { name: "Dodaj typ sekcji" }));
    const panel = screen.getByRole("region", { name: "Nowy typ sekcji" });
    await user.type(within(panel).getByLabelText("Kod"), "yard");
    await user.type(within(panel).getByLabelText("Nazwa"), "Plac");
    await user.click(within(panel).getByRole("checkbox", { name: "Może być sekcją główną" }));
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));
    const yardRow = await findRow("Plac");
    expect(db.sectionTypes.at(-1)).toMatchObject({ code: "yard", canBeRoot: true, isActive: true });

    await user.click(within(yardRow).getByRole("button", { name: "Edytuj" }));
    const editPanel = screen.getByRole("region", { name: "Edycja typu sekcji" });
    await user.click(within(editPanel).getByRole("checkbox", { name: "Aktywny" }));
    await user.click(within(editPanel).getByRole("button", { name: "Zapisz" }));
    await screen.findByText("Zapisano typ sekcji Plac");
    expect(db.sectionTypes.at(-1)?.isActive).toBe(false);

    await user.click(within(await findRow("Plac")).getByRole("button", { name: "Usuń" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Usuń" }));
    expect(await screen.findByText("Usunięto typ sekcji Plac")).toBeInTheDocument();
  });

  it("shows a duplicate code conflict in Polish", async () => {
    const { user } = renderSectionsPage("types");
    await findRow("Warehouse");

    await user.click(screen.getByRole("button", { name: "Dodaj typ sekcji" }));
    const panel = screen.getByRole("region", { name: "Nowy typ sekcji" });
    await user.type(within(panel).getByLabelText("Kod"), "room");
    await user.type(within(panel).getByLabelText("Nazwa"), "Inny");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await within(panel).findByText("Typ sekcji o tym kodzie już istnieje")).toBeInTheDocument();
  });

  it("explains why a type used by sections cannot be deleted", async () => {
    const { user } = renderSectionsPage("types");
    const warehouseRow = await findRow("Warehouse");

    await user.click(within(warehouseRow).getByRole("button", { name: "Usuń" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Usuń" }));

    expect(await within(dialog).findByText("Nie można usunąć typu używanego przez sekcje")).toBeInTheDocument();
  });
});
