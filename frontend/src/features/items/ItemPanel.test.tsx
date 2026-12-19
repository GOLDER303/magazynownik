import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { getApiUrl } from "../../mocks/handlers/http";
import { server } from "../../mocks/server";
import { renderWithProviders } from "../../test/render";

// Opens the catalog with the add item panel.
async function openAddPanel() {
  const renderResult = renderWithProviders(<AppRoutes />, { route: "/warehouse/catalog?new=1", as: "warehouseman" });
  const addPanel = await screen.findByRole("region", { name: "Dodaj przedmiot" });
  await within(addPanel).findByRole("option", { name: "Laptop" });
  await within(addPanel).findByRole("option", { name: /Shelf A1/ });
  return { ...renderResult, addPanel };
}

// Opens the edit panel of the catalog row with the given item code.
async function openEditPanel(itemCode: string) {
  const renderResult = renderWithProviders(<AppRoutes />, { route: "/warehouse/catalog", as: "warehouseman" });
  const catalogTable = await screen.findByRole("table", { name: "Katalog przedmiotów" });
  const itemRow = (await within(catalogTable).findByText(itemCode)).closest("tr") as HTMLElement;
  await renderResult.user.click(within(itemRow).getByRole("button", { name: "Edytuj" }));
  const editPanel = await screen.findByRole("region", { name: "Edycja przedmiotu" });
  await within(editPanel).findByText(/Laptop|Cordless Drill|Work Gloves/);
  return { ...renderResult, catalogTable, editPanel };
}

describe("ItemPanel create", () => {
  it("requires a serial number for a serializable model and locks quantity 1", async () => {
    const { user, addPanel } = await openAddPanel();

    await user.selectOptions(within(addPanel).getByLabelText("Model"), "Laptop");
    await user.selectOptions(within(addPanel).getByLabelText("Sekcja"), "3");
    expect(within(addPanel).getByLabelText("Ilość")).toHaveValue("1");
    expect(within(addPanel).getByLabelText("Ilość")).toBeDisabled();
    await user.click(within(addPanel).getByRole("button", { name: "Dodaj przedmiot" }));

    expect(within(addPanel).getByText("Podaj numer seryjny")).toBeInTheDocument();
    expect(db.items).toHaveLength(3);
  });

  it("shows a field error for a duplicate serial number", async () => {
    const { user, addPanel } = await openAddPanel();

    await user.selectOptions(within(addPanel).getByLabelText("Model"), "Laptop");
    await user.selectOptions(within(addPanel).getByLabelText("Sekcja"), "3");
    await user.type(within(addPanel).getByLabelText("Numer seryjny"), "LT-2025-001");
    await user.click(within(addPanel).getByRole("button", { name: "Dodaj przedmiot" }));

    expect(await within(addPanel).findByText("Ten numer seryjny już istnieje dla tego modelu")).toBeInTheDocument();
  });

  it("adds a new laptop that appears as available 1 / 1", async () => {
    db.itemModels[0].minQuantity = 1;
    const { user, addPanel } = await openAddPanel();

    await user.selectOptions(within(addPanel).getByLabelText("Model"), "Laptop");
    await user.selectOptions(within(addPanel).getByLabelText("Sekcja"), "3");
    await user.type(within(addPanel).getByLabelText("Numer seryjny"), "LT-2025-002");
    await user.click(within(addPanel).getByRole("button", { name: "Dodaj przedmiot" }));

    const catalogTable = screen.getByRole("table", { name: "Katalog przedmiotów" });
    const newRow = (await within(catalogTable).findByText("IT-0004")).closest("tr") as HTMLElement;
    expect(newRow).toHaveTextContent("LT-2025-002");
    expect(newRow).toHaveTextContent("1 / 1 pcs");
    expect(await within(newRow).findByText("Dostępny")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("region", { name: "Dodaj przedmiot" })).not.toBeInTheDocument());
  });

  it("hides the serial field for a consumable and rejects decimals in an integer unit", async () => {
    const { user, addPanel } = await openAddPanel();

    await user.selectOptions(within(addPanel).getByLabelText("Model"), "Work Gloves");
    expect(within(addPanel).queryByLabelText("Numer seryjny")).not.toBeInTheDocument();
    await user.selectOptions(within(addPanel).getByLabelText("Sekcja"), "3");
    await user.type(within(addPanel).getByLabelText("Ilość"), "1,5");
    await user.click(within(addPanel).getByRole("button", { name: "Dodaj przedmiot" }));

    expect(within(addPanel).getByText("Jednostka box nie dopuszcza ułamków")).toBeInTheDocument();
  });

  it("explains a duplicate stock row without serial", async () => {
    const { user, addPanel } = await openAddPanel();

    await user.selectOptions(within(addPanel).getByLabelText("Model"), "Cordless Drill");
    await user.selectOptions(within(addPanel).getByLabelText("Sekcja"), "3");
    await user.type(within(addPanel).getByLabelText("Ilość"), "2");
    await user.click(within(addPanel).getByRole("button", { name: "Dodaj przedmiot" }));

    expect(await within(addPanel).findByText("Ten model ma już stan w tej sekcji — edytuj istniejącą pozycję")).toBeInTheDocument();
  });

  it("hints to restore the withdrawn row when it blocks a duplicate stock row", async () => {
    db.items[1].isActive = false;
    const renderResult = renderWithProviders(<AppRoutes />, { route: "/warehouse/catalog?new=1", as: "warehouseman" });
    const addPanel = await screen.findByRole("region", { name: "Dodaj przedmiot" });
    await within(addPanel).findByRole("option", { name: "Cordless Drill" });
    await within(addPanel).findByRole("option", { name: /Shelf A1/ });
    await screen.findByText("IT-0001");

    await renderResult.user.selectOptions(within(addPanel).getByLabelText("Model"), "Cordless Drill");
    await renderResult.user.selectOptions(within(addPanel).getByLabelText("Sekcja"), "3");
    await renderResult.user.type(within(addPanel).getByLabelText("Ilość"), "2");
    await renderResult.user.click(within(addPanel).getByRole("button", { name: "Dodaj przedmiot" }));

    expect(
      await within(addPanel).findByText("Ten model ma już w tej sekcji pozycję, która jest wycofana — przywróć ją (Pokaż wycofane)"),
    ).toBeInTheDocument();
  });

  it("offers only active sections", async () => {
    db.sections[1].isActive = false;
    const { addPanel } = await openAddPanel();

    const sectionOptions = within(within(addPanel).getByLabelText("Sekcja")).getAllByRole("option");
    expect(sectionOptions.map((option) => option.textContent?.trim())).not.toContain("Room A");
  });
});

describe("ItemPanel edit", () => {
  it("sends the version with changed fields only", async () => {
    let patchBody: unknown;
    server.events.on("request:start", async ({ request }) => {
      if (request.method === "PATCH") patchBody = await request.clone().json();
    });
    const { user, editPanel } = await openEditPanel("IT-0002");

    const quantityInput = within(editPanel).getByLabelText("Ilość");
    await user.clear(quantityInput);
    await user.type(quantityInput, "5");
    await user.click(within(editPanel).getByRole("button", { name: "Zapisz" }));

    await screen.findByText("Zapisano przedmiot IT-0002");
    expect(patchBody).toEqual({ quantity: 5, version: 0 });
    expect(db.items[1]).toMatchObject({ quantity: 5, version: 1 });
  });

  it("explains a version conflict", async () => {
    const { user, editPanel } = await openEditPanel("IT-0002");
    db.items[1].version = 7;

    await user.selectOptions(within(editPanel).getByLabelText("Sekcja"), "2");
    await user.click(within(editPanel).getByRole("button", { name: "Zapisz" }));

    expect(await within(editPanel).findByText("Dane zostały odświeżone — sprawdź i zapisz ponownie")).toBeInTheDocument();
  });

  it("refuses a quantity below the quantity on loan", async () => {
    const { user, editPanel } = await openEditPanel("IT-0002");

    const quantityInput = within(editPanel).getByLabelText("Ilość");
    await user.clear(quantityInput);
    await user.type(quantityInput, "0");
    await user.click(within(editPanel).getByRole("button", { name: "Zapisz" }));

    expect(await within(editPanel).findByText("Ilość nie może być mniejsza niż wypożyczona (1)")).toBeInTheDocument();
    expect(db.items[1].quantity).toBe(4);
  });

  it("shows the server quantity-on-loan conflict under the quantity field", async () => {
    server.use(
      http.patch(getApiUrl("/items/:id"), () =>
        HttpResponse.json({ status: 409, message: "Quantity is lower than the quantity on loan" }, { status: 409 }),
      ),
    );
    const { user, editPanel } = await openEditPanel("IT-0002");

    const quantityInput = within(editPanel).getByLabelText("Ilość");
    await user.clear(quantityInput);
    await user.type(quantityInput, "3");
    await user.click(within(editPanel).getByRole("button", { name: "Zapisz" }));

    expect(await within(editPanel).findByText("Ilość nie może być mniejsza niż wypożyczona")).toBeInTheDocument();
  });

  it("restores a withdrawn item to the register", async () => {
    db.items[1].isActive = false;
    let patchBody: unknown;
    server.events.on("request:start", async ({ request }) => {
      if (request.method === "PATCH") patchBody = await request.clone().json();
    });
    const { user } = renderWithProviders(<AppRoutes />, { route: "/warehouse/catalog", as: "warehouseman" });
    await screen.findByText("IT-0001");
    await user.click(screen.getByRole("checkbox", { name: "Pokaż wycofane" }));
    const catalogTable = screen.getByRole("table", { name: "Katalog przedmiotów" });
    const itemRow = (await within(catalogTable).findByText("IT-0002")).closest("tr") as HTMLElement;
    await user.click(within(itemRow).getByRole("button", { name: "Edytuj" }));
    const editPanel = await screen.findByRole("region", { name: "Edycja przedmiotu" });

    expect(await within(editPanel).findByRole("button", { name: "Przywróć do ewidencji" })).toBeInTheDocument();
    expect(within(editPanel).queryByRole("button", { name: "Wycofaj z ewidencji" })).not.toBeInTheDocument();
    await user.click(within(editPanel).getByRole("button", { name: "Przywróć do ewidencji" }));

    expect(await screen.findByText("Przywrócono przedmiot IT-0002")).toBeInTheDocument();
    expect(patchBody).toEqual({ isActive: true, version: 0 });
    expect(db.items[1].isActive).toBe(true);
  });

  it("uses the fresh version for the second save after a version conflict", async () => {
    const { user, editPanel } = await openEditPanel("IT-0002");
    db.items[1].version = 7;

    await user.selectOptions(within(editPanel).getByLabelText("Sekcja"), "2");
    await user.click(within(editPanel).getByRole("button", { name: "Zapisz" }));
    expect(await within(editPanel).findByText("Dane zostały odświeżone — sprawdź i zapisz ponownie")).toBeInTheDocument();
    await waitFor(() => expect(within(editPanel).getByRole("button", { name: "Zapisz" })).toBeEnabled());
    await user.click(within(editPanel).getByRole("button", { name: "Zapisz" }));

    expect(await screen.findByText("Zapisano przedmiot IT-0002")).toBeInTheDocument();
    expect(db.items[1]).toMatchObject({ sectionId: 2, version: 8 });
  });

  it("shows the refreshed message once the item is refetched after a version conflict", async () => {
    const { user, editPanel } = await openEditPanel("IT-0002");
    db.items[1].version = 7;
    let openRefetch = () => {};
    const refetchGate = new Promise<void>((resolve) => {
      openRefetch = resolve;
    });
    server.use(
      http.get(getApiUrl("/items/:id"), async () => {
        await refetchGate;
        return undefined;
      }),
    );

    await user.selectOptions(within(editPanel).getByLabelText("Sekcja"), "2");
    await user.click(within(editPanel).getByRole("button", { name: "Zapisz" }));

    expect(await within(editPanel).findByText("Dane zmienione przez innego użytkownika — odśwież")).toBeInTheDocument();
    openRefetch();
    expect(await within(editPanel).findByText("Dane zostały odświeżone — sprawdź i zapisz ponownie")).toBeInTheDocument();
    expect(within(editPanel).queryByText("Dane zmienione przez innego użytkownika — odśwież")).not.toBeInTheDocument();
  });

  it("disables restore while the item refetches after a version conflict", async () => {
    db.items[1].isActive = false;
    const { user } = renderWithProviders(<AppRoutes />, { route: "/warehouse/catalog", as: "warehouseman" });
    await screen.findByText("IT-0001");
    await user.click(screen.getByRole("checkbox", { name: "Pokaż wycofane" }));
    const catalogTable = screen.getByRole("table", { name: "Katalog przedmiotów" });
    const itemRow = (await within(catalogTable).findByText("IT-0002")).closest("tr") as HTMLElement;
    await user.click(within(itemRow).getByRole("button", { name: "Edytuj" }));
    const editPanel = await screen.findByRole("region", { name: "Edycja przedmiotu" });
    await within(editPanel).findByRole("button", { name: "Przywróć do ewidencji" });
    db.items[1].version = 7;
    let openRefetch = () => {};
    const refetchGate = new Promise<void>((resolve) => {
      openRefetch = resolve;
    });
    server.use(
      http.get(getApiUrl("/items/:id"), async () => {
        await refetchGate;
        return undefined;
      }),
    );

    await user.click(within(editPanel).getByRole("button", { name: "Przywróć do ewidencji" }));

    await waitFor(() => expect(within(editPanel).getByRole("button", { name: "Przywróć do ewidencji" })).toBeDisabled());
    openRefetch();
    await waitFor(() => expect(within(editPanel).getByRole("button", { name: "Przywróć do ewidencji" })).toBeEnabled());
  });

  it("disables withdraw while the item refetches after a version conflict", async () => {
    const { user, editPanel } = await openEditPanel("IT-0002");
    db.items[1].version = 7;
    let openRefetch = () => {};
    const refetchGate = new Promise<void>((resolve) => {
      openRefetch = resolve;
    });
    server.use(
      http.get(getApiUrl("/items/:id"), async () => {
        await refetchGate;
        return undefined;
      }),
    );

    await user.selectOptions(within(editPanel).getByLabelText("Sekcja"), "2");
    await user.click(within(editPanel).getByRole("button", { name: "Zapisz" }));

    await waitFor(() => expect(within(editPanel).getByRole("button", { name: "Wycofaj z ewidencji" })).toBeDisabled());
    openRefetch();
    await waitFor(() => expect(within(editPanel).getByRole("button", { name: "Wycofaj z ewidencji" })).toBeEnabled());
  });

  it("withdraws a free item after confirmation and hides it", async () => {
    const { user, editPanel, catalogTable } = await openEditPanel("IT-0002");
    db.loans[0].status = "settled";

    await user.click(within(editPanel).getByRole("button", { name: "Wycofaj z ewidencji" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Wycofaj" }));

    expect(await screen.findByText("Wycofano przedmiot IT-0002")).toBeInTheDocument();
    expect(db.items[1].isActive).toBe(false);
    await waitFor(() => expect(within(catalogTable).queryByText("IT-0002")).not.toBeInTheDocument());
  });

  it("refuses to withdraw an item on loan", async () => {
    const { user, editPanel } = await openEditPanel("IT-0001");

    await user.click(within(editPanel).getByRole("button", { name: "Wycofaj z ewidencji" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Wycofaj" }));

    expect(await within(screen.getByRole("dialog")).findByText("Nie można wycofać przedmiotu, który jest wypożyczony")).toBeInTheDocument();
    expect(db.items[0].isActive).toBe(true);
  });

  it("withdraws with the fresh version after a withdraw version conflict", async () => {
    const { user, editPanel } = await openEditPanel("IT-0002");
    db.loans[0].status = "settled";
    db.items[1].version = 7;

    await user.click(within(editPanel).getByRole("button", { name: "Wycofaj z ewidencji" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Wycofaj" }));
    expect(await within(screen.getByRole("dialog")).findByText("Dane zostały odświeżone — sprawdź i zapisz ponownie")).toBeInTheDocument();
    await waitFor(() => expect(within(screen.getByRole("dialog")).getByRole("button", { name: "Wycofaj" })).toBeEnabled());
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Wycofaj" }));

    expect(await screen.findByText("Wycofano przedmiot IT-0002")).toBeInTheDocument();
    expect(db.items[1]).toMatchObject({ isActive: false, version: 8 });
  });

  it("shows the withdraw version conflict message", async () => {
    server.use(
      http.patch(getApiUrl("/items/:id"), () =>
        HttpResponse.json({ status: 409, message: "Item was modified by another user" }, { status: 409 }),
      ),
    );
    const { user, editPanel } = await openEditPanel("IT-0002");
    db.loans[0].status = "settled";

    await user.click(within(editPanel).getByRole("button", { name: "Wycofaj z ewidencji" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Wycofaj" }));

    expect(await within(screen.getByRole("dialog")).findByText("Dane zostały odświeżone — sprawdź i zapisz ponownie")).toBeInTheDocument();
  });
});
