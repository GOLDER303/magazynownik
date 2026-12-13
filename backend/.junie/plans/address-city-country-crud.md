---
sessionId: session-261210-185925-vgr6
---

# Requirements

### Overview & Goals
Add REST CRUD APIs for `Address`, `City`, and `Country`, with controllers kept thin and entity mapping/relation handling in one service per resource. Use record DTOs in the style of `LoginRequestDTO`.

### Functional Requirements
- Each resource supports collection and single-item reads, create, update, and delete.
- `PATCH` updates use separate request DTOs in which every field is optional; omitted fields leave the existing value unchanged.
- Write DTOs reference existing related resources by ID (`cityId` or `countryId`); response DTOs include nested related data without recursive collections.
- Reject deletion when a dependent record exists; do not cascade-delete dependent resources.
- Return conventional HTTP outcomes: `200` for reads/patches, `201` for creation, `204` for deletion, `400` for invalid input, `404` for missing resources/references, and `409` for unique-key or reference conflicts.
- Keep the existing security policy: resource endpoints require authentication.

### Scope
- In scope: verify and align entity metadata with `V2__create_addresses_and_users.sql`, add three repositories, request/response DTOs, services, controllers, and automated tests.
- Out of scope: authentication changes, nested creation/update of related resources, cascading deletes, and schema changes beyond mapping existing constraints.

# Technical Design

### Current Implementation
- `Address`, `City`, and `Country` are JPA entities under `src/main/java/pl/edu/pwr/magazynownik_api/addresses/`. Their table/column names, identity IDs, field lengths/nullability, and foreign keys match `V2__create_addresses_and_users.sql`.
- `Country.code` and the `(City.country, City.name)` pair are unique in the migration but are not declared as entity `@Table` unique constraints. The entities otherwise map the migration’s address/city/country relationships and nullability.
- `AppUserRepository` is the sole existing `JpaRepository`; `AuthController` is the existing thin REST controller, `JwtTokenService` shows the `@Service` convention, and `LoginRequestDTO` is a Java record DTO.
- `application.properties` sets `/api/v1` as the context path and `spring.jpa.hibernate.ddl-auto=validate`; `SecurityConfig` authenticates every route except login.

### Key Decisions
- Use one controller and one service per resource, with the three `JpaRepository` interfaces colocated in the existing `addresses` package.
- Represent relationships with ID fields in write DTOs and nested, read-only relationship DTOs in responses. `CountryResponseDTO` will not contain cities, preventing recursive object graphs.
- Preserve database referential integrity: check dependents before deletion, return conflict instead of cascading, and retain database constraints as the final guard.
- Keep existing authentication behavior and add no migration because the unique constraints already exist in `V2`.

### Proposed Changes
- Add the missing entity metadata for the two existing unique constraints, then confirm mapping compatibility with Hibernate’s configured schema validation.
- Implement CRUD in services: resolve relation IDs to managed entities, map DTOs to/from entities, and handle missing resources and delete conflicts. Controllers delegate and return the agreed HTTP statuses; request DTOs use Bean Validation constraints matching schema nullability and lengths.
- Allow Spring's default exception handling for now; services continue to signal known missing-resource and conflict cases.

### Data Models / Contracts
- `CountryRequestDTO(code, name)`; `CountryPatchRequestDTO(code, name)` with optional fields; `CountryResponseDTO(id, code, name)`.
- `CityRequestDTO(countryId, name)`; `CityPatchRequestDTO(countryId, name)` with optional fields; `CityResponseDTO(id, country, name)`, where `country` is a `CountryResponseDTO`.
- `AddressRequestDTO(cityId, postalCode, street, buildingNumber, apartmentNumber)`; `AddressPatchRequestDTO(cityId, postalCode, street, buildingNumber, apartmentNumber)` with optional fields; `AddressResponseDTO(id, city, postalCode, street, buildingNumber, apartmentNumber)`, where `city` is a `CityResponseDTO`.
- Base routes: `/countries`, `/cities`, and `/addresses`, each with `GET /`, `GET /{id}`, `POST /`, `PATCH /{id}`, and `DELETE /{id}` under the configured `/api/v1` context path.

### File Structure
- Update entity constraints in `addresses/Address.java`, `addresses/City.java`, and `addresses/Country.java` as needed.
- Add `addresses/AddressRepository.java`, `addresses/CityRepository.java`, and `addresses/CountryRepository.java`; extend `users/AppUserRepository.java` with an address-reference existence query for safe address deletion.
- Add `addresses/AddressService.java`, `addresses/CityService.java`, `addresses/CountryService.java`; add matching `AddressController.java`, `CityController.java`, and `CountryController.java`.
- Add create, patch, and response records in each resource's DTO package.

### Architecture Diagram
Controllers delegate to resource-specific services; services use repositories to resolve entities and check relations.

```mermaid
graph LR
  Client --> AC[AddressController]
  Client --> CC[CityController]
  Client --> COC[CountryController]
  AC --> AS[AddressService]
  CC --> CS[CityService]
  COC --> COS[CountryService]
  AS --> AR[AddressRepository]
  AS --> CR[CityRepository]
  AS --> U[AppUserRepository]
  CS --> CR
  CS --> COR[CountryRepository]
  COS --> COR
```

### Risks
- Nested response DTO mapping must avoid serializing entity relationships directly, which could trigger lazy-loading issues or recursive JSON.
- Hibernate’s `ddl-auto=validate` and database foreign keys remain authoritative if a dependent row is added concurrently with a delete check; database constraint exceptions currently use Spring's default handling.

# Testing

### Validation Approach
- Add unit/service tests for CRUD mapping, missing resources and relation IDs, uniqueness conflicts, and rejecting deletes with dependents.
- Add controller/API tests for each resource’s routes, response DTO nesting, request validation, and status codes.
- Run tests and start the application against the configured PostgreSQL database so `ddl-auto=validate` checks the entity mappings against the Flyway-created schema.

### Key Scenarios
- Create and read a country, then create/read a city using `countryId` and confirm the response nests country details.
- Create/read an address using `cityId` and confirm the response nests city and country details without cycles.
- Update each resource and delete unreferenced records successfully.
- Confirm duplicate country code/city name in a country, invalid relation IDs, missing entity IDs, and deletion of referenced records produce the agreed client error status.
- Confirm unauthenticated access remains denied.

# Delivery Steps

### ! Step 1: Align entity metadata and add repositories
The address entities declare the database uniqueness constraints and have repository interfaces for all three resources.
- Compare `Address.java`, `City.java`, and `Country.java` against `V2__create_addresses_and_users.sql` and add entity metadata for country code and city-country-name uniqueness.
- Add `AddressRepository`, `CityRepository`, and `CountryRepository` using `JpaRepository` conventions from `AppUserRepository`.
- Add the `AppUserRepository` address-reference existence query needed to prevent deleting addresses that are in use.
- Add or update focused mapping/repository tests; verify schema validation against the existing PostgreSQL/Flyway schema.

### ✓ Step 2: Implement country and city CRUD APIs
Country and city resources expose validated CRUD endpoints with the agreed DTO contract.
- Add record request/response DTOs under `addresses/dtos/`; accept `countryId` in city writes and nest country data in city responses.
- Implement `CountryService` and `CityService` for entity lookup, DTO mapping, and reference validation.
- Add thin `CountryController` and `CityController` endpoints under `/countries` and `/cities`.
- Test CRUD outcomes, validation, duplicate constraints, missing references, and rejecting deletion of countries with cities.

### ✓ Step 3: Implement address CRUD API
Address CRUD endpoints resolve city references, expose nested response data, and reject deletes for referenced addresses.
- Add address request/response DTO records, with `cityId` on writes and nested city/country response details.
- Implement `AddressService` and `AddressController` under `/addresses`; use `AppUserRepository` to check user references before deletion.
- Test create/read/update/delete, invalid city IDs, nested response serialization, and address deletion with existing users.

### ✓ Step 4: Make PATCH requests partial
The PATCH endpoints accept dedicated request DTOs whose fields may be omitted without failing validation, and services retain existing values for omitted fields.
- Add `CountryPatchRequestDTO`, `CityPatchRequestDTO`, and `AddressPatchRequestDTO` with optional fields and validation for values when supplied.
- Update each controller and service to use its patch DTO and apply only supplied non-null fields.
- Add tests for partial updates, preservation of omitted fields, and validation of supplied values.

### ✓ Step 5: Remove the custom API exception handler
Remove the custom error translation for now, without changing CRUD service behavior.
- Delete `AddressApiExceptionHandler.java` and tests dedicated to its response mapping.
- Remove the handler from the documented API design; Spring's default exception handling applies until a replacement is requested.