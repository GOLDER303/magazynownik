import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { getAvailableQty } from "../../mocks/stockRules";
import { renderWithProviders } from "../../test/render";

// Opens one loan's detail as warehouseman.
function renderLoanDetail(loanId: number) {
  return renderWithProviders(<AppRoutes />, { route: `/loans/${loanId}`, as: "warehouseman" });
}

// Header field of the loan with the given label.
function getHeaderField(label: string) {
  return within(screen.getByRole("region", { name: "Dane dokumentu" })).getByLabelText(label);
}

describe("LoanDetailPage", () => {
  it("shows the document header with derived status, people, dates and remarks", async () => {
    renderLoanDetail(1);

    expect(await screen.findByRole("heading", { name: "WYP/2026/0001" })).toBeInTheDocument();
    expect(within(screen.getByRole("main")).getByText("Przeterminowane")).toBeInTheDocument();
    expect(getHeaderField("Pracownik")).toHaveTextContent("Wade Worker");
    expect(getHeaderField("Wydał")).toHaveTextContent("Alex Administrator");
    expect(getHeaderField("Data wydania")).toHaveTextContent("05.01.2026");
    expect(getHeaderField("Termin zwrotu")).toHaveTextContent("12.01.2026");
    expect(getHeaderField("Uwagi")).toHaveTextContent("Partially returned drill loan");
  });

  it("lists lines with issued, returned and outstanding quantities", async () => {
    renderLoanDetail(1);

    const linesTable = await screen.findByRole("table", { name: "Pozycje dokumentu" });
    const drillRow = within(linesTable).getByText("Cordless Drill").closest("tr") as HTMLElement;
    const drillCells = within(drillRow).getAllByRole("cell").map((cell) => cell.textContent);
    expect(drillCells).toEqual(["Cordless Drill", "IT-0002", "—", "pcs", "2", "1", "1"]);
  });

  it("lists earlier returns, or an empty state", async () => {
    renderLoanDetail(1);
    const returnsTable = await screen.findByRole("table", { name: "Historia zwrotów" });
    expect(returnsTable).toHaveTextContent("Cordless Drill");
    expect(returnsTable).toHaveTextContent("Returned one drill in good condition");
  });

  it("shows an empty returns history for a loan without returns", async () => {
    renderLoanDetail(2);
    expect(await screen.findByText("Brak zwrotów")).toBeInTheDocument();
  });

  it("links to the return page and hides cancel once something was returned", async () => {
    renderLoanDetail(1);

    expect(await screen.findByRole("link", { name: "Przyjmij zwrot" })).toHaveAttribute("href", "/loans/return?loanId=1");
    expect(screen.queryByRole("button", { name: "Anuluj wypożyczenie" })).not.toBeInTheDocument();
  });

  it("cancels an open loan after confirmation and releases its items", async () => {
    const { user } = renderLoanDetail(2);

    await user.click(await screen.findByRole("button", { name: "Anuluj wypożyczenie" }));
    const confirmDialog = screen.getByRole("dialog", { name: "Anulować wypożyczenie?" });
    await user.click(within(confirmDialog).getByRole("button", { name: "Anuluj wypożyczenie" }));

    expect(await screen.findByText("Anulowane")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("status")).toHaveTextContent("Anulowano WYP/2026/0002");
    expect(screen.queryByRole("button", { name: "Anuluj wypożyczenie" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Przyjmij zwrot" })).not.toBeInTheDocument();
    expect(getAvailableQty(db, 1)).toBe(1);
  });

  it("shows a not found error for an unknown loan", async () => {
    renderLoanDetail(99);
    expect(await screen.findByRole("alert")).toHaveTextContent("Nie znaleziono wypożyczenia");
  });
});
