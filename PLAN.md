# Plan: frontend Magazynownik

## Architektura (faza 1, wspólna)
- Stack: Vite + React 19 + TS, Tailwind v4 (`@theme`), React Router v7, TanStack Query v5, lucide-react. Testy: Vitest + jsdom + RTL + user-event + MSW v2. Bez lib do formularzy/dat.
- `src/`: `app/` (bootstrap, router, providers), `api/` (client, token, errors, resource factory), `auth/`, `layout/` (AppShell, Sidebar, navigation), `ui/` (Button, TextField, Select, DataTable, StatusPill, StatCard, SidePanel, ConfirmDialog, Toast…), `features/<domena>/`, `mocks/` (db.ts in-memory + reguły SQL, seed, handlers, jwt), `test/` (setup, renderWithProviders).
- MSW hybryda: `VITE_API_MOCK=missing` (domyślne: brakujące endpointy z MSW, reszta przez Vite proxy `/api` → :8080), `all` (wszystko mock, login `<seed login>`/`password`), `none`. Testy zawsze pełny mock.
- API client: bearer, 204, `ApiError`, 401 → wylogowanie + `/login?reason=expired`; token w localStorage gdy „Zapamiętaj mnie”, inaczej sessionStorage. `describeError` → polskie komunikaty.
- Kody wyświetlane: `WYP/{rok}/{id:4}`, `IT-/MT-{id:4}` (liczone na froncie).
- Kontrakt brakujących endpointów: `frontend/docs/api-contract.md` (auth/me JSON z rolą, users, sections, items, stock, loans, returns, overdue, operations, me/loans, macierz ról).
- Checki: `pnpm test`, `pnpm lint`, `pnpm build` (w `frontend/`).
- Branch per faza `feat/frontend-0N-<slug>` z main, PR przez gh.

## Fazy

### 1. Fundament, logowanie, shell z routingiem po roli (complex)
Tooling, logo z `add-logos`, ekran logowania wg 01, sidebar per rola (pozycje-placeholdery), RequireAuth/RequireRole, 401.
Manual: `VITE_API_MOCK=all pnpm dev` → login worker/password → „Panel pracownika”; `/admin/users` → przekierowanie; „Zapamiętaj mnie” + reload; złe hasło → błąd; zepsuty token → „Sesja wygasła”.

### 2. Admin: użytkownicy + słowniki adresów (complex)
Wg 02: stat cards, wyszukiwanie, filtry rola/status, tabela, panel „Nowy użytkownik” (dane + adres kraj→miasto), (de)aktywacja, usuwanie (409 → sugestia dezaktywacji). Kraje/Miasta/Adresy na realnym API.
Manual: dodaj k.zielinski, duplikat loginu → błąd, dezaktywacja, usunięcie workera → 409; hybryda: kraj CZ + miasto trwałe po reloadzie.

### 3. Słowniki katalogu + sekcje (normal)
Modele/Kategorie (drzewo)/Jednostki/Typy sekcji (realne API), sekcje (mock, reguły zagnieżdżania z triggera, polskie komunikaty).
Manual: podkategoria, min. ilość -1 blokowana, półka jako root → błąd.

### 4. Katalog magazynu, przedmioty, alerty stanów (complex)
Wg 03: stat cards, szukaj (nazwa/kod/seria), filtry (kategoria, rodzaj, sekcja-poddrzewo, tylko dostępne), sortowanie, statusy (Dostępny/Wypożyczony/Stan minimalny/Wycofany), baner alertu, panel „Dodaj przedmiot” (reguły per rodzaj), edycja z `version`, wycofanie, strona alertów + badge.
Manual: wyszukiwanie po serii, dodanie laptopa bez serii → blok, wycofanie wypożyczonego → odmowa.

### 5. Wydanie (wypożyczenie) + aktywne wypożyczenia (complex)
Wg 04: pracownik + termin (≥ dziś) + karta pracownika; pozycje z kontrolą dostępności; podsumowanie; „Zatwierdź wydanie” → szczegóły. Lista aktywnych + badge, strona szczegółów. Bez szkicu/PDF/maila.
Manual: ilość > dostępna → blok; po wydaniu katalog pokazuje spadek dostępności.

### 6. Rejestracja zwrotu + przeterminowane (complex)
Wg 05: wyszukaj wypożyczenie, pozycje (ilość ≤ pozostała, stan ok/damaged/lost, opis usterki wymagany), wcześniejsze zwroty, przewidywany status, zatwierdzenie. Lista przeterminowanych + badge.
Manual: zwrot częściowy → „Częściowo zwrócone”; pełny → „Rozliczone”, znika z aktywnych.

### 7. Historia, pulpit magazyniera, panel pracownika (normal)
Operacje magazynowe (filtry), historia pracownika, „Przegląd dnia”. Pracownik wg 06: katalog RO (agregacja per model, zakładki Narzędzia/Materiały, baner przeterminowania), Moje wypożyczenia, Mój profil.
Manual: worker widzi tylko swoje wypożyczenia, brak przycisków edycji.

## Decyzje (po review planu)
- Hasło seed userów: brak; testy manualne w trybie `VITE_API_MOCK=all`.
- `/auth/me` → JSON `{id, login, firstName, lastName, role}` (backend dorobi).
- Zwrot damaged/lost: zmniejsza ilość; uszkodzony seryjny → dezaktywowany (logika w mocku/kontrakcie).
- Materiał zużywalny przy wydaniu schodzi ze stanu na stałe, bez zwrotu.
- Tworzenie usera: adres zagnieżdżony w żądaniu.
- Zmiana hasła: admin reset (faza 2), pracownik zmienia swoje (faza 7, `POST /me/password {currentPassword, newPassword}`).
- Admin może tworzyć adminów.
- Anulowanie wypożyczenia (`cancelled`, tylko bez zwrotów) w fazie 5.
- Rodzic sekcji: tylko błąd 400 z triggera.
- Ścieżki URL po angielsku.
- Szukanie pracownika po imieniu/loginie (bez nr karty).
- Bez e-maila i „ostatniego logowania” w tabeli userów.
