import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../app/router";
import { renderWithProviders } from "../test/render";

// Finds the main sidebar navigation landmark.
async function findSidebar() {
  return screen.findByRole("complementary");
}

describe("Sidebar", () => {
  it("shows the warehouseman panel with its nav groups", async () => {
    renderWithProviders(<AppRoutes />, { route: "/warehouse/dashboard", as: "warehouseman" });
    const sidebar = await findSidebar();

    expect(within(sidebar).getByRole("img", { name: "Magazynownik" })).toBeInTheDocument();
    expect(within(sidebar).getByText("Panel magazyniera")).toBeInTheDocument();
    for (const groupLabel of ["Pulpit", "Magazyn", "Wypożyczenia", "Historia"]) {
      expect(within(sidebar).getByText(groupLabel)).toBeInTheDocument();
    }
    expect(within(sidebar).getByRole("link", { name: "Rejestracja zwrotu" })).toHaveAttribute("href", "/loans/return");
    expect(within(sidebar).queryByText("Lista użytkowników")).not.toBeInTheDocument();
  });

  it("shows only admin groups for an admin", async () => {
    renderWithProviders(<AppRoutes />, { route: "/admin/users", as: "admin" });
    const sidebar = await findSidebar();

    expect(within(sidebar).getByText("Panel administratora")).toBeInTheDocument();
    expect(within(sidebar).getByText("Użytkownicy")).toBeInTheDocument();
    expect(within(sidebar).getByText("Słowniki")).toBeInTheDocument();
    expect(within(sidebar).getByRole("link", { name: "Adresy" })).toBeInTheDocument();
    expect(within(sidebar).queryByText("Magazyn")).not.toBeInTheDocument();
  });

  it("marks the active nav item", async () => {
    renderWithProviders(<AppRoutes />, { route: "/loans/overdue", as: "warehouseman" });
    const sidebar = await findSidebar();

    expect(within(sidebar).getByRole("link", { name: /^Przeterminowane/ })).toHaveAttribute("aria-current", "page");
    expect(within(sidebar).getByRole("link", { name: "Nowe wypożyczenie" })).not.toHaveAttribute("aria-current");
  });

  it("marks the add item entry instead of the catalog when the add query is set", async () => {
    renderWithProviders(<AppRoutes />, { route: "/warehouse/catalog?new=1", as: "warehouseman" });
    const sidebar = await findSidebar();

    expect(within(sidebar).getByRole("link", { name: "Dodaj przedmiot" })).toHaveAttribute("aria-current", "page");
    expect(within(sidebar).getByRole("link", { name: "Katalog przedmiotów" })).not.toHaveAttribute("aria-current");
  });

  it("shows the user's name, initials and Polish role label", async () => {
    renderWithProviders(<AppRoutes />, { route: "/catalog", as: "worker" });
    const sidebar = await findSidebar();

    expect(within(sidebar).getByText("Wade Worker")).toBeInTheDocument();
    expect(within(sidebar).getByText("WW")).toBeInTheDocument();
    expect(within(sidebar).getByText("Pracownik budowlany")).toBeInTheDocument();
  });

  it("logs out to the login page and clears the session", async () => {
    const { user } = renderWithProviders(<AppRoutes />, { route: "/catalog", as: "worker" });
    const sidebar = await findSidebar();

    await user.click(within(sidebar).getByRole("button", { name: "Wyloguj" }));

    expect(await screen.findByRole("heading", { name: "Logowanie" })).toBeInTheDocument();
    expect(screen.queryByText("Sesja wygasła, zaloguj się ponownie")).not.toBeInTheDocument();
    expect(sessionStorage.getItem("magazynownik.token")).toBeNull();
  });

  it("shows the low stock count next to stock alerts", async () => {
    renderWithProviders(<AppRoutes />, { route: "/warehouse/dashboard", as: "warehouseman" });
    const sidebar = await findSidebar();

    const alertsLink = within(sidebar).getByRole("link", { name: /Alerty stanów/ });
    expect(await within(alertsLink).findByLabelText("Liczba alertów: 2")).toHaveTextContent("2");
  });
});
