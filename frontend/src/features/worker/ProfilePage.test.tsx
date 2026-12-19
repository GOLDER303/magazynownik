import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apiFetch } from "../../api/client";
import { AppRoutes } from "../../app/router";
import { renderWithProviders } from "../../test/render";

// Opens the profile as worker.
function renderProfile() {
  return renderWithProviders(<AppRoutes />, { route: "/profile", as: "worker" });
}

// Fills the password form.
async function fillPasswords(user: ReturnType<typeof renderProfile>["user"], values: [string, string, string]) {
  await user.type(screen.getByLabelText("Obecne hasło"), values[0]);
  await user.type(screen.getByLabelText("Nowe hasło"), values[1]);
  await user.type(screen.getByLabelText("Powtórz nowe hasło"), values[2]);
}

describe("ProfilePage", () => {
  it("shows personal data and address read-only", async () => {
    renderProfile();

    const dataSection = await screen.findByRole("region", { name: "Dane osobowe" });
    await waitFor(() => expect(dataSection).toHaveTextContent("Wade"));
    expect(dataSection).toHaveTextContent("Worker");
    expect(dataSection).toHaveTextContent("worker");
    expect(dataSection).toHaveTextContent("+49100100102");
    expect(dataSection).toHaveTextContent("Pracownik budowlany");
    expect(dataSection).toHaveTextContent("Invalidenstraße 20");
    expect(dataSection).toHaveTextContent("10115");
    expect(within(dataSection).queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("validates the new password locally", async () => {
    const { user } = renderProfile();
    await screen.findByLabelText("Obecne hasło");

    await fillPasswords(user, ["password", "short", "other"]);
    await user.click(screen.getByRole("button", { name: "Zmień hasło" }));

    expect(await screen.findByText("Hasło musi mieć co najmniej 8 znaków")).toBeInTheDocument();
    expect(screen.getByText("Hasła nie są takie same")).toBeInTheDocument();
  });

  it("shows a field error for a wrong current password", async () => {
    const { user } = renderProfile();
    await screen.findByLabelText("Obecne hasło");

    await fillPasswords(user, ["wrong", "newpass123", "newpass123"]);
    await user.click(screen.getByRole("button", { name: "Zmień hasło" }));

    expect(await screen.findByText("Nieprawidłowe obecne hasło")).toBeInTheDocument();
  });

  it("changes the password so the new one logs in", async () => {
    const { user } = renderProfile();
    await screen.findByLabelText("Obecne hasło");

    await fillPasswords(user, ["password", "newpass123", "newpass123"]);
    await user.click(screen.getByRole("button", { name: "Zmień hasło" }));

    expect(await screen.findByText("Hasło zostało zmienione")).toBeInTheDocument();
    expect(screen.getByLabelText("Obecne hasło")).toHaveValue("");
    await expect(apiFetch("/auth/login", { method: "POST", body: { login: "worker", password: "newpass123" } })).resolves.toBeDefined();
  });
});
