---
sessionId: session-261213-203542-1wqz
---

# Requirements

### Current coverage
Existing controllers are `AuthController`, `AddressController`, `CityController`, `CountryController`, `UnitController`, `CategoryController`, `ItemModelController`, and `SectionTypeController`. The CRUD/reference-data portion is therefore substantially covered.

### Remaining API scope
Implement API support for:
- `AppUserController` for administrative user management; `AppUser`, `AppUserRepository`, and `AppUserDetailsService` already exist.
- `SectionController` for the typed warehouse-location tree, plus an API for allowed section-type parent pairs in `sections_types_parents`.
- `ItemController` for individual stock records in `items`; this is distinct from the existing item-model catalog controller.
- `LoanController` for loan issuance, loan lines, partial returns, and settlement; handle returns as part of the loan workflow rather than generic CRUD.
- `ReportsController` for read-only availability, overdue, low-stock, and section-tree queries defined by the migrations.

`AuthController` exists, but `/auth/logout` and `/auth/refresh` currently return `501 Not Implemented`; complete these only if required by the client’s authentication flow.

### Completion criteria
Basic CRUD and read-only report endpoints have validated request/response DTOs and service-layer reference checks. Do not add authentication or role checks as part of this work. Complex loan issue/return and other substantial workflow logic should be represented by named service methods that remain explicitly unimplemented for the user to complete.

# Technical Design

### Existing patterns and constraints
Follow the established `Controller → Service → Repository → DTO` pattern in `addresses/` and the catalog controllers such as `ItemModelController`. Existing CRUD uses request/patch/response DTOs, validation, explicit 404/409 behavior, and service-level reference checks.

`V2` defines `app_users`; `AppUser` maps it and implements Spring Security `UserDetails`. This task does not add authentication or role-level authorization. User CRUD must still hash supplied passwords and must never expose `password_hash` in responses.

`V4` defines `sections` and `sections_types_parents`; the project has `SectionType` but no section entity/API or parent-pair API. `V9` enforces root eligibility, allowed type nesting, and cycle prevention in the database. `V5` defines stock in `items`; its trigger in `V9` enforces serial-number rules, and `version` supports optimistic concurrency. `V6` defines loans, lines, and returns, while `V7` and `V8` define availability and reporting calculations.

### Recommended boundaries and sequence
- Add user CRUD before loans because loan records refer to borrowers, issuers, and return receivers. Hash supplied passwords and never return `password_hash`; do not add authorization or role checks.
- Build basic section CRUD and section-type parent-pair management before stock records, because each stock item references a section. Let the migrations' constraints/triggers remain authoritative; leave any substantial hierarchy workflow methods as explicit stubs.
- Keep item-model/catalog CRUD in the existing `ItemModelController`; add a separate `ItemController` for physical/quantity stock records. Implement basic reference-aware CRUD but leave advanced availability/movement workflows unimplemented if they require substantial business logic.
- Create the loan entities, DTOs, repository interfaces, controller routes, and service method signatures, but leave issuance, return, cancellation, and settlement logic unimplemented.
- Keep reporting read-only in `ReportsController`, backed by `v_available_stock`, `v_overdue_loans`, `v_low_stock_alerts`, and `v_section_tree` where these are straightforward queries.

### Risks and open implementation decisions
The migrations do not enforce every cross-record loan invariant; loan workflow methods must remain clearly marked as unimplemented rather than implying those invariants are enforced. The existing `501` logout/refresh endpoints are outside this task.

# Testing

### Validation approach
Add tests alongside each domain implementation, using PostgreSQL-backed integration checks where behavior depends on PostgreSQL enum types, triggers, functions, or views.

### Key scenarios
- User CRUD hashes supplied passwords and responses never expose password hashes; authorization is intentionally out of scope.
- Section and parent-pair CRUD preserve schema constraints; any complex hierarchy operations are explicit stubs.
- Basic stock CRUD validates references and schema-level item-kind/quantity constraints; advanced stock movement behavior is not implemented.
- Loan workflow method signatures are present and fail explicitly as unimplemented; do not claim issuance/return invariants are verified.
- Report endpoints match the four database views and remain read-only.
- The full test suite and OpenAPI output continue to build after adding the endpoints.

# Delivery Steps

### ✓ Step 1: Add user administration and secure API access
Users can be managed through basic CRUD endpoints without exposing credential hashes; authorization is out of scope.
- Build on `users/AppUser.java`, `AppUserRepository`, and `AppUserDetailsService`; add `AppUserController`, service, and request/patch/response DTOs following the existing address/catalog pattern.
- Hash create/reset passwords with the configured `PasswordEncoder`, validate address references and unique logins, and avoid returning `password_hash`.
- Do not add authorization or role checks, and leave the existing logout/refresh behavior unchanged.

### ✓ Step 2: Add basic section and parent-pair APIs
Warehouse sections and allowed section-type parent pairs have basic CRUD endpoints; complex hierarchy operations remain unimplemented.
- Add the JPA mapping, repository, service, DTOs, and `SectionController` for the `sections` table from `V4__create_locations_and_catalog.sql`.
- Expose allowed child/parent section-type pairs from `sections_types_parents` through a dedicated controller/service or the existing `SectionTypeController`; implement the mapping and repository needed for the composite key.
- Preserve database constraints/triggers and reference-safe deletion; provide named but unimplemented service methods for any non-CRUD hierarchy operations.
- Do not add authorization or role checks.

### ✓ Step 3: Add basic stock-item CRUD
Physical/quantity stock records have basic reference-aware CRUD, separate from catalog models; advanced stock movement behavior remains unimplemented.
- Add the `items` entity mapping, repository, service, DTOs, and `ItemController`; keep catalog model management in the existing `ItemModelController`.
- Validate item-model and section references and schema-level item-kind/serial-number compatibility, nonnegative quantities, and version-aware updates where straightforward.
- Do not implement advanced stock availability or movement workflows; expose named unimplemented methods if required by the API surface.

### ✓ Step 4: Scaffold complex loan workflows
Loan workflow routes, DTOs, repositories, and service signatures exist, while the substantial issuance/return/cancellation logic is left for the user.
- Add mappings, repositories, services, and DTOs for `loans`, `loan_lines`, and `loan_returns` from `V6__create_loans.sql`.
- Add `LoanController` endpoints for lifecycle operations, including nested return recording, without wiring in authentication or role checks.
- Leave issue, return, cancellation, and settlement service functions explicitly unimplemented with clear signals; do not provide partial business logic.

### ✓ Step 5: Expose operational reports and verify APIs
Read-only reporting endpoints expose the derived warehouse and loan information already provided by the migrations.
- Add `ReportsController` and read-only query/projection support for `v_available_stock`, `v_overdue_loans`, `v_low_stock_alerts`, and `v_section_tree` from `V8__create_views.sql`.
- Keep report endpoints read-only and do not add authorization or role checks.
- Add checks for straightforward CRUD/report behavior and confirm workflow stubs fail explicitly as unimplemented; do not claim an end-to-end issue/return flow is implemented.
- Run the full Maven test suite and confirm the API documentation includes the new routes.