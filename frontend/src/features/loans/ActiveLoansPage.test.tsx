import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { getShiftedIsoDate, pinTodayToMidday, restoreClock } from "../../test/dates";
import { renderWithProviders } from "../../test/render";

// Opens the active loans list as warehouseman.
function renderActiveLoansPage() {
  return renderWithProviders(<AppRoutes />, { route: "/loans/active", as: "warehouseman" });
}

// Finds the loans table once its rows are loaded.
async function findLoansTable() {
  const loansTable = await screen.findByRole("table", { name: "Aktywne wypożyczenia" });
  await within(loansTable).findByText("WYP/2026/0001");
  return loansTable;
}

// Loan numbers of the visible rows in order.
function getShownNumbers(loansTable: HTMLElement): string[] {
  return within(loansTable)
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent ?? "");
}

// Table row of the loan number.
function getRowByNumber(loansTable: HTMLElement, loanNumber: string): HTMLElement {
  return within(loansTable).getByText(loanNumber).closest("tr") as HTMLElement;
}

beforeEach(() => {
  pinTodayToMidday();
  db.loans[0].dueDate = getShiftedIsoDate(2);
  db.loans[1].dueDate = getShiftedIsoDate(5);
  db.loans.push(
    { ...db.loans[1], id: 3, dueDate: getShiftedIsoDate(-3), issuedAt: "2026-02-01T10:00:00" },
    { ...db.loans[1], id: 4, status: "cancelled" },
    { ...db.loans[1], id: 5, status: "settled" },
  );
  db.loanLines.push({ id: 3, loanId: 3, itemId: 3, qtyIssued: 1 });
});

afterEach(restoreClock);

describe("ActiveLoansPage", () => {
  it("lists open and partially returned loans with worker, dates, positions and status", async () => {
    renderActiveLoansPage();
    const loansTable = await findLoansTable();

    expect(getShownNumbers(loansTable)).toEqual(["WYP/2026/0003", "WYP/2026/0002", "WYP/2026/0001"]);
    const partialRow = getRowByNumber(loansTable, "WYP/2026/0001");
    expect(partialRow).toHaveTextContent("Wade Worker");
    expect(partialRow).toHaveTextContent("05.01.2026");
    expect(partialRow).toHaveTextContent(getShiftedIsoDate(2).split("-").reverse().join("."));
    expect(partialRow).toHaveTextContent("1/1");
    expect(within(partialRow).getByText("Częściowo zwrócone")).toBeInTheDocument();
    expect(within(getRowByNumber(loansTable, "WYP/2026/0002")).getByText("Otwarte")).toBeInTheDocument();
    expect(within(getRowByNumber(loansTable, "WYP/2026/0003")).getByText("Przeterminowane")).toBeInTheDocument();
    expect(getRowByNumber(loansTable, "WYP/2026/0003")).toHaveTextContent("0/1");
  });

  it("filters by worker or document and by status", async () => {
    const { user } = renderActiveLoansPage();
    const loansTable = await findLoansTable();
    const searchInput = screen.getByRole("searchbox", { name: "Szukaj wypożyczeń" });

    await user.type(searchInput, "wanda");
    expect(getShownNumbers(loansTable)).toEqual(["WYP/2026/0003", "WYP/2026/0002"]);
    await user.clear(searchInput);
    await user.type(searchInput, "0001");
    expect(getShownNumbers(loansTable)).toEqual(["WYP/2026/0001"]);
    await user.clear(searchInput);

    await user.selectOptions(screen.getByRole("combobox", { name: "Filtr statusu" }), "Przeterminowane");
    expect(getShownNumbers(loansTable)).toEqual(["WYP/2026/0003"]);
  });

  it("links each row to the return page with the loan preselected", async () => {
    renderActiveLoansPage();
    const loansTable = await findLoansTable();

    expect(within(getRowByNumber(loansTable, "WYP/2026/0002")).getByRole("link", { name: "Przyjmij zwrot" })).toHaveAttribute(
      "href",
      "/loans/return?loanId=2",
    );
  });

  it("opens the loan detail on row click", async () => {
    const { user } = renderActiveLoansPage();
    const loansTable = await findLoansTable();

    await user.click(within(getRowByNumber(loansTable, "WYP/2026/0002")).getByText("Wanda Warehouse"));

    expect(await screen.findByRole("heading", { name: "WYP/2026/0002" })).toBeInTheDocument();
  });

  it("shows the active loan count next to the nav entry", async () => {
    renderActiveLoansPage();
    const sidebar = await screen.findByRole("complementary");

    const activeLoansLink = within(sidebar).getByRole("link", { name: /Aktywne wypożyczenia/ });
    await waitFor(() => expect(within(activeLoansLink).getByLabelText("Liczba aktywnych wypożyczeń: 3")).toHaveTextContent("3"));
  });
});
