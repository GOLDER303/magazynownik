import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { renderWithProviders } from "../../test/render";

describe("AlertsPage", () => {
  it("lists models below their minimum with unit, minimum, available and missing quantity", async () => {
    renderWithProviders(<AppRoutes />, { route: "/warehouse/alerts", as: "warehouseman" });

    const alertsTable = await screen.findByRole("table", { name: "Alerty stanów" });
    const glovesRow = (await within(alertsTable).findByText("Work Gloves")).closest("tr") as HTMLElement;
    expect(within(glovesRow).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["Work Gloves", "Safety Supplies", "box", "5", "3", "2"]);
    expect(within(alertsTable).getByText("Laptop")).toBeInTheDocument();
    expect(within(alertsTable).queryByText("Cordless Drill")).not.toBeInTheDocument();
  });

  it("shows an empty state when nothing is low", async () => {
    db.itemModels.forEach((itemModel) => {
      itemModel.minQuantity = null;
    });
    renderWithProviders(<AppRoutes />, { route: "/warehouse/alerts", as: "warehouseman" });

    expect(await screen.findByText("Wszystkie modele powyżej stanu minimalnego")).toBeInTheDocument();
  });
});
