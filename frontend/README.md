# Magazynownik — frontend

React 19 + TypeScript + Vite, Tailwind v4, React Router v7, TanStack Query v5. API mocked with MSW v2.

## Run

```sh
pnpm install
pnpm dev                       # default mode: missing
VITE_API_MOCK=all pnpm dev     # no backend needed
```

The dev server proxies `/api` to `http://localhost:8080` (Spring backend). Copy `.env.example` to `.env.local` to set the variables permanently.

## API mock modes (`VITE_API_MOCK`)

| Mode | What MSW serves | Backend needed |
| --- | --- | --- |
| `missing` (default in dev) | Only endpoints the backend does not have yet (e.g. `GET /auth/me` with role). Everything else goes through the proxy. | yes |
| `all` | Every endpoint, from an in-memory store reset on page reload. | no |
| `none` (default in production builds) | Nothing, all calls hit the backend. | yes |

An explicit `VITE_API_MOCK` always wins, e.g. `VITE_API_MOCK=all pnpm build` for a demo build.

`VITE_API_BASE` overrides the API base URL (default `/api/v1`).

Tests always use all mock handlers through `msw/node`.

### Dev credentials (`all` mode)

| Login | Password | Role |
| --- | --- | --- |
| `admin` | `password` | Administrator techniczny |
| `warehouseman` | `password` | Magazynier |
| `worker` | `password` | Pracownik budowlany |

In `missing` mode login goes to the real backend, so use real account passwords there.

## Checks

Run from `frontend/`:

```sh
pnpm test        # vitest run
pnpm lint        # eslint
pnpm build       # tsc -b && vite build
pnpm typecheck   # tsc -b only
pnpm test:watch  # vitest in watch mode
```

## Layout

- `src/app` — bootstrap, router, providers, query client
- `src/api` — `apiFetch`, `ApiError`, token storage, Polish error messages
- `src/auth` — auth provider, login page, route guards
- `src/layout` — app shell, sidebar, navigation per role
- `src/ui` — shared UI components
- `src/mocks` — MSW handlers, in-memory db, seed data
- `src/test` — test setup and `renderWithProviders`

Assumed contract for endpoints the backend still lacks: [docs/api-contract.md](docs/api-contract.md).
