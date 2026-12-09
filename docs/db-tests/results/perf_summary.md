# Wyniki testów wydajnościowych

Rozmiary N: 1,000, 10,000, 100,000, 1,000,000. Mediana z kolejnych uruchomień po rozgrzewce, czasy w ms.

Tryby: **z indeksami** = indeksy z migracji; **bez indeksów** = usunięte indeksy nie-PK i nie-UNIQUE (PK oraz UNIQUE, w tym częściowy `uq_item_stock_per_section`, pozostają); **extra** = z indeksami + indeksy dodatkowe.

## Usunięte indeksy (tryb „bez indeksów”)

- `CREATE INDEX idx_address_city_id ON public.addresses USING btree (city_id)`
- `CREATE INDEX idx_app_user_address_id ON public.app_users USING btree (address_id)`
- `CREATE INDEX idx_item_model_category_id ON public.item_models USING btree (category_id)`
- `CREATE INDEX idx_item_model_unit_id ON public.item_models USING btree (unit_id)`
- `CREATE INDEX idx_item_section_id ON public.items USING btree (section_id)`
- `CREATE INDEX idx_loan_borrower_id ON public.loans USING btree (borrower_id)`
- `CREATE INDEX idx_loan_issued_by_id ON public.loans USING btree (issued_by_id)`
- `CREATE INDEX idx_loan_line_item_id ON public.loan_lines USING btree (item_id)`
- `CREATE INDEX idx_loan_return_line_id ON public.loan_returns USING btree (loan_line_id)`
- `CREATE INDEX idx_loan_return_received_by ON public.loan_returns USING btree (received_by_id)`
- `CREATE INDEX idx_loan_status ON public.loans USING btree (status)`
- `CREATE INDEX idx_section_parent ON public.sections USING btree (parent_section_id)`
- `CREATE INDEX idx_section_type_id ON public.sections USING btree (section_type_id)`
- `CREATE INDEX idx_section_type_parent_parent ON public.sections_types_parents USING btree (parent_type_id)`

Dodatkowy indeks (tryb extra):

- `CREATE INDEX idx_x_loan_active_due ON loans (due_date) WHERE status IN ('open','partially_returned')`

## Ładowanie danych [ms]

| N | z indeksami | bez indeksów | budowa indeksów po | VACUUM ANALYZE |
|---|---|---|---|---|
| 1,000 | 107 | 95 | 10 | 71 |
| 10,000 | 784 | 791 | 35 | 99 |
| 100,000 | 8639 | 7822 | 175 | 256 |
| 1,000,000 | 87494 | 79374 | 1509 | 615 |

## Zapytania [ms] (plan: z indeksami / bez)

| Zapytanie | N | z indeks. | bez indeks. | przysp. | plan z | plan bez |
|---|---|---|---|---|---|---|
| Q1 Pożyczki wg borrower_id (FK) | 1,000 | 0.310 | 0.362 | 1.2x | Bitmap Heap Scan | Seq Scan |
| Q1 Pożyczki wg borrower_id (FK) | 10,000 | 0.340 | 0.608 | 1.8x | Bitmap Heap Scan | Seq Scan |
| Q1 Pożyczki wg borrower_id (FK) | 100,000 | 0.325 | 3.610 | 11.1x | Bitmap Heap Scan | Seq Scan |
| Q1 Pożyczki wg borrower_id (FK) | 1,000,000 | 0.340 | 17.924 | 52.7x | Bitmap Heap Scan | Seq Scan |
| Q2 Liczba pożyczek wg statusu (cancelled) | 1,000 | 0.228 | 0.229 | 1.0x | Index Only Scan (idx_loan_status) | Seq Scan |
| Q2 Liczba pożyczek wg statusu (cancelled) | 10,000 | 0.283 | 0.719 | 2.5x | Index Only Scan (idx_loan_status) | Seq Scan |
| Q2 Liczba pożyczek wg statusu (cancelled) | 100,000 | 0.429 | 4.755 | 11.1x | Index Only Scan (idx_loan_status) | Seq Scan |
| Q2 Liczba pożyczek wg statusu (cancelled) | 1,000,000 | 1.853 | 21.759 | 11.7x | Index Only Scan (idx_loan_status) | Seq Scan |
| Q3 Przedmioty wg section_id | 1,000 | 0.260 | 0.252 | 1.0x | Bitmap Heap Scan | Seq Scan |
| Q3 Przedmioty wg section_id | 10,000 | 0.359 | 1.061 | 3.0x | Bitmap Heap Scan | Seq Scan |
| Q3 Przedmioty wg section_id | 100,000 | 0.899 | 3.709 | 4.1x | Bitmap Heap Scan | Seq Scan |
| Q3 Przedmioty wg section_id | 1,000,000 | 8.819 | 23.642 | 2.7x | Bitmap Heap Scan | Seq Scan |
| Q4 JOIN loan_lines-items-item_models dla pożyczki | 1,000 | 0.436 | 0.458 | 1.1x | Bitmap Heap Scan | Bitmap Heap Scan |
| Q4 JOIN loan_lines-items-item_models dla pożyczki | 10,000 | 0.611 | 0.442 | 0.7x | Index Scan (uq_loan_line_loan_item) | Index Scan (uq_loan_line_loan_item) |
| Q4 JOIN loan_lines-items-item_models dla pożyczki | 100,000 | 0.469 | 0.438 | 0.9x | Index Scan (uq_loan_line_loan_item) | Index Scan (uq_loan_line_loan_item) |
| Q4 JOIN loan_lines-items-item_models dla pożyczki | 1,000,000 | 0.572 | 0.486 | 0.8x | Index Scan (uq_loan_line_loan_item) | Index Scan (uq_loan_line_loan_item) |
| Q5 Agregacja: stan magazynowy wg modelu | 1,000 | 0.564 | 0.561 | 1.0x | Seq Scan | Seq Scan |
| Q5 Agregacja: stan magazynowy wg modelu | 10,000 | 1.835 | 5.698 | 3.1x | Seq Scan | Seq Scan |
| Q5 Agregacja: stan magazynowy wg modelu | 100,000 | 13.653 | 12.872 | 0.9x | Seq Scan | Seq Scan |
| Q5 Agregacja: stan magazynowy wg modelu | 1,000,000 | 48.022 | 50.499 | 1.1x | Seq Scan | Seq Scan |
| Q6 v_available_stock dla jednego przedmiotu | 1,000 | 1.127 | 1.125 | 1.0x | Index Scan (items_pkey) | Index Scan (items_pkey) |
| Q6 v_available_stock dla jednego przedmiotu | 10,000 | 1.291 | 3.225 | 2.5x | Index Scan (items_pkey) | Index Scan (items_pkey) |
| Q6 v_available_stock dla jednego przedmiotu | 100,000 | 1.658 | 3.490 | 2.1x | Index Scan (items_pkey) | Index Scan (items_pkey) |
| Q6 v_available_stock dla jednego przedmiotu | 1,000,000 | 1.180 | 69.387 | 58.8x | Index Scan (items_pkey) | Index Scan (items_pkey) |
| Q7 v_overdue_loans dla jednego pożyczającego | 1,000 | 0.780 | 0.889 | 1.1x | Bitmap Heap Scan | Seq Scan |
| Q7 v_overdue_loans dla jednego pożyczającego | 10,000 | 1.356 | 4.214 | 3.1x | Bitmap Heap Scan | Seq Scan |
| Q7 v_overdue_loans dla jednego pożyczającego | 100,000 | 0.829 | 21.879 | 26.4x | Bitmap Heap Scan | Seq Scan |
| Q7 v_overdue_loans dla jednego pożyczającego | 1,000,000 | 0.875 | 82.059 | 93.8x | Bitmap Heap Scan | Seq Scan |
| Q8 20 najstarszych zaległych pożyczek (tabela loans) | 1,000 | 0.291 | 0.344 | 1.2x | Bitmap Heap Scan | Seq Scan |
| Q8 20 najstarszych zaległych pożyczek (tabela loans) | 10,000 | 0.831 | 1.477 | 1.8x | Bitmap Heap Scan | Seq Scan |
| Q8 20 najstarszych zaległych pożyczek (tabela loans) | 100,000 | 6.672 | 8.137 | 1.2x | Bitmap Heap Scan | Seq Scan |
| Q8 20 najstarszych zaległych pożyczek (tabela loans) | 1,000,000 | 26.214 | 45.161 | 1.7x | Bitmap Heap Scan | Seq Scan |
| Q9 DELETE jednej pozycji pożyczki (kontrola FK do loan_returns) | 1,000 | 0.482 | 0.562 | 1.2x | Index Scan (loan_lines_pkey) | Index Scan (loan_lines_pkey) |
| Q9 DELETE jednej pozycji pożyczki (kontrola FK do loan_returns) | 10,000 | 0.583 | 0.808 | 1.4x | Index Scan (loan_lines_pkey) | Index Scan (loan_lines_pkey) |
| Q9 DELETE jednej pozycji pożyczki (kontrola FK do loan_returns) | 100,000 | 0.591 | 2.453 | 4.2x | Index Scan (loan_lines_pkey) | Index Scan (loan_lines_pkey) |
| Q9 DELETE jednej pozycji pożyczki (kontrola FK do loan_returns) | 1,000,000 | 0.567 | 23.690 | 41.8x | Index Scan (loan_lines_pkey) | Index Scan (loan_lines_pkey) |
| Q10 UPDATE statusu jednej pożyczki (utrzymanie indeksów) | 1,000 | 0.388 | 0.476 | 1.2x | Index Scan (loans_pkey) | Index Scan (loans_pkey) |
| Q10 UPDATE statusu jednej pożyczki (utrzymanie indeksów) | 10,000 | 0.705 | 0.935 | 1.3x | Index Scan (loans_pkey) | Index Scan (loans_pkey) |
| Q10 UPDATE statusu jednej pożyczki (utrzymanie indeksów) | 100,000 | 0.470 | 0.515 | 1.1x | Index Scan (loans_pkey) | Index Scan (loans_pkey) |
| Q10 UPDATE statusu jednej pożyczki (utrzymanie indeksów) | 1,000,000 | 0.492 | 0.507 | 1.0x | Index Scan (loans_pkey) | Index Scan (loans_pkey) |

Q8 z dodatkowym indeksem (extra):

| N | z indeksami | extra | plan extra |
|---|---|---|---|
| 1,000 | 0.291 | 0.302 | Index Scan (idx_x_loan_active_due) |
| 10,000 | 0.831 | 0.372 | Index Scan (idx_x_loan_active_due) |
| 100,000 | 6.672 | 0.533 | Index Scan (idx_x_loan_active_due) |
| 1,000,000 | 26.214 | 0.399 | Index Scan (idx_x_loan_active_due) |
