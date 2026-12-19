import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { renderWithProviders } from "../../test/render";

describe("WorkerHistoryPage", () => {
  it("asks to pick a worker when none is chosen", async () => {
    renderWithProviders(<AppRoutes />, { route: "/history/worker", as: "warehouseman" });

    expect(await screen.findByText("Wybierz pracownika")).toBeInTheDocument();
  });

  it("loads the picked worker's card, loans of any status and operations", async () => {
    db.loans.push({ ...db.loans[0], id: 5, status: "cancelled", settledAt: null });
    renderWithProviders(<AppRoutes />, { route: "/history/worker/3", as: "warehouseman" });

    const card = await screen.findByRole("region", { name: "Karta pracownika" });
    expect(card).toHaveTextContent("Wade Worker");
    const loansTable = await screen.findByRole("table", { name: "Wypożyczenia pracownika" });
    await waitFor(() => expect(within(loansTable).getAllByRole("row")).toHaveLength(3));
    expect(within(loansTable).getByText("Anulowane")).toBeInTheDocument();
    expect(within(loansTable).getByRole("link", { name: "WYP/2026/0001" })).toHaveAttribute("href", "/loans/1");
    const operationsTable = await screen.findByRole("table", { name: "Operacje pracownika" });
    expect(await within(operationsTable).findByText("Zwrot")).toBeInTheDocument();
  });

  it("lists inactive workers in the picker and opens their history", async () => {
    db.users[2].isActive = false;
    const { user } = renderWithProviders(<AppRoutes />, { route: "/history/worker", as: "warehouseman" });

    await user.click(await screen.findByRole("combobox", { name: "Pracownik" }));
    await user.click(await screen.findByRole("option", { name: /Wade Worker/ }));

    expect(await screen.findByRole("region", { name: "Karta pracownika" })).toHaveTextContent("konto nieaktywne");
  });
});
