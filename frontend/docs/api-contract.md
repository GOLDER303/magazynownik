# API contract assumed by the frontend

Endpoints the frontend uses but the backend does not serve yet, or serves in a different shape. MSW mocks them in `missing` and `all` modes (`src/mocks/handlers`). This file grows with each frontend phase.

## General rules

- Base path `/api/v1`, JSON bodies in camelCase.
- Auth: `Authorization: Bearer <JWT>` on every call except `POST /auth/login`. The JWT `sub` is the user login.
- Decimals are sent as JSON numbers.
- Status codes: `200` read/update, `201` create (body is the created resource), `204` delete or action without body, `400` validation, `401` missing or expired token, `403` wrong role, `404` not found, `409` conflict.
- Errors: Spring default `{timestamp, status, error, path, message}` or ProblemDetail `{status, title, detail, errors?: [{field, message}]}`. The frontend shows `detail`/`message` when present, otherwise a Polish message chosen by status.

Requests to the backend team:

- Enable error details (`server.error.include-message=always` or ProblemDetail) so conflict and validation reasons reach the UI.
- Enforce roles server side (`@PreAuthorize`); the frontend hides views by role but is not a security boundary.

## Auth

### `POST /auth/login` (exists)

Request `{login, password}` → `200 {accessToken}`. Wrong credentials → `401`. The token lives 1 h, there is no refresh.

### `GET /auth/me` (shape change needed)

Currently returns the login as plain text. The frontend needs the role, so it expects JSON:

```json
{ "id": 3, "login": "worker", "firstName": "Wade", "lastName": "Worker", "role": "worker" }
```

`role` is one of `admin`, `warehouseman`, `worker` (the `user_type` enum). Invalid or expired token → `401`.

The frontend calls it right after login and on every app start to decide the landing page and the menu.

### Session handling on the frontend

- Token is stored in `localStorage` when "Zapamiętaj mnie" is checked, otherwise in `sessionStorage`.
- A stored token past its `exp` is dropped on start.
- Any `401` (except from `/auth/login`) clears the token and sends the user to `/login?reason=expired`.
