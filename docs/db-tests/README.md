# Testy bazy danych Magazynownik

Testy funkcjonalne i wydajnościowe schematu PostgreSQL (migracje Flyway `V1..V10`
z `backend/src/main/resources/db/migration`). Migracje nie są modyfikowane.

Testy działają na jednorazowym kontenerze `magazynownik-dbtest` (port **55432**,
`postgres:17-alpine`). Nie dotykają kontenera z docker compose, portu 5432 ani wolumenu `postgres_data`.

## Uruchomienie

```bash
cd docs/db-tests
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt   # raz
./run_db.sh start                      # start kontenera, czekanie na gotowość
.venv/bin/python functional_tests.py   # 76 testów -> results/functional_results.csv, functional_table.tex
.venv/bin/python perf_tests.py         # N = 1k, 10k, 100k, 1M -> results/perf_*
./run_db.sh stop                       # usunięcie kontenera
```

Wszystko naraz: `./run_all.sh` (opcjonalnie `./run_all.sh --sizes 1000,10000` dla szybkiego przebiegu).

Każdy przebieg tworzy bazę od zera (`magazynownik` dla testów funkcjonalnych, `magazynownik_perf` dla wydajnościowych),
stosuje migracje w kolejności numerycznej z podstawionymi hasłami ról (`db.py`).

## Wyniki (`results/`)

- `functional_results.csv`, `functional_table.tex` - wyniki testów funkcjonalnych (id, kategoria, opis, oczekiwane, rzeczywiste, status)
- `perf_results.csv`, `perf_summary.md`, `perf_table.tex` - pomiary wydajności
- `perf_queries.png`, `perf_load.png` - wykresy log-log
- Tabele `.tex` używają pakietów `booktabs` i `longtable`.

## Pliki

`db.py` (połączenia, migracje), `conftest.py` (fixtury, seed, zbieranie wyników), `functional_tests.py`,
`perf_tests.py`, `report_tex.py` (generowanie LaTeX), `run_db.sh`, `run_all.sh`.
Testy funkcjonalne używają prawdziwych logowań na role `admin`, `warehouseman`, `user`; każdy test działa
w transakcji wycofywanej po teście.
