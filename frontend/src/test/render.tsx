import { QueryClient } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, type ReactElement } from "react";
import { MemoryRouter } from "react-router";
import { setToken } from "../api/token";
import { AppProviders } from "../app/providers";
import type { Role } from "../auth/roles";
import { db } from "../mocks/db";
import { createFakeJwt } from "../mocks/jwt";

type RenderOptions = {
  route?: string;
  as?: Role;
};

// Renders UI inside the app providers and a memory router, optionally signed in as a seed user of the given role.
export function renderWithProviders(ui: ReactElement, { route = "/", as }: RenderOptions = {}) {
  if (as) {
    const seedUser = db.users.find((user) => user.role === as);
    if (!seedUser) throw new Error(`No seed user with role ${as}`);
    setToken(createFakeJwt(seedUser.login, Math.floor(Date.now() / 1000) + 3600), false);
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const user = userEvent.setup();
  const renderResult = render(
    <StrictMode>
      <MemoryRouter initialEntries={[route]}>
        <AppProviders queryClient={queryClient}>{ui}</AppProviders>
      </MemoryRouter>
    </StrictMode>,
  );
  return { user, queryClient, ...renderResult };
}
