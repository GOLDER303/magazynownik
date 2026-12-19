import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { applyDemoSeed } from "../../mocks/demoSeed";
import { getShiftedIsoDate, pinTodayToMidday, restoreClock } from "../../test/dates";
import { formatDate } from "../shared/dateFormat";
import { renderWithProviders } from "../../test/render";

beforeEach(() => {
  pinTodayToMidday();
  applyDemoSeed(db, new Date());
});
afterEach(restoreClock);

// Opens the worker catalog as worker.
function renderCatalog() {
  return renderWithProviders(<AppRoutes />, { route: "/catalog", as: "worker" });
}

// Model cards currently shown.
function getModelCards(): HTMLElement[] {
  return screen.queryAllByRole("article");
}

describe("WorkerCatalogPage", () => {
  it("shows tools aggregated per model with availability and status pills", async () => {
    renderCatalog();

    const drillCard = (await screen.findByText("Wiertarka udarowa Bosch GSB 18V")).closest("article") as HTMLElement;
    expect(drillCard).toHaveTextContent("Elektronarzędzia");
    expect(drillCard).toHaveTextContent("Dostępne 1 pcs");
    expect(within(drillCard).getByText("Dostępny")).toBeInTheDocument();
    const grinderCard = screen.getByText("Szlifierka kątowa Makita GA9020").closest("article") as HTMLElement;
    expect(within(grinderCard).getByText("Wypożyczony")).toBeInTheDocument();
    expect(screen.queryByText("Wkręty do drewna 4×50 mm")).not.toBeInTheDocument();
  });

  it("switches to materials", async () => {
    const { user } = renderCatalog();

    await user.click(await screen.findByRole("tab", { name: "Materiały" }));

    expect(await screen.findByText("Wkręty do drewna 4×50 mm")).toBeInTheDocument();
    expect(screen.queryByText("Wiertarka udarowa Bosch GSB 18V")).not.toBeInTheDocument();
  });

  it("filters by search text and only available, and sorts by name", async () => {
    const { user } = renderCatalog();
    await screen.findByText("Wiertarka udarowa Bosch GSB 18V");

    await user.type(screen.getByRole("searchbox", { name: "Szukaj sprzętu" }), "szlif");
    expect(getModelCards()).toHaveLength(1);
    await user.clear(screen.getByRole("searchbox", { name: "Szukaj sprzętu" }));
    await user.click(screen.getByRole("checkbox", { name: "Tylko dostępne" }));
    expect(screen.queryByText("Szlifierka kątowa Makita GA9020")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Sortowanie"), "name");
    const names = getModelCards().map((card) => within(card).getByRole("heading").textContent);
    expect(names).toEqual([...names].sort((left, right) => left.localeCompare(right, "pl")));
  });

  it("has no action buttons in the cards", async () => {
    renderCatalog();
    await screen.findByText("Wiertarka udarowa Bosch GSB 18V");

    getModelCards().forEach((card) => expect(within(card).queryByRole("button")).not.toBeInTheDocument());
    expect(screen.queryByRole("button", { name: /wypożycz|dodaj|edytuj/i })).not.toBeInTheDocument();
  });

  it("warns about an overdue loan", async () => {
    db.loans[3].dueDate = getShiftedIsoDate(30);
    renderCatalog();

    expect(await screen.findByRole("alert", { name: "Przeterminowane wypożyczenia" })).toHaveTextContent(
      "Masz 1 przeterminowane wypożyczenie WYP/2026/0001 z terminem zwrotu 12.01.2026. Zgłoś się do magazynu.",
    );
  });

  it("lists several overdue loans in one banner", async () => {
    renderCatalog();

    expect(await screen.findByRole("alert", { name: "Przeterminowane wypożyczenia" })).toHaveTextContent(`Masz 2 przeterminowane wypożyczenia: WYP/2026/0004 (termin ${formatDate(getShiftedIsoDate(-4))}), WYP/2026/0001 (termin 12.01.2026)`);
  });

  it("shows no warning when nothing is overdue", async () => {
    db.loans[0].dueDate = getShiftedIsoDate(30);
    db.loans[3].dueDate = getShiftedIsoDate(30);
    renderCatalog();
    await screen.findByText("Wiertarka udarowa Bosch GSB 18V");

    await waitFor(() => expect(screen.queryByRole("alert", { name: "Przeterminowane wypożyczenia" })).not.toBeInTheDocument());
  });
});
