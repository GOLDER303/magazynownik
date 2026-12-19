import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { server } from "../../mocks/server";
import { getAvailableQty } from "../../mocks/stockRules";
import { pinTodayToMidday, restoreClock } from "../../test/dates";
import { renderWithProviders } from "../../test/render";

// Shows the current address search for assertions.
function LocationProbe() {
  return <output aria-label="Adres">{useLocation().search}</output>;
}

// Opens the return page as warehouseman, optionally with a loan preselected.
function renderReturnPage(loanId?: number) {
  return renderWithProviders(
    <>
      <AppRoutes />
      <LocationProbe />
    </>,
    { route: loanId ? `/loans/return?loanId=${loanId}` : "/loans/return", as: "warehouseman" },
  );
}

// Header field of the selected loan with the given label.
function getHeaderField(label: string) {
  return within(screen.getByRole("region", { name: "Wybrane wypożyczenie" })).getByLabelText(label);
}

// Row of the lines table showing the model.
function getLineRow(modelName: string): HTMLElement {
  return within(screen.getByRole("table", { name: "Pozycje do rozliczenia" })).getByText(modelName).closest("tr") as HTMLElement;
}

// Submit button of the summary panel.
function getPanelSubmitButton(lineCount: number) {
  return screen.getByRole("button", { name: `Zatwierdź zwrot (${lineCount} poz.)` });
}

beforeEach(pinTodayToMidday);
afterEach(restoreClock);

describe("ReturnPage", () => {
  it("preselects the loan from the address and shows its header with days overdue", async () => {
    renderReturnPage(1);

    expect(await screen.findByRole("region", { name: "Wybrane wypożyczenie" })).toBeInTheDocument();
    expect(getHeaderField("Dokument")).toHaveTextContent("WYP/2026/0001");
    expect(getHeaderField("Pracownik")).toHaveTextContent("Wade Worker");
    expect(getHeaderField("Data wydania")).toHaveTextContent("05.01.2026");
    expect(getHeaderField("Termin zwrotu")).toHaveTextContent("12.01.2026 (340 dni po terminie)");
    expect(within(screen.getByRole("region", { name: "Wybrane wypożyczenie" })).getByText("Przeterminowane")).toBeInTheDocument();
  });

  it("finds a loan by its document number", async () => {
    const { user } = renderReturnPage();

    await user.type(await screen.findByLabelText("Numer dokumentu"), "WYP/2026/0002");

    expect(await screen.findByRole("region", { name: "Wybrane wypożyczenie" })).toBeInTheDocument();
    expect(getHeaderField("Dokument")).toHaveTextContent("WYP/2026/0002");
  });

  it("finds a loan by an item serial number", async () => {
    const { user } = renderReturnPage();

    await user.type(await screen.findByLabelText("Identyfikator przedmiotu"), "LT-2025");

    expect(await screen.findByRole("region", { name: "Wybrane wypożyczenie" })).toBeInTheDocument();
    expect(getHeaderField("Dokument")).toHaveTextContent("WYP/2026/0002");
  });

  it("finds a loan by worker", async () => {
    const { user } = renderReturnPage();

    await screen.findByRole("option", { name: "Wade Worker" });
    await user.selectOptions(screen.getByLabelText("Pracownik"), "Wade Worker");

    expect(await screen.findByRole("region", { name: "Wybrane wypożyczenie" })).toBeInTheDocument();
    expect(getHeaderField("Dokument")).toHaveTextContent("WYP/2026/0001");
  });

  it("lists several matches to pick from", async () => {
    const { user } = renderReturnPage();

    await user.type(await screen.findByLabelText("Numer dokumentu"), "WYP/2026");
    await user.click(await screen.findByRole("button", { name: "Wybierz WYP/2026/0002" }));

    expect(await screen.findByRole("region", { name: "Wybrane wypożyczenie" })).toBeInTheDocument();
    expect(getHeaderField("Dokument")).toHaveTextContent("WYP/2026/0002");
  });

  it("says when no open loan matches", async () => {
    const { user } = renderReturnPage();

    await user.type(await screen.findByLabelText("Identyfikator przedmiotu"), "nic-takiego");

    expect(await screen.findByText("Nie znaleziono otwartego wypożyczenia")).toBeInTheDocument();
  });

  it("validates the quantity against the outstanding and shows the result and predicted status", async () => {
    db.loanLines[0].qtyIssued = 3;
    const { user } = renderReturnPage(1);

    const qtyInput = await screen.findByLabelText("Zwracana ilość: Cordless Drill");
    const drillRow = getLineRow("Cordless Drill");
    expect(within(drillRow).getAllByRole("cell").map((cell) => cell.textContent).slice(1, 3)).toEqual(["3 pcs", "2 pcs"]);
    expect(within(drillRow).getByText("—")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Zatwierdź zwrot" })).toBeDisabled();

    await user.clear(qtyInput);
    await user.type(qtyInput, "3");
    expect(within(drillRow).getByText("Maksymalnie 2 (pozostało)")).toBeInTheDocument();
    expect(getPanelSubmitButton(1)).toBeDisabled();

    await user.clear(qtyInput);
    await user.type(qtyInput, "1,5");
    expect(within(drillRow).getByText("Jednostka pcs nie pozwala na ułamki")).toBeInTheDocument();

    await user.clear(qtyInput);
    await user.type(qtyInput, "1");
    expect(within(drillRow).getByText("Do przyjęcia")).toBeInTheDocument();
    expect(screen.getByLabelText("Nowy status dokumentu")).toHaveTextContent("Częściowo zwrócone");
    expect(getPanelSubmitButton(1)).toBeEnabled();

    await user.clear(qtyInput);
    await user.type(qtyInput, "2");
    expect(screen.getByLabelText("Nowy status dokumentu")).toHaveTextContent("Rozliczone");
  });

  it("requires a defect description for a damaged or lost line", async () => {
    const { user } = renderReturnPage(1);

    const qtyInput = await screen.findByLabelText("Zwracana ilość: Cordless Drill");
    await user.clear(qtyInput);
    await user.type(qtyInput, "1");
    expect(screen.queryByRole("region", { name: "Protokół usterki" })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Stan techniczny: Cordless Drill"), "damaged");
    expect(within(getLineRow("Cordless Drill")).getByText("Do serwisu")).toBeInTheDocument();
    const protocolPanel = screen.getByRole("region", { name: "Protokół usterki" });
    expect(within(protocolPanel).getByText("Opisz usterkę")).toBeInTheDocument();
    expect(getPanelSubmitButton(1)).toBeDisabled();

    await user.selectOptions(screen.getByLabelText("Stan techniczny: Cordless Drill"), "lost");
    expect(within(getLineRow("Cordless Drill")).getByText("Strata")).toBeInTheDocument();

    await user.type(within(protocolPanel).getByLabelText("Opis usterki: Cordless Drill"), "Zgubiona na budowie");
    expect(getPanelSubmitButton(1)).toBeEnabled();
  });

  it("shows consumable lines as not returnable", async () => {
    db.loanLines.push({ id: 3, loanId: 1, itemId: 3, qtyIssued: 1 });
    renderReturnPage(1);

    await screen.findByLabelText("Zwracana ilość: Cordless Drill");
    expect(within(getLineRow("Work Gloves")).getByText("Materiał zużywalny — bez zwrotu")).toBeInTheDocument();
    expect(screen.queryByLabelText("Zwracana ilość: Work Gloves")).not.toBeInTheDocument();
  });

  it("submits only returned lines, then updates earlier returns, stock and shows the settled message", async () => {
    db.loanLines.push({ id: 3, loanId: 2, itemId: 2, qtyIssued: 1 });
    db.loans[1].dueDate = "2026-12-30";
    const { user } = renderReturnPage(2);

    const laptopQty = await screen.findByLabelText("Zwracana ilość: Laptop");
    await user.clear(laptopQty);
    await user.type(laptopQty, "1");
    await user.click(getPanelSubmitButton(1));

    expect(await screen.findByText("Przyjęto zwrot WYP/2026/0002")).toBeInTheDocument();
    expect(db.loanReturns.map((loanReturn) => loanReturn.loanLineId)).toEqual([1, 2]);
    await waitFor(() =>
      expect(within(screen.getByRole("table", { name: "Wcześniejsze zwroty" })).getByText("Laptop")).toBeInTheDocument(),
    );
    expect(screen.getByLabelText("Zwracana ilość: Cordless Drill")).toHaveValue("0");
    expect(screen.getByLabelText("Status dokumentu")).toHaveTextContent("Częściowo zwrócone");
    expect(getAvailableQty(db, 1)).toBe(1);

    const drillQty = screen.getByLabelText("Zwracana ilość: Cordless Drill");
    await user.clear(drillQty);
    await user.type(drillQty, "1");
    await user.click(screen.getByRole("button", { name: "Zatwierdź zwrot" }));

    expect(await screen.findByText("Dokument rozliczony")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Przejdź do dokumentu" })).toHaveAttribute("href", "/loans/2");
    expect(db.loans[1]).toMatchObject({ status: "settled" });
  });

  it("shows a cancelled loan read-only with a banner and no way to submit", async () => {
    db.loans[1].status = "cancelled";
    renderReturnPage(2);

    expect(await screen.findByText("Dokument anulowany")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Przejdź do dokumentu" })).toHaveAttribute("href", "/loans/2");
    expect(screen.queryByLabelText("Zwracana ilość: Laptop")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Stan techniczny: Laptop")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Zatwierdź zwrot" })).toBeDisabled();
  });

  it("keeps the submit error visible after the loan stops being returnable", async () => {
    const { user } = renderReturnPage(2);
    const laptopQty = await screen.findByLabelText("Zwracana ilość: Laptop");
    await user.clear(laptopQty);
    await user.type(laptopQty, "1");
    db.loans[1].status = "cancelled";

    await user.click(getPanelSubmitButton(1));

    expect(await screen.findByText("Dokument anulowany")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Podsumowanie zwrotu" })).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Dokument jest już rozliczony lub anulowany");
  });

  it("drops the preselected loan when the search changes so another match can be picked", async () => {
    db.loanLines.push({ id: 3, loanId: 3, itemId: 2, qtyIssued: 1 });
    db.loans.push({ ...db.loans[0], id: 3, issuedAt: "2026-02-01T10:00:00", status: "open" });
    const { user } = renderReturnPage(1);
    await screen.findByRole("region", { name: "Wybrane wypożyczenie" });

    await screen.findByRole("option", { name: "Wade Worker" });
    await user.selectOptions(screen.getByRole("combobox", { name: "Pracownik" }), "Wade Worker");

    expect(await screen.findByRole("button", { name: "Wybierz WYP/2026/0003" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Wybierz WYP/2026/0001" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Wybrane wypożyczenie" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Wybierz WYP/2026/0003" }));

    await waitFor(() => expect(getHeaderField("Dokument")).toHaveTextContent("WYP/2026/0003"));
    expect(screen.getByLabelText("Adres")).toHaveTextContent("?loanId=3");
  });

  it("puts a single auto-selected match into the address", async () => {
    const { user } = renderReturnPage();

    await user.type(await screen.findByLabelText("Numer dokumentu"), "WYP/2026/0002");

    await waitFor(() => expect(screen.getByLabelText("Adres")).toHaveTextContent("?loanId=2"));
  });

  it("shows an error with retry when loading matches fails", async () => {
    let isFailing = true;
    server.use(
      http.get("*/loans", ({ request }) =>
        isFailing && new URL(request.url).searchParams.has("itemQuery") ? HttpResponse.json({ message: "" }, { status: 500 }) : undefined,
      ),
    );
    const { user } = renderReturnPage();

    await user.type(await screen.findByLabelText("Identyfikator przedmiotu"), "IT-");

    expect(await screen.findByRole("alert")).toHaveTextContent("Błąd serwera");
    expect(screen.queryByText("Nie znaleziono otwartego wypożyczenia")).not.toBeInTheDocument();
    isFailing = false;
    await user.click(screen.getByRole("button", { name: "Spróbuj ponownie" }));
    expect(await screen.findByRole("button", { name: "Wybierz WYP/2026/0002" })).toBeInTheDocument();
  });

  it("sends one item search to the server after typing stops", async () => {
    const requestedUrls: string[] = [];
    server.use(
      http.get("*/loans", ({ request }) => {
        requestedUrls.push(request.url);
      }),
    );
    const { user } = renderReturnPage();

    await user.type(await screen.findByLabelText("Identyfikator przedmiotu"), "IT-0002");

    expect(await screen.findByRole("region", { name: "Wybrane wypożyczenie" })).toBeInTheDocument();
    expect(getHeaderField("Dokument")).toHaveTextContent("WYP/2026/0001");
    const searchUrls = requestedUrls.filter((requestUrl) => requestUrl.includes("itemQuery"));
    expect(searchUrls).toHaveLength(1);
    expect(new URL(searchUrls[0]).searchParams.get("itemQuery")).toBe("IT-0002");
  });

  it("clears the submit error when another loan is selected", async () => {
    const { user } = renderReturnPage(2);
    const laptopQty = await screen.findByLabelText("Zwracana ilość: Laptop");
    await user.clear(laptopQty);
    await user.type(laptopQty, "1");
    db.loans[1].status = "cancelled";
    await user.click(getPanelSubmitButton(1));
    expect(await screen.findByRole("alert")).toHaveTextContent("Dokument jest już rozliczony lub anulowany");

    await user.type(screen.getByLabelText("Numer dokumentu"), "WYP/2026/0001");

    await waitFor(() => expect(getHeaderField("Dokument")).toHaveTextContent("WYP/2026/0001"));
    expect(screen.queryByText("Dokument jest już rozliczony lub anulowany")).not.toBeInTheDocument();
  });
});
