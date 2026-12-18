import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/router";
import { db } from "../../mocks/db";
import { createErrorResponse, getApiUrl } from "../../mocks/handlers/http";
import { server } from "../../mocks/server";
import { renderWithProviders } from "../../test/render";

type UserEvent = ReturnType<typeof renderWithProviders>["user"];

// Opens the users page as the seed admin.
function renderUsersPage() {
  return renderWithProviders(<AppRoutes />, { route: "/admin/users", as: "admin" });
}

// Finds the table row of a login.
async function findUserRow(login: string) {
  const loginCell = await screen.findByRole("cell", { name: login });
  return loginCell.closest("tr") as HTMLElement;
}

// Logins shown in the table, in order.
function getShownLogins() {
  const usersTable = screen.getByRole("table", { name: "Użytkownicy" });
  return within(usersTable)
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent);
}

// Value of a stat card.
function getStatValue(label: string) {
  return within(screen.getByRole("region", { name: label })).getByText(/^\d+$/).textContent;
}

// Fills the new user form with a valid worker.
async function fillNewUserForm(user: UserEvent, panel: HTMLElement, login: string) {
  await user.type(within(panel).getByLabelText("Imię"), "Krzysztof");
  await user.type(within(panel).getByLabelText("Nazwisko"), "Zieliński");
  await user.type(within(panel).getByLabelText("Login"), login);
  await user.type(within(panel).getByLabelText("Hasło początkowe"), "secret123");
  await user.selectOptions(within(panel).getByLabelText("Rola"), "Pracownik budowlany");
  await user.selectOptions(within(panel).getByLabelText("Kraj"), "Poland");
  await user.selectOptions(within(panel).getByLabelText("Miasto"), "Wrocław");
  await user.type(within(panel).getByLabelText("Kod pocztowy"), "50-370");
  await user.type(within(panel).getByLabelText("Nr budynku"), "27");
}

// Records the JSON bodies of PATCH requests to users and lets the mock handle them.
function capturePatchBodies() {
  const patchBodies: Record<string, unknown>[] = [];
  server.use(
    http.patch(getApiUrl("/users/:id"), async ({ request }) => {
      patchBodies.push((await request.clone().json()) as Record<string, unknown>);
    }),
  );
  return patchBodies;
}

describe("UsersPage list", () => {
  it("shows users with role and status pills and no e-mail or last login", async () => {
    renderUsersPage();

    const workerRow = await findUserRow("worker");
    expect(workerRow).toHaveTextContent("Wade Worker");
    expect(within(workerRow).getByText("Pracownik")).toBeInTheDocument();
    expect(within(workerRow).getByText("Aktywne")).toBeInTheDocument();
    expect(within(await findUserRow("warehouseman")).getByText("Magazynier")).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: /e-mail/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: /logowanie/i })).not.toBeInTheDocument();
  });

  it("counts accounts in the stat cards", async () => {
    db.users[2].isActive = false;
    renderUsersPage();
    await findUserRow("worker");

    expect(getStatValue("Konta w systemie")).toBe("3");
    expect(getStatValue("Magazynierzy")).toBe("1");
    expect(getStatValue("Pracownicy budowlani")).toBe("1");
    expect(getStatValue("Nieaktywne")).toBe("1");
  });

  it("searches by login or name", async () => {
    const { user } = renderUsersPage();
    await findUserRow("worker");
    const searchField = screen.getByRole("searchbox", { name: "Szukaj użytkowników" });

    await user.type(searchField, "wanda");
    expect(getShownLogins()).toEqual(["warehouseman"]);

    await user.clear(searchField);
    await user.type(searchField, "ADM");
    expect(getShownLogins()).toEqual(["admin"]);
  });

  it("filters by role and status", async () => {
    db.users[1].isActive = false;
    const { user } = renderUsersPage();
    await findUserRow("worker");

    await user.selectOptions(screen.getByLabelText("Filtr roli"), "Pracownik budowlany");
    expect(getShownLogins()).toEqual(["worker"]);

    await user.selectOptions(screen.getByLabelText("Filtr roli"), "Rola: wszystkie");
    await user.selectOptions(screen.getByLabelText("Filtr statusu"), "Nieaktywne");
    expect(getShownLogins()).toEqual(["warehouseman"]);
  });

  it("tells when no user matches the filters", async () => {
    const { user } = renderUsersPage();
    await findUserRow("worker");

    await user.type(screen.getByRole("searchbox", { name: "Szukaj użytkowników" }), "nikt");

    expect(screen.getByText("Brak użytkowników spełniających kryteria")).toBeInTheDocument();
  });
});

describe("UsersPage create", () => {
  it("validates required fields without sending a request", async () => {
    let createRequestCount = 0;
    server.use(
      http.post(getApiUrl("/users"), () => {
        createRequestCount += 1;
        return createErrorResponse(500, "Internal Server Error");
      }),
    );
    const { user } = renderUsersPage();
    await findUserRow("worker");

    await user.click(screen.getByRole("button", { name: "Dodaj użytkownika" }));
    const panel = screen.getByRole("region", { name: "Nowy użytkownik" });
    await user.click(within(panel).getByRole("button", { name: "Zapisz konto" }));

    expect(within(panel).getByLabelText("Imię")).toHaveAccessibleDescription("Podaj imię");
    expect(within(panel).getByLabelText("Nazwisko")).toHaveAccessibleDescription("Podaj nazwisko");
    expect(within(panel).getByLabelText("Login")).toHaveAccessibleDescription("Podaj login");
    expect(within(panel).getByLabelText("Hasło początkowe")).toHaveAccessibleDescription("Podaj hasło");
    expect(within(panel).getByLabelText("Rola")).toHaveAccessibleDescription("Wybierz rolę");
    expect(within(panel).getByLabelText("Kraj")).toHaveAccessibleDescription("Wybierz kraj");
    expect(within(panel).getByLabelText("Kod pocztowy")).toHaveAccessibleDescription("Podaj kod pocztowy");
    expect(createRequestCount).toBe(0);
  });

  it("adds an active user, shows a toast and raises the counter", async () => {
    const { user } = renderUsersPage();
    await findUserRow("worker");

    await user.click(screen.getByRole("button", { name: "Dodaj użytkownika" }));
    const panel = screen.getByRole("region", { name: "Nowy użytkownik" });
    expect(within(panel).getByRole("checkbox", { name: "Konto aktywne" })).toBeChecked();
    await fillNewUserForm(user, panel, "k.zielinski");
    await user.click(within(panel).getByRole("button", { name: "Zapisz konto" }));

    const createdRow = await findUserRow("k.zielinski");
    expect(createdRow).toHaveTextContent("Krzysztof Zieliński");
    expect(within(createdRow).getByText("Aktywne")).toBeInTheDocument();
    expect(screen.getByText("Dodano użytkownika k.zielinski")).toBeInTheDocument();
    expect(getStatValue("Konta w systemie")).toBe("4");
    expect(getStatValue("Pracownicy budowlani")).toBe("2");
    expect(screen.queryByRole("region", { name: "Nowy użytkownik" })).not.toBeInTheDocument();
  });

  it("shows a taken login as a field error and keeps the panel open", async () => {
    const { user } = renderUsersPage();
    await findUserRow("worker");

    await user.click(screen.getByRole("button", { name: "Dodaj użytkownika" }));
    const panel = screen.getByRole("region", { name: "Nowy użytkownik" });
    await fillNewUserForm(user, panel, "worker");
    await user.click(within(panel).getByRole("button", { name: "Zapisz konto" }));

    expect(await within(panel).findByText("Login jest już zajęty")).toBeInTheDocument();
    expect(within(panel).getByLabelText("Login")).toHaveAccessibleDescription("Login jest już zajęty");
    expect(screen.getByRole("region", { name: "Nowy użytkownik" })).toBeInTheDocument();
  });
});

describe("UsersPage edit", () => {
  it("prefills the form and saves changes without a password when it is empty", async () => {
    const patchBodies = capturePatchBodies();
    const { user } = renderUsersPage();
    const workerRow = await findUserRow("worker");

    await user.click(within(workerRow).getByRole("button", { name: "Edytuj" }));
    const panel = screen.getByRole("region", { name: "Edycja użytkownika" });
    expect(within(panel).getByLabelText("Imię")).toHaveValue("Wade");
    expect(within(panel).getByLabelText("Miasto")).toHaveDisplayValue("Berlin");
    expect(within(panel).getByLabelText("Nowe hasło")).toHaveValue("");
    await user.clear(within(panel).getByLabelText("Imię"));
    await user.type(within(panel).getByLabelText("Imię"), "Wojciech");
    await user.click(within(panel).getByRole("button", { name: "Zapisz konto" }));

    expect(await findUserRow("worker")).toHaveTextContent("Wojciech Worker");
    expect(patchBodies).toHaveLength(1);
    expect(patchBodies[0]).toEqual({ firstName: "Wojciech" });
  });

  it("sends only changed fields and clears an emptied second name", async () => {
    db.users[2].secondName = "Jan";
    const patchBodies = capturePatchBodies();
    const { user } = renderUsersPage();
    const workerRow = await findUserRow("worker");

    await user.click(within(workerRow).getByRole("button", { name: "Edytuj" }));
    const panel = screen.getByRole("region", { name: "Edycja użytkownika" });
    await user.clear(within(panel).getByLabelText("Drugie imię"));
    await user.click(within(panel).getByRole("button", { name: "Zapisz konto" }));

    expect(await screen.findByText("Zapisano zmiany konta worker")).toBeInTheDocument();
    expect(patchBodies[0]).toEqual({ secondName: "" });
    expect(db.users[2].secondName).toBeNull();
  });

  it("keeps an account deactivated from the list while its panel is open", async () => {
    const { user } = renderUsersPage();
    const workerRow = await findUserRow("worker");

    await user.click(within(workerRow).getByRole("button", { name: "Edytuj" }));
    await user.click(within(workerRow).getByRole("button", { name: "Dezaktywuj" }));
    expect(await within(workerRow).findByText("Nieaktywne")).toBeInTheDocument();
    const panel = screen.getByRole("region", { name: "Edycja użytkownika" });
    await user.clear(within(panel).getByLabelText("Imię"));
    await user.type(within(panel).getByLabelText("Imię"), "Wojciech");
    await user.click(within(panel).getByRole("button", { name: "Zapisz konto" }));

    expect(await screen.findByText("Zapisano zmiany konta worker")).toBeInTheDocument();
    expect(within(await findUserRow("worker")).getByText("Nieaktywne")).toBeInTheDocument();
    expect(db.users[2].isActive).toBe(false);
  });

  it("sends the new password when the admin fills it", async () => {
    const patchBodies = capturePatchBodies();
    const { user } = renderUsersPage();
    const workerRow = await findUserRow("worker");

    await user.click(within(workerRow).getByRole("button", { name: "Edytuj" }));
    const panel = screen.getByRole("region", { name: "Edycja użytkownika" });
    await user.type(within(panel).getByLabelText("Nowe hasło"), "reset-123");
    await user.click(within(panel).getByRole("button", { name: "Zapisz konto" }));

    expect(await screen.findByText("Zapisano zmiany konta worker")).toBeInTheDocument();
    expect(patchBodies[0]).toMatchObject({ password: "reset-123" });
  });
});

describe("UsersPage activation and delete", () => {
  it("deactivates and reactivates an account", async () => {
    const { user } = renderUsersPage();
    const workerRow = await findUserRow("worker");

    await user.click(within(workerRow).getByRole("button", { name: "Dezaktywuj" }));
    expect(await within(workerRow).findByText("Nieaktywne")).toBeInTheDocument();
    expect(screen.getByText("Dezaktywowano konto worker")).toBeInTheDocument();
    expect(getStatValue("Nieaktywne")).toBe("1");

    await user.click(within(workerRow).getByRole("button", { name: "Aktywuj" }));
    expect(await within(workerRow).findByText("Aktywne")).toBeInTheDocument();
  });

  it("does not let the admin deactivate or delete their own account", async () => {
    renderUsersPage();
    const adminRow = await findUserRow("admin");

    expect(within(adminRow).getByRole("button", { name: "Dezaktywuj" })).toBeDisabled();
    expect(within(adminRow).getByRole("button", { name: "Usuń" })).toBeDisabled();
  });

  it("locks the active checkbox when the admin edits their own account", async () => {
    const { user } = renderUsersPage();
    const adminRow = await findUserRow("admin");

    await user.click(within(adminRow).getByRole("button", { name: "Edytuj" }));

    const panel = screen.getByRole("region", { name: "Edycja użytkownika" });
    expect(within(panel).getByRole("checkbox", { name: "Konto aktywne" })).toBeDisabled();
  });

  it("locks the role select when the admin edits their own account", async () => {
    const { user } = renderUsersPage();
    const adminRow = await findUserRow("admin");

    await user.click(within(adminRow).getByRole("button", { name: "Edytuj" }));

    const panel = screen.getByRole("region", { name: "Edycja użytkownika" });
    expect(within(panel).getByLabelText("Rola")).toBeDisabled();
  });

  it("suggests deactivation when a user with loans cannot be deleted", async () => {
    const { user } = renderUsersPage();
    const workerRow = await findUserRow("worker");

    await user.click(within(workerRow).getByRole("button", { name: "Usuń" }));
    const dialog = screen.getByRole("dialog", { name: "Usunąć użytkownika?" });
    expect(dialog).toHaveTextContent("worker");
    await user.click(within(dialog).getByRole("button", { name: "Usuń" }));

    expect(
      await within(dialog).findByText("Użytkownik ma historię wypożyczeń — dezaktywuj konto zamiast usuwać"),
    ).toBeInTheDocument();
  });

  it("deletes a user without loans after confirmation", async () => {
    db.users.push({ ...db.users[2], id: 4, login: "k.zielinski", firstName: "Krzysztof", lastName: "Zieliński" });
    const { user } = renderUsersPage();
    const createdRow = await findUserRow("k.zielinski");

    await user.click(within(createdRow).getByRole("button", { name: "Usuń" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Usuń" }));

    expect(await screen.findByText("Usunięto użytkownika k.zielinski")).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "k.zielinski" })).not.toBeInTheDocument();
  });

  it("keeps the dialog closed when cancelled", async () => {
    const { user } = renderUsersPage();
    const workerRow = await findUserRow("worker");

    await user.click(within(workerRow).getByRole("button", { name: "Usuń" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Anuluj" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await findUserRow("worker")).toBeInTheDocument();
  });
});
