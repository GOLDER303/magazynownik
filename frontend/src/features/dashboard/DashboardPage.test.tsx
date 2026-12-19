import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { getLocalIsoDate } from "../shared/dateFormat";
import { pinTodayToMidday, restoreClock } from "../../test/dates";
import { renderWithProviders } from "../../test/render";

beforeEach(pinTodayToMidday);
afterEach(restoreClock);

// Value shown in a stat card.
function getStatValue(label: string): string {
  return within(screen.getByRole("region", { name: label })).getByText(/^\d+$/).textContent ?? "";
}

describe("DashboardPage", () => {
  it("shows stat cards matching the list pages", async () => {
    db.loans[1].issuedAt = `${getLocalIsoDate(new Date())}T08:00:00`;
    renderWithProviders(<AppRoutes />, { route: "/warehouse/dashboard", as: "warehouseman" });

    await waitFor(() => expect(getStatValue("Wydane dziś (dokumenty)")).toBe("1"));
    expect(getStatValue("Aktywne wypożyczenia")).toBe("2");
    expect(getStatValue("Przeterminowane")).toBe("2");
    expect(getStatValue("Poniżej stanu min.")).toBe("2");
  });

  it("counts a loan issued just after local midnight as issued today", async () => {
    db.loans[1].issuedAt = new Date(2026, 11, 18, 0, 30).toISOString();
    renderWithProviders(<AppRoutes />, { route: "/warehouse/dashboard", as: "warehouseman" });

    await waitFor(() => expect(getStatValue("Wydane dziś (dokumenty)")).toBe("1"));
    expect(screen.getByText("Liczba wypożyczeń wystawionych dziś, nie sztuk sprzętu")).toBeInTheDocument();
  });

  it("lists top overdue loans and low stock models with links to their pages", async () => {
    renderWithProviders(<AppRoutes />, { route: "/warehouse/dashboard", as: "warehouseman" });

    const overdueSection = await screen.findByRole("region", { name: "Najbardziej przeterminowane" });
    expect(await within(overdueSection).findByRole("link", { name: /WYP\/2026\/0001/ })).toHaveAttribute("href", "/loans/1");
    expect(within(overdueSection).getByRole("link", { name: "Zobacz wszystkie" })).toHaveAttribute("href", "/loans/overdue");
    const lowStockSection = screen.getByRole("region", { name: "Niski stan" });
    expect(await within(lowStockSection).findByText("Laptop")).toBeInTheDocument();
    expect(within(lowStockSection).getByRole("link", { name: "Zobacz wszystkie" })).toHaveAttribute("href", "/warehouse/alerts");
  });

  it("offers quick links to a new loan and a return", async () => {
    renderWithProviders(<AppRoutes />, { route: "/warehouse/dashboard", as: "warehouseman" });

    const quickLinks = await screen.findByRole("region", { name: "Szybkie akcje" });
    expect(within(quickLinks).getByRole("link", { name: "Nowe wypożyczenie" })).toHaveAttribute("href", "/loans/new");
    expect(within(quickLinks).getByRole("link", { name: "Rejestracja zwrotu" })).toHaveAttribute("href", "/loans/return");
  });

  it("limits the lists to five rows", async () => {
    for (let loanId = 10; loanId < 18; loanId += 1) {
      db.loans.push({ ...db.loans[0], id: loanId, status: "open" });
    }
    renderWithProviders(<AppRoutes />, { route: "/warehouse/dashboard", as: "warehouseman" });

    const overdueSection = await screen.findByRole("region", { name: "Najbardziej przeterminowane" });
    await waitFor(() => expect(within(overdueSection).getAllByRole("listitem")).toHaveLength(5));
    expect(getStatValue("Przeterminowane")).toBe("10");
  });
});
