import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { pinTodayToMidday, restoreClock } from "../../test/dates";
import { renderWithProviders } from "../../test/render";

beforeEach(pinTodayToMidday);
afterEach(restoreClock);

// Opens the worker's loans.
function renderMyLoans() {
  return renderWithProviders(<AppRoutes />, { route: "/my-loans", as: "worker" });
}

describe("MyLoansPage", () => {
  it("lists active loans of the worker with summary, dates and status", async () => {
    renderMyLoans();

    const loansTable = await screen.findByRole("table", { name: "Moje wypożyczenia" });
    const loanRow = (await within(loansTable).findByText("WYP/2026/0001")).closest("tr") as HTMLElement;
    expect(within(loanRow).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "",
      "WYP/2026/0001",
      "Cordless Drill ×2 pcs",
      "05.01.2026",
      "12.01.2026",
      "Przeterminowane",
    ]);
    expect(screen.queryByText("WYP/2026/0002")).not.toBeInTheDocument();
  });

  it("shows only the caller's loans, never another worker's", async () => {
    db.users.push({ ...db.users[2], id: 9, login: "other", firstName: "Olga" });
    db.loans.push({ ...db.loans[0], id: 7, borrowerId: 9 });
    renderMyLoans();

    await screen.findByText("WYP/2026/0001");
    expect(screen.queryByText("WYP/2026/0007")).not.toBeInTheDocument();
  });

  it("moves settled and cancelled loans to the history tab", async () => {
    db.loans.push({ ...db.loans[0], id: 8, status: "settled", settledAt: "2026-01-10T10:00:00" });
    db.loans.push({ ...db.loans[0], id: 9, status: "cancelled" });
    const { user } = renderMyLoans();
    await screen.findByText("WYP/2026/0001");
    expect(screen.queryByText("WYP/2026/0008")).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Historia" }));

    expect(await screen.findByText("WYP/2026/0008")).toBeInTheDocument();
    expect(screen.getByText("WYP/2026/0009")).toBeInTheDocument();
    expect(screen.getByText("Rozliczone")).toBeInTheDocument();
    expect(screen.getByText("Anulowane")).toBeInTheDocument();
    expect(screen.queryByText("WYP/2026/0001")).not.toBeInTheDocument();
  });

  it("expands a row to its lines and offers no actions", async () => {
    const { user } = renderMyLoans();
    await screen.findByText("WYP/2026/0001");

    await user.click(screen.getByRole("button", { name: "Pokaż pozycje WYP/2026/0001" }));

    const linesTable = await screen.findByRole("table", { name: "Pozycje WYP/2026/0001" });
    expect(within(linesTable).getByText("Cordless Drill")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /zwrot|anuluj|edytuj/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Przyjmij zwrot" })).not.toBeInTheDocument();
  });

  it("shows an empty state without active loans", async () => {
    db.loans.splice(0, db.loans.length);
    renderMyLoans();

    expect(await screen.findByText("Brak wypożyczeń")).toBeInTheDocument();
  });
});
