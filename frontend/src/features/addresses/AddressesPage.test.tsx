import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { createErrorResponse, getApiUrl } from "../../mocks/handlers/http";
import { server } from "../../mocks/server";
import { renderWithProviders } from "../../test/render";

// Opens the addresses page as admin on the given tab.
function renderAddressesPage(tab = "countries") {
  return renderWithProviders(<AppRoutes />, { route: `/admin/addresses?tab=${tab}`, as: "admin" });
}

// Finds the table row containing the given text.
async function findRow(text: string) {
  const cell = await screen.findByRole("cell", { name: text });
  return cell.closest("tr") as HTMLElement;
}

describe("AddressesPage countries tab", () => {
  it("lists the countries", async () => {
    renderAddressesPage();

    expect(await screen.findByRole("heading", { name: "Adresy" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Kraje" })).toHaveAttribute("aria-selected", "true");
    expect(await findRow("Poland")).toHaveTextContent("PL");
    expect(await findRow("Germany")).toHaveTextContent("DE");
  });

  it("adds a country and shows a toast", async () => {
    const { user } = renderAddressesPage();
    await findRow("Poland");

    await user.click(screen.getByRole("button", { name: "Dodaj kraj" }));
    const panel = screen.getByRole("region", { name: "Nowy kraj" });
    await user.type(within(panel).getByLabelText("Kod kraju"), "cz");
    await user.type(within(panel).getByLabelText("Nazwa"), "Czechy");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await findRow("Czechy")).toHaveTextContent("CZ");
    expect(screen.getByText("Dodano kraj Czechy")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Nowy kraj" })).not.toBeInTheDocument();
  });

  it("blocks a code longer than 2 characters without sending a request", async () => {
    let createRequestCount = 0;
    server.use(
      http.post(getApiUrl("/countries"), () => {
        createRequestCount += 1;
        return createErrorResponse(500, "Internal Server Error");
      }),
    );
    const { user } = renderAddressesPage();
    await findRow("Poland");

    await user.click(screen.getByRole("button", { name: "Dodaj kraj" }));
    const panel = screen.getByRole("region", { name: "Nowy kraj" });
    await user.type(within(panel).getByLabelText("Kod kraju"), "CZE");
    await user.type(within(panel).getByLabelText("Nazwa"), "Czechy");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(within(panel).getByText("Kod kraju to 2 litery")).toBeInTheDocument();
    expect(createRequestCount).toBe(0);
  });

  it("shows a duplicate code conflict in Polish", async () => {
    const { user } = renderAddressesPage();
    await findRow("Poland");

    await user.click(screen.getByRole("button", { name: "Dodaj kraj" }));
    const panel = screen.getByRole("region", { name: "Nowy kraj" });
    await user.type(within(panel).getByLabelText("Kod kraju"), "PL");
    await user.type(within(panel).getByLabelText("Nazwa"), "Polska");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await within(panel).findByText("Kraj o tym kodzie już istnieje")).toBeInTheDocument();
  });

  it("edits a country name", async () => {
    const { user } = renderAddressesPage();
    const germanyRow = await findRow("Germany");

    await user.click(within(germanyRow).getByRole("button", { name: "Edytuj" }));
    const panel = screen.getByRole("region", { name: "Edycja kraju" });
    const nameField = within(panel).getByLabelText("Nazwa");
    expect(nameField).toHaveValue("Germany");
    await user.clear(nameField);
    await user.type(nameField, "Niemcy");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await findRow("Niemcy")).toHaveTextContent("DE");
  });

  it("shows a not found error when the country was removed meanwhile", async () => {
    server.use(http.patch(getApiUrl("/countries/:id"), () => createErrorResponse(404, "Not Found", "Country not found")));
    const { user } = renderAddressesPage();
    const germanyRow = await findRow("Germany");

    await user.click(within(germanyRow).getByRole("button", { name: "Edytuj" }));
    const panel = screen.getByRole("region", { name: "Edycja kraju" });
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await within(panel).findByText("Nie znaleziono kraju")).toBeInTheDocument();
  });

  it("explains why a country with cities cannot be deleted", async () => {
    const { user } = renderAddressesPage();
    const polandRow = await findRow("Poland");

    await user.click(within(polandRow).getByRole("button", { name: "Usuń" }));
    const dialog = screen.getByRole("dialog", { name: "Usunąć kraj?" });
    await user.click(within(dialog).getByRole("button", { name: "Usuń" }));

    expect(await within(dialog).findByText("Nie można usunąć kraju, do którego należą miasta")).toBeInTheDocument();
  });

  it("deletes an unused country after confirmation", async () => {
    db.countries.push({ id: 3, code: "CZ", name: "Czechy" });
    const { user } = renderAddressesPage();
    const czechRow = await findRow("Czechy");

    await user.click(within(czechRow).getByRole("button", { name: "Usuń" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Usuń" }));

    expect(await screen.findByText("Usunięto kraj Czechy")).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "Czechy" })).not.toBeInTheDocument();
  });
});

describe("AddressesPage cities tab", () => {
  it("adds a city to a chosen country", async () => {
    db.countries.push({ id: 3, code: "CZ", name: "Czechy" });
    const { user } = renderAddressesPage("cities");
    await findRow("Berlin");

    await user.click(screen.getByRole("button", { name: "Dodaj miasto" }));
    const panel = screen.getByRole("region", { name: "Nowe miasto" });
    await user.selectOptions(within(panel).getByLabelText("Kraj"), "Czechy");
    await user.type(within(panel).getByLabelText("Nazwa miasta"), "Praga");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await findRow("Praga")).toHaveTextContent("Czechy");
  });

  it("requires a country", async () => {
    const { user } = renderAddressesPage("cities");
    await findRow("Berlin");

    await user.click(screen.getByRole("button", { name: "Dodaj miasto" }));
    const panel = screen.getByRole("region", { name: "Nowe miasto" });
    await user.type(within(panel).getByLabelText("Nazwa miasta"), "Praga");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(within(panel).getByLabelText("Kraj")).toHaveAccessibleDescription("Wybierz kraj");
  });
});

describe("AddressesPage addresses tab", () => {
  it("lists only cities of the chosen country", async () => {
    const { user } = renderAddressesPage("addresses");
    await findRow("Rynek 1/2");

    await user.click(screen.getByRole("button", { name: "Dodaj adres" }));
    const panel = screen.getByRole("region", { name: "Nowy adres" });
    const citySelect = within(panel).getByLabelText("Miasto");
    expect(citySelect).toBeDisabled();

    await user.selectOptions(within(panel).getByLabelText("Kraj"), "Poland");
    const cityOptionNames = within(citySelect)
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(cityOptionNames).toEqual(["Wybierz miasto", "Wrocław", "Warsaw"]);
  });

  it("requires a postal code", async () => {
    const { user } = renderAddressesPage("addresses");
    await findRow("Rynek 1/2");

    await user.click(screen.getByRole("button", { name: "Dodaj adres" }));
    const panel = screen.getByRole("region", { name: "Nowy adres" });
    await user.selectOptions(within(panel).getByLabelText("Kraj"), "Germany");
    await user.selectOptions(within(panel).getByLabelText("Miasto"), "Berlin");
    await user.type(within(panel).getByLabelText("Nr budynku"), "5");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(within(panel).getByText("Podaj kod pocztowy")).toBeInTheDocument();
  });

  it("adds an address", async () => {
    const { user } = renderAddressesPage("addresses");
    await findRow("Rynek 1/2");

    await user.click(screen.getByRole("button", { name: "Dodaj adres" }));
    const panel = screen.getByRole("region", { name: "Nowy adres" });
    await user.selectOptions(within(panel).getByLabelText("Kraj"), "Poland");
    await user.selectOptions(within(panel).getByLabelText("Miasto"), "Wrocław");
    await user.type(within(panel).getByLabelText("Kod pocztowy"), "50-370");
    await user.type(within(panel).getByLabelText("Ulica"), "Wybrzeże Wyspiańskiego");
    await user.type(within(panel).getByLabelText("Nr budynku"), "27");
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await findRow("Wybrzeże Wyspiańskiego 27")).toHaveTextContent("50-370");
  });

  it("clears the apartment number of an edited address", async () => {
    const { user } = renderAddressesPage("addresses");
    const addressRow = await findRow("Rynek 1/2");

    await user.click(within(addressRow).getByRole("button", { name: "Edytuj" }));
    const panel = screen.getByRole("region", { name: "Edycja adresu" });
    await user.clear(within(panel).getByLabelText("Nr lokalu"));
    await user.click(within(panel).getByRole("button", { name: "Zapisz" }));

    expect(await findRow("Rynek 1")).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "Rynek 1/2" })).not.toBeInTheDocument();
  });

  it("explains why an address used by a user cannot be deleted", async () => {
    const { user } = renderAddressesPage("addresses");
    const addressRow = await findRow("Rynek 1/2");

    await user.click(within(addressRow).getByRole("button", { name: "Usuń" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Usuń" }));

    expect(await within(dialog).findByText("Nie można usunąć adresu przypisanego do użytkownika")).toBeInTheDocument();
  });

  it("switches tabs", async () => {
    const { user } = renderAddressesPage("addresses");
    await findRow("Rynek 1/2");

    await user.click(screen.getByRole("tab", { name: "Miasta" }));

    expect(await findRow("Warsaw")).toHaveTextContent("Poland");
  });
});
