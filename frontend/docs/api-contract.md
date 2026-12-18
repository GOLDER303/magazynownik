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

## Dictionaries: countries, cities, addresses (exist)

Used as served by the backend (`/countries`, `/cities`, `/addresses`). The frontend maps their errors to Polish:

| Call | Status | Shown message |
| --- | --- | --- |
| create/update country | 409 | Kraj o tym kodzie już istnieje |
| delete country | 409 | Nie można usunąć kraju, do którego należą miasta |
| create/update city | 409 | Miasto o tej nazwie już istnieje w tym kraju |
| delete city | 409 | Nie można usunąć miasta używanego w adresach |
| delete address | 409 | Nie można usunąć adresu przypisanego do użytkownika |
| any of them | 404 | Nie znaleziono kraju / miasta / adresu |

The country code is checked on the frontend as exactly 2 letters and sent upper case.

## Users (missing)

Admin has full access. A warehouseman may only read workers (`GET /users?role=worker`, `GET /users/{id}` of a worker). Worker → `403`.

### `UserResponse`

```json
{
  "id": 3,
  "login": "worker",
  "firstName": "Wade",
  "secondName": null,
  "lastName": "Worker",
  "contactNumber": "+49100100102",
  "address": { "id": 3, "city": { "id": 3, "country": { "id": 2, "code": "DE", "name": "Germany" }, "name": "Berlin" }, "postalCode": "10115", "street": "Invalidenstraße", "buildingNumber": "20", "apartmentNumber": null },
  "role": "worker",
  "isActive": true,
  "createdAt": "2026-01-01T08:00:00"
}
```

`address` is the same shape as `AddressResponse`. The password hash is never returned.

### `GET /users?role=&active=&q=`

All parameters optional. `role` is `admin|warehouseman|worker`, `active` is `true|false`, `q` matches login, first or last name (case insensitive). Returns `UserResponse[]`. The admin page loads the full list and filters on the client.

### `GET /users/{id}`

`UserResponse`, `404` when missing.

### `POST /users` → `201 UserResponse`

```json
{
  "login": "k.zielinski",
  "password": "secret123",
  "firstName": "Krzysztof",
  "secondName": null,
  "lastName": "Zieliński",
  "contactNumber": "+48500600700",
  "role": "worker",
  "isActive": true,
  "address": { "cityId": 1, "postalCode": "50-370", "street": "Wybrzeże Wyspiańskiego", "buildingNumber": "27", "apartmentNumber": null }
}
```

- Required: `login` (≤ 50), `password`, `firstName` (≤ 80), `lastName` (≤ 80), `role`, `address.cityId`, `address.postalCode` (≤ 10), `address.buildingNumber` (≤ 20). Optional: `secondName` (≤ 80), `contactNumber` (≤ 20), `isActive` (default `true`), `address.street` (≤ 150), `address.apartmentNumber` (≤ 20).
- The backend hashes the password (BCrypt) and creates a new address row for the user in the same transaction.
- `400` validation, `404` unknown `cityId`, `409` login taken (the UI shows "Login jest już zajęty" under the login field).
- An admin may create users of any role, including other admins.

### `PATCH /users/{id}` → `200 UserResponse`

Every field of the create body is optional; `null` or a missing field means unchanged. The UI sends only the fields that changed.

- Request to the backend team: an empty string `""` on an optional string field (`secondName`, `contactNumber`, `address.street`, `address.apartmentNumber`) clears it (stored as `null`). The UI sends `""` when the admin empties such a field; the same applies to `PATCH /addresses/{id}`.

- `password` present → admin password reset. The UI sends it only when "Nowe hasło" is filled.
- `address` may be partial; it updates the user's own address row.
- `isActive: false` deactivates the account; a deactivated user cannot log in (`401`) and existing tokens stop working.
- `409` login taken; `409` when the caller deactivates their own account or changes their own role.

### `DELETE /users/{id}` → `204`

- `409` when the user is referenced by any loan (as borrower or issuer). The UI then shows "Użytkownik ma historię wypożyczeń — dezaktywuj konto zamiast usuwać".
- `409` when the caller deletes their own account.
- The user's address row may stay or be removed by the backend; the frontend does not rely on either.

### Hybrid mode note

In `missing` mode users are mocked while countries and cities come from the backend. The mock only knows the seed cities (ids 1–3), so creating a mocked user in a city added on the real backend returns `404` until `/users` exists on the backend.
