import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { renderWithProviders } from "../../test/render";

// Opens the operations history as warehouseman.
function renderOperationsPage() {
  return renderWithProviders(<AppRoutes />, { route: "/history/operations", as: "warehouseman" });
}

// Number of body rows in the current operations table.
function getOperationRowCount(): number {
  const operationsTable = screen.queryByRole("table", { name: "Operacje magazynowe" });
  return operationsTable ? within(operationsTable).getAllByRole("row").length - 1 : -1;
}

describe("OperationsPage", () => {
  it("lists issues and returns newest first with type pill, document link, condition and people", async () => {
    renderOperationsPage();

    const operationsTable = await screen.findByRole("table", { name: "Operacje magazynowe" });
    await within(operationsTable).findByText("Zwrot");
    const bodyRows = within(operationsTable).getAllByRole("row").slice(1);
    expect(bodyRows).toHaveLength(3);
    expect(bodyRows[0]).toHaveTextContent("14.01.2026");
    const returnRow = bodyRows.find((row) => row.textContent?.includes("Zwrot")) as HTMLElement;
    expect(within(returnRow).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "13.01.2026",
      "Zwrot",
      "WYP/2026/0001",
      "Cordless DrillIT-0002",
      "1 pcs",
      "Sprawny",
      "Wanda Warehouse",
      "Wade Worker",
    ]);
    expect(within(returnRow).getByRole("link", { name: "WYP/2026/0001" })).toHaveAttribute("href", "/loans/1");
  });

  it("filters by type", async () => {
    const { user } = renderOperationsPage();
    await waitFor(() => expect(getOperationRowCount()).toBe(3));

    await user.selectOptions(screen.getByLabelText("Typ"), "return");

    await waitFor(() => expect(getOperationRowCount()).toBe(1));
    expect(screen.queryByText("Wydanie", { selector: "span" })).not.toBeInTheDocument();
  });

  it("filters by worker and performer", async () => {
    const { user } = renderOperationsPage();
    await waitFor(() => expect(getOperationRowCount()).toBe(3));

    await user.selectOptions(await screen.findByLabelText("Pracownik"), "Wade Worker");
    await waitFor(() => expect(getOperationRowCount()).toBe(2));
    await user.selectOptions(await screen.findByLabelText("Wykonał"), "Wanda Warehouse");

    await waitFor(() => expect(getOperationRowCount()).toBe(1));
  });

  it("filters by date range", async () => {
    const { user } = renderOperationsPage();
    await waitFor(() => expect(getOperationRowCount()).toBe(3));

    await user.type(screen.getByLabelText("Data od"), "2026-01-13");
    await user.type(screen.getByLabelText("Data do"), "2026-01-13");

    await waitFor(() => expect(getOperationRowCount()).toBe(1));
    expect(screen.getByText("13.01.2026")).toBeInTheDocument();
  });
});
