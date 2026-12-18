import { http, HttpResponse } from "msw";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getApiUrl } from "../mocks/handlers/http";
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
});
