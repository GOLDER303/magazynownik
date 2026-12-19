import { http, HttpResponse } from "msw";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createErrorResponse, getApiUrl } from "../mocks/handlers/http";
import { server } from "../mocks/server";
import { AppRoutes } from "../app/router";
import { renderWithProviders } from "../test/render";

describe("LoginPage", () => {
  it("shows the branded login form", () => {
    renderWithProviders(<AppRoutes />, { route: "/login" });

    expect(screen.getByRole("img", { name: "Magazynownik" })).toBeInTheDocument();
    expect(screen.getByText("SYSTEM ZARZĄDZANIA MAGAZYNEM")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Logowanie" })).toBeInTheDocument();
    expect(screen.getByLabelText("Login")).toBeInTheDocument();
    expect(screen.getByLabelText("Hasło")).toHaveAttribute("type", "password");
    expect(screen.getByRole("checkbox", { name: "Zapamiętaj mnie" })).not.toBeChecked();
    expect(screen.getByText(/rozpoznawana jest automatycznie/)).toBeInTheDocument();
    expect(screen.queryByText("Nie pamiętam hasła")).not.toBeInTheDocument();
  });

  it("validates empty fields without sending a request", async () => {
    let loginRequestCount = 0;
    server.use(
      http.post(getApiUrl("/auth/login"), () => {
        loginRequestCount += 1;
        return HttpResponse.json({ accessToken: "x" });
      }),
    );
    const { user } = renderWithProviders(<AppRoutes />, { route: "/login" });

    await user.click(screen.getByRole("button", { name: "Zaloguj się" }));

    expect(screen.getByText("Podaj login")).toBeInTheDocument();
    expect(screen.getByText("Podaj hasło")).toBeInTheDocument();
    expect(loginRequestCount).toBe(0);
  });

  it("shows an inline error for wrong credentials", async () => {
    const { user } = renderWithProviders(<AppRoutes />, { route: "/login" });

    await user.type(screen.getByLabelText("Login"), "worker");
    await user.type(screen.getByLabelText("Hasło"), "wrong");
    await user.click(screen.getByRole("button", { name: "Zaloguj się" }));

    expect(await screen.findByText("Nieprawidłowy login lub hasło")).toBeInTheDocument();
  });

  it("disables the submit button while logging in", async () => {
    let releaseLogin: () => void = () => {};
    const loginGate = new Promise<void>((resolve) => {
      releaseLogin = resolve;
    });
    server.use(
      http.post(getApiUrl("/auth/login"), async () => {
        await loginGate;
        return new HttpResponse(null, { status: 401 });
      }),
    );
    const { user } = renderWithProviders(<AppRoutes />, { route: "/login" });

    await user.type(screen.getByLabelText("Login"), "worker");
    await user.type(screen.getByLabelText("Hasło"), "password");
    await user.click(screen.getByRole("button", { name: "Zaloguj się" }));

    expect(screen.getByRole("button", { name: "Zaloguj się" })).toBeDisabled();
    releaseLogin();
    expect(await screen.findByText("Nieprawidłowy login lub hasło")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Zaloguj się" })).toBeEnabled();
  });

  it("clears the stored token when loading the profile fails after login", async () => {
    server.use(http.get(getApiUrl("/auth/me"), () => createErrorResponse(500, "Internal Server Error")));
    const { user } = renderWithProviders(<AppRoutes />, { route: "/login" });

    await user.type(screen.getByLabelText("Login"), "worker");
    await user.type(screen.getByLabelText("Hasło"), "password");
    await user.click(screen.getByRole("button", { name: "Zaloguj się" }));

    expect(await screen.findByText("Błąd serwera")).toBeInTheDocument();
    expect(sessionStorage.getItem("magazynownik.token")).toBeNull();
    expect(localStorage.getItem("magazynownik.token")).toBeNull();
  });

  it("lands a worker on their home page after login", async () => {
    const { user } = renderWithProviders(<AppRoutes />, { route: "/login" });

    await user.type(screen.getByLabelText("Login"), "worker");
    await user.type(screen.getByLabelText("Hasło"), "password");
    await user.click(screen.getByRole("button", { name: "Zaloguj się" }));

    expect(await screen.findByRole("heading", { name: "Dostępny sprzęt" })).toBeInTheDocument();
    expect(sessionStorage.getItem("magazynownik.token")).not.toBeNull();
    expect(localStorage.getItem("magazynownik.token")).toBeNull();
  });

  it("keeps the token in localStorage when remembered", async () => {
    const { user } = renderWithProviders(<AppRoutes />, { route: "/login" });

    await user.type(screen.getByLabelText("Login"), "warehouseman");
    await user.type(screen.getByLabelText("Hasło"), "password");
    await user.click(screen.getByRole("checkbox", { name: "Zapamiętaj mnie" }));
    await user.click(screen.getByRole("button", { name: "Zaloguj się" }));

    expect(await screen.findByRole("heading", { name: "Przegląd dnia" })).toBeInTheDocument();
    expect(localStorage.getItem("magazynownik.token")).not.toBeNull();
  });

  it("shows the expiry notice when a broken token was dropped at boot", async () => {
    localStorage.setItem("magazynownik.token", "abc");

    renderWithProviders(<AppRoutes />, { route: "/login" });

    expect(await screen.findByText("Sesja wygasła, zaloguj się ponownie")).toBeInTheDocument();
    expect(localStorage.getItem("magazynownik.token")).toBeNull();
  });
});
