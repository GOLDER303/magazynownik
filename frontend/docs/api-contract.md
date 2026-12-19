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

Admin has full access. A warehouseman may only read workers and warehousemen (`GET /users?role=worker|warehouseman`, `GET /users/{id}` of such a user); history pages use the first for the worker picker and the second for the "Wykonał" filter. Worker → `403`.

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

## Catalog dictionaries: categories, units, section types, item models (exist)

Used as served by the backend (`/categories`, `/units`, `/section-types`, `/item-models`). The frontend maps their errors to Polish:

| Call | Status | Shown message |
| --- | --- | --- |
| create/update item model | 409 | field error "Model o tej nazwie już istnieje" under Nazwa or "Skrót jest już zajęty" under Skrót |
| delete item model | 409 | Nie można usunąć modelu, który ma przedmioty w magazynie lub historię |
| create/update category | 409 | Kategoria o tej nazwie już istnieje w tej kategorii nadrzędnej |
| delete category | 409 | Nie można usunąć kategorii, która ma podkategorie lub modele |
| create/update unit | 409 | Jednostka o tym symbolu już istnieje |
| delete unit | 409 | Nie można usunąć jednostki używanej przez modele |
| create/update section type | 409 | Typ sekcji o tym kodzie już istnieje |
| delete section type | 409 | Nie można usunąć typu używanego przez sekcje |

Which field a model `409` refers to is decided from the other models in the list first, then from the server message (`short name` / `name`), so an empty message still works.

Known backend limitations the UI works around:

- `PATCH /categories/{id}` treats `parentId: null` as unchanged, so a nested category cannot be moved to the root. The edit form offers "Brak (kategoria główna)" only when the category already is a root.
- `PATCH /item-models/{id}` treats `minQuantity: null` as unchanged, so the minimum cannot be removed once set; the form asks for `0` instead.
- Empty string `""` on `description` is expected to clear it (same request as for users); the UI sends it when the field is emptied.
- `sections_types_parents` (allowed parent types) has no endpoint; the UI cannot edit which type may sit in which, only the server-side trigger enforces it.

## Sections (missing)

Backed by tables `sections` and `sections_types_parents` plus the V9 trigger `fn_validate_section_nesting` and V7 `fn_get_section_path`.

### `SectionResponse`

```json
{
  "id": 3,
  "parentId": 2,
  "name": "Shelf A1",
  "sectionTypeId": 3,
  "sectionTypeCode": "shelf",
  "sectionTypeName": "Shelf",
  "isActive": true,
  "depth": 2,
  "path": "Main Warehouse > Room A > Shelf A1"
}
```

`depth` is 0 for a root; `path` joins ancestor names with `" > "` (`fn_get_section_path`).

### `GET /sections`, `GET /sections/{id}`

Flat list in any order; the UI builds the tree from `parentId`. `404` when missing.

### `POST /sections` → `201 SectionResponse`

`{ parentId?, name (≤ 100), sectionTypeId, isActive? }`. `404` unknown `parentId` or `sectionTypeId`. `400` with the Polish trigger text in `message`/`detail`, which the UI shows verbatim:

- root section of a type with `canBeRoot = false`: `Ten typ sekcji nie może być sekcją główną`
- child type not allowed under the parent type: `Sekcja typu <typ dziecka> nie może znajdować się w sekcji typu <typ rodzica>`
- on `PATCH`, a new parent that is the section itself or one of its descendants: `Przeniesienie utworzyłoby cykl w drzewie sekcji`

The UI does not filter allowed parents; it relies on these `400` responses.

### `PATCH /sections/{id}` → `200 SectionResponse`

All fields optional; `null` or missing means unchanged, so (as for categories) a nested section cannot be moved to the root. The UI sends only changed fields.

### `DELETE /sections/{id}` → `204`

`409` when the section has child sections or items; message `Sekcja zawiera podsekcje lub przedmioty`.

### Hybrid mode note

In `missing` mode sections are mocked while section types come from the backend. The mock knows only the seed types (ids 1 to 3) and allowed nesting (room in warehouse, shelf in room), so a type added on the real backend is unknown to the mocked sections (`404`) until `/sections` exists on the backend.

## Items (missing)

Backed by table `items` (V5), the V9 trigger `fn_validate_item_serial` and the V5 unique constraints. Warehouseman only (`403` for other roles).

### `ItemResponse`

```json
{
  "id": 1,
  "itemModelId": 1,
  "sectionId": 3,
  "serialNumber": "LT-2025-001",
  "quantity": 1,
  "isActive": true,
  "version": 0,
  "createdAt": "2026-01-02T08:00:00"
}
```

`version` is the JPA `@Version` of the row (column `items.version`).

### `GET /items?itemModelId=&sectionId=&active=`, `GET /items/{id}`

All filters optional. `404` when the id is missing. The edit panel loads `GET /items/{id}` to get the current `version`.

### `POST /items` → `201 ItemResponse`

`{ itemModelId, sectionId, serialNumber? (≤ 100), quantity }`. New items are active with `version = 0`.

- `404` unknown `itemModelId` or `sectionId`.
- `400` with the Polish trigger text in `message`/`detail`, shown verbatim:
  - serializable model without serial: `Numer seryjny jest wymagany dla tego modelu`
  - consumable model with a serial: `Materiał zużywalny nie może mieć numeru seryjnego`
- `400` quantity `< 0`, more than 3 decimals or 9 integer digits (`decimal(12,3)`), a fraction when the model's unit has `allowsFraction = false`, or quantity other than `1` for a serializable model.
- `409` `uq_item_model_serial`: message must mention `serial` (e.g. `Item with this serial number already exists for this model`); the UI shows `Ten numer seryjny już istnieje dla tego modelu` under the serial field.
- `409` `uq_item_stock_per_section` (same model and section, no serial): message must mention `section` or `stock` (e.g. `Item stock for this model already exists in this section`); the UI shows `Ten model ma już stan w tej sekcji — edytuj istniejącą pozycję`.

### `PATCH /items/{id}` → `200 ItemResponse`

`{ sectionId?, serialNumber?, quantity?, isActive?, version }`. `version` is required (`400` when missing). The UI sends only changed fields; `serialNumber: ""` clears an optional serial. `itemModelId` cannot change.

- `409` when `version` differs from the stored one; message should mention `modified` or `version` (e.g. `Item was modified by another user`). UI: `Dane zmienione przez innego użytkownika — odśwież`.
- Same `400`/`409` rules as `POST`.
- Withdraw = `{ isActive: false, version }`. `409` while the item has outstanding quantity in an `open` or `partially_returned` loan; message should mention `loan` (e.g. `Item is on loan`). UI: `Nie można wycofać przedmiotu, który jest wypożyczony`.
- `409` when `quantity` would drop below the quantity currently on loan (that would make availability negative); message should mention `loan` (e.g. `Quantity is lower than the quantity on loan`). The backend must enforce this. The UI also blocks it in the form: `Ilość nie może być mniejsza niż wypożyczona (N)`.
- Each successful update increments `version`.

When a `409` message is empty the UI guesses the cause from the stock it already holds (duplicate serial / duplicate section row / on loan), otherwise it shows the version message. Please keep the keywords above in the messages.

No `DELETE /items/{id}`; items are withdrawn instead.

## Stock (missing)

### `GET /stock?includeInactive=` → `StockRow[]`

`v_available_stock` plus category, unit fraction flag, model minimum, section path and active flag. Withdrawn items (`is_active = false`) only with `includeInactive=true` (the warehouse catalog asks for them to offer "Pokaż wycofane"). Warehouseman and worker; `403` for admin.

```json
{
  "itemId": 1,
  "itemModelId": 1,
  "modelName": "Laptop",
  "modelShortName": "LAPTOP",
  "kind": "serializable",
  "categoryId": 1,
  "categoryName": "Electronics",
  "unitSymbol": "pcs",
  "unitAllowsFraction": false,
  "minQuantity": 2,
  "serialNumber": "LT-2025-001",
  "sectionId": 3,
  "sectionName": "Shelf A1",
  "sectionPath": "Main Warehouse > Room A > Shelf A1",
  "qtyTotal": 1,
  "qtyOnLoan": 1,
  "qtyAvailable": 0,
  "isActive": true
}
```

- `qtyAvailable` = `fn_get_item_available_qty`: quantity minus issued-minus-returned of lines in `open`/`partially_returned` loans; consumables are never reduced (their quantity drops at issue).
- `qtyOnLoan` = `qtyTotal - qtyAvailable`.
- `sectionPath` = `fn_get_section_path` with `" > "`; the UI shows it with `" / "`.

The catalog derives the rest on the client: item code `IT-{id:4}` / `MT-{id:4}` (consumable), status `Wycofany` (inactive) > `Wypożyczony` (0 available, some on loan) > `Stan minimalny` (model in `/stock/low`) > `Brak na stanie` (0 available, none on loan) > `Dostępny`. Stat cards count active rows: all, with `qtyAvailable > 0`, with `qtyOnLoan > 0`, plus the length of `/stock/low`.

### `GET /stock/low` → `LowStockRow[]`

`v_low_stock_alerts` in camelCase: active models with a `minQuantity` whose summed `qtyAvailable` over active items is below it, including models with no items. Warehouseman only.

```json
{
  "itemModelId": 3,
  "modelName": "Work Gloves",
  "modelShortName": "GLOVES",
  "categoryName": "Safety Supplies",
  "unitSymbol": "box",
  "minQuantity": 5,
  "qtyTotal": 3,
  "qtyAvailable": 3,
  "qtyMissing": 2
}
```

Used by the "Alerty stanów" page, its nav badge and the catalog banner.

### Hybrid mode note

In `missing` mode items and stock are mocked while models, categories, units and section types come from the backend. The mock computes stock from its own copy of the V11 seed (models 1 to 3, sections 1 to 3, the two V11 loans), so models or sections added on the real backend are unknown to the mocked items (`404`) until `/items` and `/stock` exist on the backend. The Polish demo data (Bosch, Makita, Młotek, Poziomica, Wkręty, Silikon, Taśma, one overdue loan) is loaded only in `all` mode.

## Loans (missing)

Backed by tables `loans`, `loan_lines`, `loan_returns` (V6), the availability function `fn_get_item_available_qty` (V7) and `v_overdue_loans` (V8). Warehouseman only for now (`403` for other roles); the worker gets his own loans from `GET /me/loans` (phase 7).

### `LoanSummary`

```json
{
  "id": 1,
  "issuedBy": { "id": 1, "firstName": "Alex", "lastName": "Administrator" },
  "borrower": { "id": 3, "firstName": "Wade", "lastName": "Worker", "contactNumber": "+49100100102" },
  "issuedAt": "2026-01-05T09:00:00",
  "dueDate": "2026-01-12",
  "settledAt": null,
  "status": "partially_returned",
  "remarks": "Partially returned drill loan",
  "lineCount": 1,
  "openLineCount": 1,
  "isOverdue": true
}
```

- `status`: `open | partially_returned | settled | cancelled`.
- `openLineCount`: lines with `qtyOutstanding > 0`. Consumable lines are never outstanding.
- `isOverdue`: status `open`/`partially_returned`, `dueDate` set and before today (as `v_overdue_loans`). The UI also derives it from `dueDate` and shows the pill "Przeterminowane" instead of the stored status.
- The UI numbers documents `WYP/{year of issuedAt}/{id padded to 4}`.

### `LoanDetail` = `LoanSummary` + lines + returns

```json
{
  "lines": [
    {
      "id": 1, "itemId": 2, "itemModelId": 2, "modelName": "Cordless Drill", "serialNumber": null,
      "kind": "returnable", "unitSymbol": "pcs", "unitAllowsFraction": false, "qtyIssued": 2, "qtyReturned": 1, "qtyOutstanding": 1
    }
  ],
  "returns": [
    {
      "id": 1, "loanLineId": 1, "qty": 1, "condition": "ok", "returnedAt": "2026-01-13T09:00:00",
      "receivedBy": { "id": 2, "firstName": "Wanda", "lastName": "Warehouse" }, "comment": "Returned one drill in good condition"
    }
  ]
}
```

`qtyOutstanding` = `qtyIssued - qtyReturned`, `0` for consumables. `unitAllowsFraction` comes from the model's unit; the return form uses it to reject fractions.

### `GET /loans?status=&borrowerId=&itemQuery=` → `LoanSummary[]`

Newest first. `status` takes one value or a comma separated list (`status=open,partially_returned` feeds "Aktywne wypożyczenia" and its nav badge). `borrowerId` feeds the worker card on the new loan form (active and overdue counts). `itemQuery` is a free text, trimmed and case-insensitive; it keeps loans having a line whose item code (`IT-0002`, `MT-0003`: `MT` for consumables, `IT` otherwise, id padded to 4), serial number or model name contains it. The return page sends it from its item search field.

### `GET /loans/{id}` → `LoanDetail`

`404` when missing.

### `POST /loans` → `201 LoanDetail`

```json
{ "borrowerId": 3, "dueDate": "2026-12-24", "remarks": "Budowa B-04", "lines": [{ "itemId": 2, "qty": 1 }] }
```

- `issuedBy` is the caller from the token; `issuedAt` is now; `status` is `open`, or `settled` with `settledAt = issuedAt` when no line is serializable or returnable (consumables only: nothing to return).
- `dueDate` is optional in the DB but the UI always sends it.
- `400`: missing `borrowerId`, inactive borrower, `dueDate` before today, empty `lines`, an item twice in `lines`, `qty ≤ 0`, more than 3 decimals, a fraction when the unit has `allowsFraction = false`, `qty ≠ 1` for a serializable item, withdrawn item (`isActive = false`).
- `404`: unknown borrower or item.
- `409` when `qty` exceeds `fn_get_item_available_qty`. The message must name the model, e.g. `Niewystarczająca dostępność: Cordless Drill (dostępne: 3)`; please also add the field `itemId` to the error body. The UI shows the message on the matching line (by `itemId`, else by model name in the message), otherwise above the submit button, and reloads stock.
- Consumable lines decrement `items.quantity` immediately and are never returned.
- The whole request is one transaction: any failing line rejects the loan.

### `POST /loans/{id}/cancel` → `200 LoanDetail`

- Only an `open` loan without any returns, or a `settled` loan without returns (consumables only); otherwise `409`. `404` when missing.
- Sets `status = cancelled` and clears `settledAt`, which frees the returnable and serializable quantities; restores the consumable quantities taken at issue.
- UI: "Anuluj wypożyczenie" on the loan detail, behind a confirmation.

### `GET /loans/overdue` → `OverdueLoan[]`

Mirrors `v_overdue_loans` in camelCase, most overdue first. Must be routed before `GET /loans/{id}`.

```json
{
  "loanId": 1, "status": "partially_returned", "issuedAt": "2026-01-05T09:00:00", "dueDate": "2026-01-12",
  "daysOverdue": 340, "borrowerId": 3, "borrowerFirstName": "Wade", "borrowerLastName": "Worker",
  "borrowerContact": "+49100100102", "issuedByName": "Alex Administrator", "openLines": 1
}
```

- Only `open`/`partially_returned` loans with `dueDate` set and before today; a loan due today is not overdue.
- `daysOverdue` = `CURRENT_DATE - due_date`.
- `openLines`: non-consumable lines with `qtyIssued > SUM(returns.qty)`.
- Feeds "Przeterminowane" and its nav badge.

### `POST /loans/{id}/returns` → `201 LoanDetail`

```json
{ "returns": [{ "loanLineId": 1, "qty": 1, "condition": "damaged", "comment": "Pęknięta obudowa" }] }
```

- `condition`: `ok | damaged | lost` (default `ok`). `comment` optional; the UI requires it for `damaged` and `lost` (defect protocol).
- `receivedBy` is the caller from the token; `returnedAt` is now.
- `400`: empty `returns`, a line twice, a line of another loan, a consumable line, `qty ≤ 0`, more than 3 decimals, a fraction when the unit has `allowsFraction = false`, `qty` above the line's `qtyOutstanding`.
- `404` when the loan is missing; `409` when it is `settled` or `cancelled`.
- Status after the return: `settled` with `settledAt = now` when every non-consumable line has `qtyOutstanding = 0`, otherwise `partially_returned`.
- Stock effects (bump `items.version`):
  - `ok`: nothing; the piece is available again because the loan line is no longer outstanding.
  - `damaged` / `lost` on a returnable or consumable-unit item: `items.quantity -= qty` (not below 0).
  - `damaged` on a serializable item: `isActive = false` (withdrawn, "Wycofany"), quantity stays 1.
  - `lost` on a serializable item: `isActive = false` and `quantity = 0`.
- The whole request is one transaction.
- UI: "Rejestracja zwrotu" at `/loans/return` (`?loanId=` preselects); after success it reloads loans, stock, low stock, items, overdue and operations.

### Hybrid mode note

In `missing` mode loans live in the mock next to the mocked items and stock, so issuing, cancelling or returning changes the mocked availability only.

## Operations (missing)

Warehouseman only (`403` otherwise). A union of issued loan lines and registered returns, for "Operacje magazynowe" and the worker history.

### `GET /operations?from=&to=&borrowerId=&performedById=&type=` → `Operation[]`

```json
{
  "type": "issue",
  "at": "2026-01-14T09:00:00",
  "loanId": 2,
  "itemId": 1,
  "kind": "serializable",
  "modelName": "Laptop",
  "serialNumber": "SN-001",
  "unitSymbol": "pcs",
  "qty": 1,
  "condition": null,
  "performedBy": { "id": 1, "firstName": "Alex", "lastName": "Administrator" },
  "borrower": { "id": 2, "firstName": "Wanda", "lastName": "Warehouse" }
}
```

- `type` is `issue` or `return`. An issue row exists per loan line at `loans.issued_at`, performed by `issued_by`. A return row exists per `loan_returns` row at `returned_at`, performed by `received_by`, with `condition` (`ok|damaged|lost`); `condition` is absent for issues.
- Issues of cancelled loans are left out; returns cannot exist for a cancelled loan.
- `from` and `to` are `yyyy-mm-dd`, both inclusive, compared to the date part of `at`. All filters optional.
- Sorted newest first by `at`.

## Me (missing)

For the signed in user; the worker pages use them.

### `GET /me` → `UserResponse`

Full own data including the nested address (no password). Any role.

### `GET /me/loans` → `MyLoan[]`

Worker only. Loans where the caller is the borrower, newest first: `LoanSummary` plus `lines` (same shape as in `LoanDetail`). Never contains another user's loans.

### `POST /me/password` → `204`

Any role. Body `{ "currentPassword": "...", "newPassword": "..." }`. `400` when `currentPassword` is wrong or `newPassword` is shorter than 8 characters. The frontend maps any `400` here to the field error "Nieprawidłowe obecne hasło" after validating the length locally.

## Role matrix

| Endpoint | admin | warehouseman | worker |
| --- | --- | --- | --- |
| `/auth/me`, `/me`, `POST /me/password` | yes | yes | yes |
| `GET /me/loans` | no | no | yes |
| `GET /stock` | no | yes | yes (read only) |
| `/stock/low`, `/items`, `/loans/**`, `/operations` | no | yes | no (`403`) |
| `GET /users` | yes | workers and warehousemen | no (`403`) |
| `POST/PATCH/DELETE /users`, countries, cities, addresses | yes | no | no |
| `POST/PATCH/DELETE` units, categories, section types, item models, sections | no | yes | no |
| countries, cities, addresses (read) | yes | no (`403`) | no (`403`) |
| units, section types, item models, sections (read) | no (`403`) | yes | no (`403`) |
| `GET /categories` | no (`403`) | yes | yes |
