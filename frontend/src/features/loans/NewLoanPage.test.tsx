import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { renderWithProviders } from "../../test/render";
import { getLocalIsoDate } from "../shared/dateFormat";
import type { StockRow } from "../stock/api";

const DAY_MS = 24 * 60 * 60 * 1000;

// Local date shifted from today by whole days.
function getShiftedIsoDate(dayOffset: number): string {
  return getLocalIsoDate(new Date(Date.now() + dayOffset * DAY_MS));
}

// Opens the new loan page as warehouseman.
function renderNewLoanPage() {
  return renderWithProviders(<AppRoutes />, { route: "/loans/new", as: "warehouseman" });
}

// Picks a worker by typing part of the name and clicking the option.
async function pickWorker(user: UserEvent, searchText: string, optionName: string) {
  await user.type(await screen.findByRole("combobox", { name: "Pracownik" }), searchText);
  await user.click(await screen.findByRole("option", { name: new RegExp(optionName) }));
}

// Sets the planned return date.
function setDueDate(isoDate: string) {
  fireEvent.change(screen.getByLabelText("Planowany termin zwrotu"), { target: { value: isoDate } });
}

// Adds an item line by searching and clicking the matching result.
async function addItem(user: UserEvent, searchText: string, optionName: string) {
  const itemSearch = screen.getByRole("combobox", { name: "Szukaj przedmiotu" });
  await user.clear(itemSearch);
  await user.type(itemSearch, searchText);
  await user.click(await screen.findByRole("option", { name: new RegExp(optionName) }));
}

// Lines table of the form.
function getLinesTable() {
  return screen.getByRole("table", { name: "Pozycje wypożyczenia" });
}

// Row of the lines table showing the model.
function getLineRow(modelName: string): HTMLElement {
  return within(getLinesTable()).getByText(modelName).closest("tr") as HTMLElement;
}

// Submit button of the summary card.
function getSubmitButton() {
  return screen.getByRole("button", { name: "Zatwierdź wydanie" });
}

describe("NewLoanPage", () => {
  it("lists only active workers and shows the picked worker's card with counts", async () => {
    db.users.push({ ...db.users[2], id: 4, login: "jkowal", firstName: "Jan", lastName: "Kowalski", isActive: false });
    const { user } = renderNewLoanPage();

    await user.click(await screen.findByRole("combobox", { name: "Pracownik" }));
    await screen.findByRole("option", { name: /Wade Worker/ });
    expect(screen.queryByRole("option", { name: /Kowalski/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Wanda/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: /Wade Worker/ }));

    const workerCard = screen.getByRole("region", { name: "Karta pracownika" });
    expect(workerCard).toHaveTextContent("WW");
    expect(workerCard).toHaveTextContent("Pracownik budowlany · konto aktywne");
    await waitFor(() => expect(within(workerCard).getByText("1 dokument")).toBeInTheDocument());
    expect(within(workerCard).getByLabelText("Zaległe zwroty")).toHaveTextContent("1");
    expect(within(workerCard).getByRole("link", { name: "Historia pracownika" })).toHaveAttribute("href", "/history/worker/3");
  });

  it("searches workers by login", async () => {
    const { user } = renderNewLoanPage();

    await pickWorker(user, "work", "Wade Worker");

    expect(screen.getByRole("combobox", { name: "Pracownik" })).toHaveValue("Wade Worker (worker)");
  });

  it("rejects a due date before today", async () => {
    renderNewLoanPage();
    await screen.findByRole("combobox", { name: "Pracownik" });

    setDueDate(getShiftedIsoDate(-1));

    expect(screen.getByText("Termin nie może być wcześniejszy niż dziś")).toHaveClass("text-danger");
    setDueDate(getShiftedIsoDate(0));
    expect(screen.getByText("Termin nie może być wcześniejszy niż dziś")).not.toHaveClass("text-danger");
  });

  it("keeps submit disabled until worker, date and a valid line are set", async () => {
    const { user } = renderNewLoanPage();

    await pickWorker(user, "Wade", "Wade Worker");
    expect(getSubmitButton()).toBeDisabled();
    setDueDate(getShiftedIsoDate(3));
    expect(getSubmitButton()).toBeDisabled();
    await addItem(user, "drill", "Cordless Drill");
    expect(getSubmitButton()).toBeEnabled();
    await user.clear(within(getLineRow("Cordless Drill")).getByRole("textbox", { name: "Ilość: Cordless Drill" }));
    expect(getSubmitButton()).toBeDisabled();
  });

  it("searches stock by code and serial, skipping unavailable items", async () => {
    db.items.push({ ...db.items[0], id: 4, serialNumber: "LT-2025-002" });
    const { user } = renderNewLoanPage();
    const itemSearch = await screen.findByRole("combobox", { name: "Szukaj przedmiotu" });

    await user.type(itemSearch, "LT-2025");
    expect(await screen.findByRole("option", { name: /LT-2025-002/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /LT-2025-001/ })).not.toBeInTheDocument();

    await user.clear(itemSearch);
    await user.type(itemSearch, "mt-0003");
    expect(await screen.findByRole("option", { name: /Work Gloves/ })).toBeInTheDocument();
  });

  it("blocks a quantity above availability, zero and decimals in an integer unit", async () => {
    const { user } = renderNewLoanPage();
    await pickWorker(user, "Wade", "Wade Worker");
    setDueDate(getShiftedIsoDate(3));
    await addItem(user, "drill", "Cordless Drill");
    const qtyInput = within(getLineRow("Cordless Drill")).getByRole("textbox", { name: "Ilość: Cordless Drill" });

    await user.clear(qtyInput);
    await user.type(qtyInput, "4");
    expect(getLineRow("Cordless Drill")).toHaveTextContent("Przekracza dostępną ilość (3)");
    expect(within(getLineRow("Cordless Drill")).getByText("dostępne: 3")).toHaveClass("text-danger");
    expect(getSubmitButton()).toBeDisabled();

    await user.clear(qtyInput);
    await user.type(qtyInput, "1,5");
    expect(getLineRow("Cordless Drill")).toHaveTextContent("Jednostka pcs nie pozwala na ułamki");

    await user.clear(qtyInput);
    await user.type(qtyInput, "0");
    expect(getLineRow("Cordless Drill")).toHaveTextContent("Ilość musi być większa od zera");
  });

  it("locks a serialized item at quantity 1", async () => {
    db.items.push({ ...db.items[0], id: 4, serialNumber: "LT-2025-002" });
    const { user } = renderNewLoanPage();
    await screen.findByRole("combobox", { name: "Szukaj przedmiotu" });

    await addItem(user, "LT-2025-002", "Laptop");
    await addItem(user, "LT-2025-002", "Laptop");

    const qtyInput = within(getLineRow("Laptop")).getByRole("textbox", { name: "Ilość: Laptop" });
    expect(qtyInput).toHaveValue("1");
    expect(qtyInput).toHaveAttribute("readonly");
  });

  it("increments the existing line when the same item is added again", async () => {
    const { user } = renderNewLoanPage();
    await screen.findByRole("combobox", { name: "Szukaj przedmiotu" });

    await addItem(user, "drill", "Cordless Drill");
    await addItem(user, "IT-0002", "Cordless Drill");

    expect(within(getLinesTable()).getAllByText("Cordless Drill")).toHaveLength(1);
    expect(within(getLineRow("Cordless Drill")).getByRole("textbox", { name: "Ilość: Cordless Drill" })).toHaveValue("2");
  });

  it("removes a line", async () => {
    const { user } = renderNewLoanPage();
    await screen.findByRole("combobox", { name: "Szukaj przedmiotu" });
    await addItem(user, "drill", "Cordless Drill");

    await user.click(screen.getByRole("button", { name: "Usuń: Cordless Drill" }));

    expect(screen.queryByRole("table", { name: "Pozycje wypożyczenia" })).not.toBeInTheDocument();
  });

  it("summarizes worker, issuer, dates, status and totals", async () => {
    const { user } = renderNewLoanPage();
    await pickWorker(user, "Wade", "Wade Worker");
    const dueDate = getShiftedIsoDate(3);
    setDueDate(dueDate);
    await addItem(user, "drill", "Cordless Drill");
    await addItem(user, "drill", "Cordless Drill");
    await addItem(user, "gloves", "Work Gloves");

    const summary = screen.getByRole("region", { name: "Podsumowanie" });
    expect(within(summary).getByLabelText("Pracownik")).toHaveTextContent("Wade Worker");
    expect(within(summary).getByLabelText("Wydaje")).toHaveTextContent("Wanda Warehouse");
    expect(within(summary).getByLabelText("Data wydania")).toHaveTextContent(getLocalIsoDate(new Date()).split("-").reverse().join("."));
    expect(within(summary).getByLabelText("Termin zwrotu")).toHaveTextContent(dueDate.split("-").reverse().join("."));
    expect(within(summary).getByLabelText("Status dokumentu")).toHaveTextContent("open");
    expect(within(summary).getByLabelText("Pozycje")).toHaveTextContent("2 · łącznie 3 szt.");
  });

  it("issues the loan, refreshes stock and opens its detail", async () => {
    const { user, queryClient } = renderNewLoanPage();
    await pickWorker(user, "Wade", "Wade Worker");
    setDueDate(getShiftedIsoDate(3));
    await addItem(user, "drill", "Cordless Drill");
    await user.type(screen.getByLabelText("Uwagi do dokumentu"), "Budowa B-04");

    await user.click(getSubmitButton());

    const loanNumber = `WYP/${new Date().getFullYear()}/0003`;
    expect(await screen.findByRole("heading", { name: loanNumber })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(`Wydano ${loanNumber}`);
    expect(db.loans[2]).toMatchObject({ borrowerId: 3, issuedById: 2, remarks: "Budowa B-04" });
    const stockRows = queryClient.getQueryData<StockRow[]>(["stock", "list", { includeInactive: true }]);
    expect(stockRows?.find((stockRow) => stockRow.itemId === 2)?.qtyAvailable).toBe(2);
  });

  it("shows a server availability conflict on its row and refetches stock", async () => {
    const { user } = renderNewLoanPage();
    await pickWorker(user, "Wade", "Wade Worker");
    setDueDate(getShiftedIsoDate(3));
    await addItem(user, "gloves", "Work Gloves");
    await addItem(user, "drill", "Cordless Drill");
    db.items[1].quantity = 1;

    await user.click(getSubmitButton());

    const drillRow = getLineRow("Cordless Drill");
    expect(await within(drillRow).findByText("Niewystarczająca dostępność: Cordless Drill (dostępne: 0)")).toBeInTheDocument();
    await waitFor(() => expect(within(getLineRow("Cordless Drill")).getByText("dostępne: 0")).toBeInTheDocument());
    expect(getLineRow("Work Gloves")).not.toHaveTextContent("Niewystarczająca");
  });
});
