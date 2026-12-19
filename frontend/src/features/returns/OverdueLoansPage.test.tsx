import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { getShiftedIsoDate, pinTodayToMidday, restoreClock } from "../../test/dates";
import { renderWithProviders } from "../../test/render";

// Opens the overdue loans list as warehouseman.
function renderOverdueLoansPage() {
  return renderWithProviders(<AppRoutes />, { route: "/loans/overdue", as: "warehouseman" });
}

beforeEach(() => {
  pinTodayToMidday();
  db.loans[0].dueDate = getShiftedIsoDate(-4);
  db.loans[1].dueDate = getShiftedIsoDate(0);
});
afterEach(restoreClock);

describe("OverdueLoansPage", () => {
  it("lists overdue loans with contact, due date, days overdue and open lines", async () => {
    renderOverdueLoansPage();

    const overdueTable = await screen.findByRole("table", { name: "Przeterminowane wypożyczenia" });
    const loanRow = (await within(overdueTable).findByText("WYP/2026/0001")).closest("tr") as HTMLElement;
    expect(within(loanRow).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "WYP/2026/0001",
      "Wade Worker",
      "+49100100102",
      "14.12.2026",
      "4 dni",
      "1",
      "Przyjmij zwrot",
    ]);
    expect(within(overdueTable).queryByText("WYP/2026/0002")).not.toBeInTheDocument();
  });

  it("opens the return page with the loan preselected", async () => {
    const { user } = renderOverdueLoansPage();

    await user.click(await screen.findByRole("link", { name: "Przyjmij zwrot" }));

    expect(await screen.findByRole("region", { name: "Wybrane wypożyczenie" })).toHaveTextContent("WYP/2026/0001");
  });

  it("shows an empty state when nothing is overdue", async () => {
    db.loans[0].dueDate = null;
    renderOverdueLoansPage();

    expect(await screen.findByText("Brak przeterminowanych wypożyczeń")).toBeInTheDocument();
  });

  it("shows the overdue count next to the nav entry", async () => {
    renderOverdueLoansPage();
    const sidebar = await screen.findByRole("complementary");

    const overdueLink = within(sidebar).getByRole("link", { name: /Przeterminowane/ });
    await waitFor(() => expect(within(overdueLink).getByLabelText("Liczba przeterminowanych wypożyczeń: 1")).toHaveTextContent("1"));
  });
});
