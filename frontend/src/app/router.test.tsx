import { http } from "msw";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { setToken } from "../api/token";
import type { Role } from "../auth/roles";
import { createErrorResponse, getApiUrl } from "../mocks/handlers/http";
import { createFakeJwt } from "../mocks/jwt";
import { server } from "../mocks/server";
import { renderWithProviders } from "../test/render";
import { AppRoutes } from "./router";

const EXPIRED_MESSAGE = "Sesja wygasła, zaloguj się ponownie";

describe("app routing", () => {
  it("sends an unauthenticated user to the login page", async () => {
    renderWithProviders(<AppRoutes />, { route: "/admin/users" });

    expect(await screen.findByRole("heading", { name: "Logowanie" })).toBeInTheDocument();
    expect(screen.queryByText(EXPIRED_MESSAGE)).not.toBeInTheDocument();
  });

  it.each<[Role, string]>([
    ["admin", "Lista użytkowników"],
    ["warehouseman", "Przegląd dnia"],
    ["worker", "Dostępny sprzęt"],
  ])("redirects %s from / to their home page", async (role, homeTitle) => {
    renderWithProviders(<AppRoutes />, { route: "/", as: role });

    expect(await screen.findByRole("heading", { name: homeTitle })).toBeInTheDocument();
  });

  it("sends a worker away from admin routes to their catalog", async () => {
    renderWithProviders(<AppRoutes />, { route: "/admin/users", as: "worker" });

    expect(await screen.findByRole("heading", { name: "Dostępny sprzęt" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Lista użytkowników" })).not.toBeInTheDocument();
  });

  it("opens a placeholder page for a nav item of the user's role", async () => {
    renderWithProviders(<AppRoutes />, { route: "/loans/overdue", as: "warehouseman" });

    expect(await screen.findByRole("heading", { name: "Przeterminowane" })).toBeInTheDocument();
  });

  it("redirects a signed in user away from the login page", async () => {
    renderWithProviders(<AppRoutes />, { route: "/login", as: "admin" });

    expect(await screen.findByRole("heading", { name: "Lista użytkowników" })).toBeInTheDocument();
  });

  it("drops an expired token at boot and asks to log in again", async () => {
    setToken(createFakeJwt("worker", Math.floor(Date.now() / 1000) - 60), true);

    renderWithProviders(<AppRoutes />, { route: "/catalog" });

    expect(await screen.findByRole("heading", { name: "Logowanie" })).toBeInTheDocument();
    expect(screen.getByText(EXPIRED_MESSAGE)).toBeInTheDocument();
  });

  it("logs out with an expiry message when the API answers 401", async () => {
    server.use(http.get(getApiUrl("/auth/me"), () => createErrorResponse(401, "Unauthorized")));

    renderWithProviders(<AppRoutes />, { route: "/catalog", as: "worker" });

    expect(await screen.findByText(EXPIRED_MESSAGE)).toBeInTheDocument();
    expect(sessionStorage.getItem("magazynownik.token")).toBeNull();
  });
});
