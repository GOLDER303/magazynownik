"""Testy wydajnosciowe: zaladowanie N rekordow i pomiar zapytan Z indeksami / BEZ indeksow wtornych.

Uzycie: python perf_tests.py [--sizes 1000,10000,100000,1000000] [--runs 5]

Tryby:
  with    - indeksy z migracji V1..V10 (wszystkie)
  without - usuniete WSZYSTKIE indeksy nie-PK i nie-UNIQUE (patrz DROPPED w perf_summary.md);
            indeksy PK i UNIQUE (w tym czesciowy uq_item_stock_per_section) zostaja
  extra   - 'with' + dodatkowe indeksy zdefiniowane w EXTRA_INDEXES (tylko pomiar zapytan)
"""
import argparse
import csv
import statistics
import textwrap
import sys
import time
from pathlib import Path

import psycopg

import db
from report_tex import perf_tex

DBNAME = "magazynownik_perf"
RESULTS = Path(__file__).parent / "results"

# Dodatkowy, sensowny indeks (tryb 'extra'): lista zalegajacych pozyczek (czesciowy, tylko aktywne pozyczki).
EXTRA_INDEXES = [
    "CREATE INDEX idx_x_loan_active_due ON loans (due_date) WHERE status IN ('open','partially_returned')",
]

TABLES = "loan_returns, loan_lines, loans, items, item_models, categories, units, sections, " \
         "sections_types_parents, section_types, app_users, addresses, cities, countries"

N_SECTIONS = 305  # 5 magazynow + 50 regalow + 250 pudelek
N_MODELS = 200


def load_sql(n):
    """Zwraca liste (nazwa_tabeli, sql) - generowanie danych przez generate_series (ziarno: setseed)."""
    users = max(100, n // 10)
    cons = min(n // 10, 40 * N_SECTIONS)
    return [
        ("dictionaries", f"""
INSERT INTO countries(code,name) SELECT 'C'||g, 'Kraj '||g FROM generate_series(0,9) g;
INSERT INTO cities(country_id,name) SELECT 1+g%10, 'Miasto '||g FROM generate_series(0,99) g;
INSERT INTO units(symbol,name,allows_fraction) VALUES ('szt','sztuka',false),('kg','kilogram',true),
  ('m','metr',true),('l','litr',true),('kpl','komplet',false);
INSERT INTO section_types(code,name,can_be_root) VALUES ('WH','Magazyn',true),('SHELF','Regał',false),('BOX','Pudełko',false);
INSERT INTO sections_types_parents VALUES (2,1),(3,2);
INSERT INTO categories(name) SELECT 'Kategoria '||g FROM generate_series(1,20) g;
INSERT INTO item_models(category_id,name,short_name,kind,unit_id,min_quantity)
  SELECT 1+g%20, 'Model '||g, 'M'||g,
         CASE WHEN g<=100 THEN 'serializable' WHEN g<=160 THEN 'returnable' ELSE 'consumable' END::item_kind,
         CASE WHEN g<=160 THEN 1 ELSE 2 END, (g%7)*10
  FROM generate_series(1,{N_MODELS}) g;
INSERT INTO sections(section_name,section_type_id) SELECT 'Magazyn '||g, 1 FROM generate_series(1,5) g;
INSERT INTO sections(parent_section_id,section_name,section_type_id)
  SELECT 1+(g-1)/10, 'Regał '||g, 2 FROM generate_series(1,50) g;
INSERT INTO sections(parent_section_id,section_name,section_type_id)
  SELECT 6+(g-1)/5, 'Pudełko '||g, 3 FROM generate_series(1,250) g;
"""),
        ("addresses", f"INSERT INTO addresses(city_id,postal_code,street,building_number) "
                      f"SELECT 1+g%100, lpad((g%99999)::text,5,'0'), 'Ulica '||(g%500), (g%200+1)::text "
                      f"FROM generate_series(1,{users}) g"),
        ("app_users", f"INSERT INTO app_users(login,password_hash,first_name,last_name,contact_number,address_id,user_type) "
                      f"SELECT 'user'||g, md5(g::text), 'Imie'||(g%300), 'Nazwisko'||(g%900), '+48'||(500000000+g), g, "
                      f"CASE WHEN g<=2 THEN 'admin' WHEN g<=22 THEN 'warehouseman' ELSE 'worker' END::user_type "
                      f"FROM generate_series(1,{users}) g"),
        ("items", f"""
INSERT INTO items(item_model_id,section_id,serial_number,quantity)
  SELECT 161+(g-1)%40, 1+((g-1)/40)%{N_SECTIONS}, NULL, (1+random()*499)::numeric(12,3)
  FROM generate_series(1,{cons}) g;
INSERT INTO items(item_model_id,section_id,serial_number,quantity)
  SELECT m, 1+(random()*{N_SECTIONS - 1})::int, 'SN-'||g,
         CASE WHEN m<=100 THEN 1 ELSE (1+random()*19)::int END
  FROM (SELECT g, 1+(g%160) AS m FROM generate_series({cons + 1},{n}) g) t;
"""),
        ("loans", f"""
INSERT INTO loans(issued_by_id,borrower_id,issued_at,due_date,settled_at,status,remarks)
  SELECT 3+g%20, 23+(random()*{users - 23})::int, ts, (ts + (7+(random()*53)::int) * interval '1 day')::date,
         CASE WHEN st='settled' THEN ts + interval '10 days' END, st, CASE WHEN g%10=0 THEN 'Uwagi '||g END
  FROM (SELECT g, now() - random()*interval '730 days' AS ts,
               (CASE WHEN r<0.30 THEN 'open' WHEN r<0.40 THEN 'partially_returned'
                     WHEN r<0.95 THEN 'settled' ELSE 'cancelled' END)::loan_status AS st
        FROM (SELECT g, random() AS r FROM generate_series(1,{n}) g) a) b
"""),
        ("loan_lines", f"INSERT INTO loan_lines(loan_id,item_id,qty_issued) "
                       f"SELECT 1+(g-1)/2, 1+((g::bigint*7919+13)%{n}), 1+(random()*2)::int "
                       f"FROM generate_series(1,{n}) g"),
        ("loan_returns", """
INSERT INTO loan_returns(loan_line_id,qty,condition,returned_at,received_by_id)
  SELECT ll.id, CASE WHEN l.status='settled' THEN ll.qty_issued ELSE 1 END,
         (CASE WHEN random()<0.9 THEN 'ok' WHEN random()<0.8 THEN 'damaged' ELSE 'lost' END)::return_condition,
         l.issued_at + interval '5 days', 3+(ll.id%20)
  FROM loan_lines ll JOIN loans l ON l.id=ll.loan_id WHERE l.status IN ('settled','partially_returned')
"""),
    ]


def get_secondary_indexes(c):
    return c.execute("""SELECT i.indexrelid::regclass::text, pg_get_indexdef(i.indexrelid)
        FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid JOIN pg_namespace n ON n.oid=t.relnamespace
        WHERE n.nspname='public' AND NOT i.indisunique AND NOT i.indisprimary ORDER BY 1""").fetchall()


def set_indexes(c, base_ddl, with_idx):
    for name, _ in get_secondary_indexes(c):
        c.execute(f"DROP INDEX {name}")
    if with_idx:
        for _, ddl in base_ddl:
            c.execute(ddl)


def plan_nodes(plan, out):
    t = plan["Node Type"]
    if "Scan" in t:
        out.append((t + (f" ({plan['Index Name']})" if "Index Name" in plan else ""), plan.get("Relation Name")))
    for ch in plan.get("Plans", []):
        plan_nodes(ch, out)
    return out


QUERIES = [
    ("Q1", "Pożyczki wg borrower_id (FK)", "SELECT * FROM loans WHERE borrower_id = %(b)s", False),
    ("Q2", "Liczba pożyczek wg statusu (cancelled)", "SELECT count(*) FROM loans WHERE status = 'cancelled'", False),
    ("Q3", "Przedmioty wg section_id", "SELECT * FROM items WHERE section_id = %(s)s", False),
    ("Q4", "JOIN loan_lines-items-item_models dla pożyczki",
     "SELECT ll.id, im.name, i.serial_number, ll.qty_issued FROM loan_lines ll JOIN items i ON i.id=ll.item_id "
     "JOIN item_models im ON im.id=i.item_model_id WHERE ll.loan_id = %(l)s", False),
    ("Q5", "Agregacja: stan magazynowy wg modelu",
     "SELECT item_model_id, sum(quantity) FROM items GROUP BY item_model_id", False),
    ("Q6", "v_available_stock dla jednego przedmiotu", "SELECT * FROM v_available_stock WHERE item_id = %(i)s", False),
    ("Q7", "v_overdue_loans dla jednego pożyczającego",
     "SELECT * FROM v_overdue_loans WHERE borrower_id = %(b)s", False),
    ("Q8", "20 najstarszych zaległych pożyczek (tabela loans)",
     "SELECT id, due_date FROM loans WHERE status IN ('open','partially_returned') AND due_date < CURRENT_DATE "
     "ORDER BY due_date LIMIT 20", False),
    ("Q9", "DELETE jednej pozycji pożyczki (kontrola FK do loan_returns)",
     "DELETE FROM loan_lines WHERE id = %(ll)s", True),
    ("Q10", "UPDATE statusu jednej pożyczki (utrzymanie indeksów)",
     "UPDATE loans SET status = 'cancelled' WHERE id = %(l)s", True),
]


KEY_TABLE = {"Q1": "loans", "Q2": "loans", "Q3": "items", "Q4": "loan_lines", "Q5": "items", "Q6": "items",
             "Q7": "loans", "Q8": "loans", "Q9": "loan_lines", "Q10": "loans"}


def pick_params(c, n):
    p = {"i": n // 2, "l": max(1, n // 8), "s": 100}
    p["b"] = c.execute("SELECT borrower_id FROM loans WHERE status='open' AND due_date < CURRENT_DATE "
                       "ORDER BY id LIMIT 1 OFFSET %s", (min(100, n // 20),)).fetchone()[0]
    p["ll"] = c.execute("SELECT ll.id FROM loan_lines ll JOIN loans l ON l.id=ll.loan_id WHERE l.status='open' "
                        "ORDER BY ll.id LIMIT 1 OFFSET %s", (min(7, n // 50),)).fetchone()[0]
    return p


def run_query(c, qid, sql, params, dml, runs):
    def once():
        t = time.perf_counter()
        if dml:
            c.execute("BEGIN")
            c.execute(sql, params)
            ms = (time.perf_counter() - t) * 1000
            c.execute("ROLLBACK")
            return ms
        c.execute(sql, params).fetchall()
        return (time.perf_counter() - t) * 1000
    try:
        once()  # rozgrzewka
        ts = [once() for _ in range(runs)]
    except psycopg.errors.QueryCanceled:
        c.execute("ROLLBACK") if c.info.transaction_status != psycopg.pq.TransactionStatus.IDLE else None
        return None, None, None, "TIMEOUT", "TIMEOUT"
    # plan
    if dml:
        c.execute("BEGIN")
    plan = c.execute("EXPLAIN (FORMAT JSON) " + sql, params).fetchone()[0][0]["Plan"]
    if dml:
        c.execute("ROLLBACK")
    nodes = plan_nodes(plan, [])
    full = "; ".join(dict.fromkeys(n for n, _ in nodes)) or plan["Node Type"]
    key = next((n for n, rel in nodes if rel == KEY_TABLE[qid]), None)

    return statistics.median(ts), min(ts), max(ts), full, key


def measure_queries(c, n, mode, params, runs, rows, only=None):
    for qid, name, sql, dml in QUERIES:
        if only and qid not in only:
            continue
        med, lo, hi, plan, key = run_query(c, qid, sql, params, dml, runs)
        rows.append(dict(n=n, mode=mode, kind="query", id=qid, name=name, median_ms=med, min_ms=lo, max_ms=hi,
                         plan=plan, plan_key=key))
        print(f"    {qid:<4}{mode:<8}{'' if med is None else f'{med:10.3f} ms'}  {key}", flush=True)


def run(sizes, runs, only=None):
    db.setup_database(DBNAME, log=lambda *_: None)
    c = db.connect(DBNAME, autocommit=True)
    c.cursor_factory = psycopg.ClientCursor
    c.execute("SET statement_timeout = '300s'")
    base_ddl = get_secondary_indexes(c)
    print(f"Indeksy wtorne z migracji: {len(base_ddl)}", flush=True)
    rows = []
    for n in sizes:
        for mode in ("with", "without"):
            print(f"== N={n} tryb={mode}", flush=True)
            c.execute(f"TRUNCATE {TABLES} RESTART IDENTITY CASCADE")
            set_indexes(c, base_ddl, mode == "with")
            c.execute("SELECT setseed(0.42)")
            total = 0.0
            for tbl, sql in load_sql(n):
                t = time.perf_counter()
                c.execute(sql)
                ms = (time.perf_counter() - t) * 1000
                total += ms
                rows.append(dict(n=n, mode=mode, kind="load", id="L_" + tbl, name=f"load {tbl}", median_ms=ms))
            rows.append(dict(n=n, mode=mode, kind="load", id="L_total", name="load total", median_ms=total))
            t = time.perf_counter()
            c.execute("VACUUM (ANALYZE)")
            rows.append(dict(n=n, mode=mode, kind="load", id="L_analyze", name="VACUUM ANALYZE",
                             median_ms=(time.perf_counter() - t) * 1000))
            c.execute("CHECKPOINT")
            print(f"    load total {total / 1000:.1f}s", flush=True)
            params = pick_params(c, n)
            measure_queries(c, n, mode, params, runs, rows, only)
            if mode == "with":
                for ddl in EXTRA_INDEXES:
                    c.execute(ddl)
                c.execute("ANALYZE")
                measure_queries(c, n, "extra", params, runs, rows, only)
            elif not only:
                t = time.perf_counter()
                for _, ddl in base_ddl:
                    c.execute(ddl)
                rows.append(dict(n=n, mode="without", kind="load", id="L_build_idx",
                                 name="budowa indeksów po załadowaniu", median_ms=(time.perf_counter() - t) * 1000))
            if not only:
                save(rows)
    c.close()
    if only:  # podzbior zapytan: podmien tylko pasujace wiersze (n, mode, id), reszta z istniejacego CSV
        new = {(r["n"], r["mode"], r["id"]): r for r in rows if r["kind"] == "query"}
        merged = [new.pop((r["n"], r["mode"], r["id"]), r) for r in read_csv_rows()]
        rows = merged + list(new.values())
        save(rows)
    return rows


def save(rows):
    RESULTS.mkdir(exist_ok=True)
    cols = ["n", "mode", "kind", "id", "name", "median_ms", "min_ms", "max_ms", "plan_key", "plan"]
    with open(RESULTS / "perf_results.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, cols, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow({k: (f"{v:.3f}" if isinstance(v, float) else v) for k, v in r.items()})


def index_by(rows):
    return {(r["n"], r["mode"], r["id"]): r for r in rows}


# Krotkie opisy do tytulow wykresow: (nazwa PL, uproszczone SQL)
QUERY_TITLES = {
    "Q1": ("Pożyczki wg pożyczającego", "SELECT * FROM loans\nWHERE borrower_id = ?"),
    "Q2": ("Liczba anulowanych pożyczek", "SELECT count(*) FROM loans\nWHERE status = 'cancelled'"),
    "Q3": ("Przedmioty w sekcji", "SELECT * FROM items\nWHERE section_id = ?"),
    "Q4": ("Pozycje pożyczki (JOIN 3 tabel)", "SELECT ... FROM loan_lines JOIN items\nJOIN item_models WHERE loan_id = ?"),
    "Q5": ("Stan magazynowy wg modelu", "SELECT item_model_id, sum(quantity)\nFROM items GROUP BY item_model_id"),
    "Q6": ("Widok dostępnych zapasów", "SELECT * FROM v_available_stock\nWHERE item_id = ?"),
    "Q7": ("Widok zaległych pożyczek", "SELECT * FROM v_overdue_loans\nWHERE borrower_id = ?"),
    "Q8": ("20 najstarszych zaległych", "SELECT id, due_date FROM loans WHERE status IN\n('open','partially_returned') AND due_date < now()\nORDER BY due_date LIMIT 20"),
    "Q9": ("Usunięcie pozycji pożyczki", "DELETE FROM loan_lines\nWHERE id = ?"),
    "Q10": ("Zmiana statusu pożyczki", "UPDATE loans SET status = 'cancelled'\nWHERE id = ?"),
}
XTICKS = [1e3, 1e4, 1e5, 1e6]
XLABELS = ["1 tys.", "10 tys.", "100 tys.", "1 mln"]
XLABEL = "liczba rekordów N [szt.]"


def _plain(v, _pos=None):
    return f"{v:g}"


def style_axes(ax):
    from matplotlib import ticker
    ax.set_xscale("log"); ax.set_yscale("log")
    ax.set_xticks(XTICKS); ax.set_xticklabels(XLABELS)
    ax.xaxis.set_minor_formatter(ticker.NullFormatter())
    ax.yaxis.set_major_locator(ticker.LogLocator(base=10, subs=(1.0, 3.0), numticks=20))
    ax.yaxis.set_major_formatter(ticker.FuncFormatter(_plain))
    ax.yaxis.set_minor_formatter(ticker.NullFormatter())
    ax.grid(alpha=.3, which="both")
    ax.tick_params(labelsize=8)


def ensure_yticks(ax, fig):
    """Dla waskiego zakresu Y (< 3 podpisane glowne znaczniki) podpisz tez znaczniki posrednie."""
    from matplotlib import ticker
    fig.canvas.draw()
    lo, hi = ax.get_ylim()
    if sum(lo <= t <= hi for t in ax.get_yticks()) >= 3:
        return
    def lab(v, _pos=None):
        m = v / 10 ** (len(f"{v:e}".split("e")[1]) and int(f"{v:e}".split("e")[1]))
        return f"{v:g}" if round(m) in (1, 2, 3, 4, 5, 6, 8) and lo <= v <= hi else ""
    ax.yaxis.set_minor_locator(ticker.LogLocator(base=10, subs=range(2, 10), numticks=20))
    ax.yaxis.set_minor_formatter(ticker.FuncFormatter(lab))
    ax.tick_params(axis="y", which="minor", labelsize=8)


def plot_charts(rows, sizes):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    ix = index_by(rows)
    col = {"with": "#1f77b4", "without": "#d55e00", "extra": "#2a9d4b"}
    lab = {"with": "z indeksami", "without": "bez indeksów wtórnych",
           "extra": "z indeksami + indeks częściowy idx_x_loan_active_due"}
    sty = {"with": "o-", "without": "o-", "extra": "s--"}
    suptitle = "Mediana czasu wykonania zapytań (5 pomiarów po rozgrzewce), skala logarytmiczna"

    def query_fig(qids, nrows, ncols, figsize, fname):
        fig, axs = plt.subplots(nrows, ncols, figsize=figsize, dpi=200)
        for ax, qid in zip(axs.flat, qids):
            for mode in ("without", "with", "extra"):
                if mode == "extra" and qid != "Q8":
                    continue
                pts = [(n, ix[(n, mode, qid)]["median_ms"]) for n in sizes if (n, mode, qid) in ix]
                pts = [(n, y) for n, y in pts if y is not None]
                if pts:
                    ax.plot(*zip(*pts), sty[mode], color=col[mode], label=lab[mode], ms=4, lw=1.6)
            style_axes(ax)
            ax.margins(y=0.16)
            ys = [y for ln in ax.get_lines() for y in ln.get_ydata()]
            lo, hi = min(ys), max(ys)
            if hi / lo < 30:  # waski zakres: min. ~1.5 dekady, zeby szum nie wygladal na skok
                half = 30 ** 0.5
                c = (lo * hi) ** 0.5
                ax.set_ylim(c / half, c * half)
            ensure_yticks(ax, fig)
            nm, sql = QUERY_TITLES[qid]
            ax.set_title(f"{qid}: {nm}", fontsize=10.5, fontweight="bold", pad=34 if sql.count("\n") > 1 else 26)
            ax.text(0.5, 1.02, sql, transform=ax.transAxes, ha="center", va="bottom",
                    fontsize=7, family="monospace", linespacing=1.2)
            ax.set_ylabel("czas wykonania [ms]", fontsize=9)
            ax.set_xlabel(XLABEL, fontsize=9)
            nmax = max(sizes)
            if (nmax, "with", qid) in ix and (nmax, "without", qid) in ix:
                a, b = ix[(nmax, "with", qid)]["median_ms"], ix[(nmax, "without", qid)]["median_ms"]
                if a and b:
                    sp = b / a
                    txt = f"×{sp:.1f}" if sp >= 1 else f"×{sp:.2f}"
                    ax.text(0.03, 0.95, f"przyspieszenie przy N = 1 mln: {txt}", transform=ax.transAxes, ha="left", va="top",
                            fontsize=8, color=col["without"], fontweight="bold",
                            bbox=dict(boxstyle="round,pad=0.2", fc="white", ec="none", alpha=.85))
        for ax in list(axs.flat)[len(qids):]:
            ax.set_visible(False)
        handles, labels = [], []
        for ax in axs.flat:
            for h, l in zip(*ax.get_legend_handles_labels()):
                if l not in labels:
                    handles.append(h); labels.append(l)
        fig.suptitle(suptitle + "\n(×k przy N = 1 mln: przyspieszenie dzięki indeksom, czas bez indeksów / czas z indeksami)",
                     fontsize=11, y=0.995)
        fig.legend(handles, labels, loc="upper center", bbox_to_anchor=(0.5, 0.93), ncol=3, fontsize=8.5, frameon=False)
        fig.tight_layout(rect=(0, 0, 1, 0.915), h_pad=3.2, w_pad=2)
        fig.savefig(RESULTS / fname, dpi=200); plt.close(fig)

    query_fig([f"Q{i}" for i in range(1, 7)], 3, 2, (10, 12), "perf_queries_1.png")
    query_fig([f"Q{i}" for i in range(7, 11)], 2, 2, (10, 8.5), "perf_queries_2.png")
    (RESULTS / "perf_queries.png").unlink(missing_ok=True)

    # wykres ladowania
    fig, ax = plt.subplots(figsize=(7.5, 5.6), dpi=200)
    sec = lambda n, m, i: ix[(n, m, i)]["median_ms"] / 1000
    ax.plot(sizes, [sec(n, "with", "L_total") for n in sizes], "o-", color=col["with"], label="ładowanie z indeksami")
    ax.plot(sizes, [sec(n, "without", "L_total") for n in sizes], "o-", color=col["without"],
            label="ładowanie bez indeksów wtórnych")
    ax.plot(sizes, [sec(n, "without", "L_total") + sec(n, "without", "L_build_idx") for n in sizes],
            "s--", color="#6a3d9a", label="ładowanie bez indeksów + budowa indeksów po załadowaniu")
    style_axes(ax)
    ax.set_xlabel(XLABEL); ax.set_ylabel("czas ładowania [s]")
    ax.set_title("Czas masowego ładowania danych do wszystkich tabel", fontweight="bold", fontsize=11)
    ax.legend(fontsize=8.5, loc="upper left")
    fig.text(0.5, 0.01, "N = liczba rekordów w tabelach items, loans i loan_lines", ha="center", fontsize=8.5, style="italic")
    fig.tight_layout(rect=(0, 0.04, 1, 1)); fig.savefig(RESULTS / "perf_load.png", dpi=200); plt.close(fig)


def read_csv_rows():
    rows = []
    for r in csv.DictReader(open(RESULTS / "perf_results.csv", encoding="utf-8")):
        r["n"] = int(r["n"])
        for k in ("median_ms", "min_ms", "max_ms"):
            r[k] = float(r[k]) if r.get(k) not in (None, "") else None
        rows.append(r)
    return rows


def report(rows, sizes):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    ix = index_by(rows)
    col = {"with": "#1f77b4", "without": "#d55e00", "extra": "#2a9d4b"}
    lab = {"with": "z indeksami", "without": "bez indeksów wtórnych", "extra": "z indeksami + dodatkowy"}

    plot_charts(rows, sizes)

    # tabele
    trows = [dict(query=f"{q}: {nm}", n=n, ms_with=ix[(n, "with", q)]["median_ms"], ms_without=ix[(n, "without", q)]["median_ms"],
                  plan_with=ix[(n, "with", q)]["plan_key"].split(" (")[0],
                  plan_without=ix[(n, "without", q)]["plan_key"].split(" (")[0])
             for q, nm, _, _ in QUERIES for n in sizes
             if ix[(n, "with", q)]["median_ms"] is not None and ix[(n, "without", q)]["median_ms"] is not None]
    (RESULTS / "perf_table.tex").write_text(perf_tex(trows), encoding="utf-8")

    md = ["# Wyniki testów wydajnościowych\n",
          f"Rozmiary N: {', '.join(f'{n:,}' for n in sizes)}. Mediana z kolejnych uruchomień po rozgrzewce, czasy w ms.\n",
          "Tryby: **z indeksami** = indeksy z migracji; **bez indeksów** = usunięte indeksy nie-PK i nie-UNIQUE "
          "(PK oraz UNIQUE, w tym częściowy `uq_item_stock_per_section`, pozostają); **extra** = z indeksami + indeksy dodatkowe.\n",
          "## Usunięte indeksy (tryb „bez indeksów”)\n"]
    md += [f"- `{ddl}`" for _, ddl in INDEX_DDL] + ["", "Dodatkowy indeks (tryb extra):\n"] + [f"- `{d}`" for d in EXTRA_INDEXES]
    md += ["", "## Ładowanie danych [ms]\n", "| N | z indeksami | bez indeksów | budowa indeksów po | VACUUM ANALYZE |", "|---|---|---|---|---|"]
    for n in sizes:
        md.append(f"| {n:,} | {ix[(n,'with','L_total')]['median_ms']:.0f} | {ix[(n,'without','L_total')]['median_ms']:.0f} | "
                  f"{ix[(n,'without','L_build_idx')]['median_ms']:.0f} | {ix[(n,'with','L_analyze')]['median_ms']:.0f} |")
    md += ["", "## Zapytania [ms] (plan: z indeksami / bez)\n", "| Zapytanie | N | z indeks. | bez indeks. | przysp. | plan z | plan bez |",
           "|---|---|---|---|---|---|---|"]
    for q, nm, _, _ in QUERIES:
        for n in sizes:
            a, b = ix[(n, "with", q)], ix[(n, "without", q)]
            if a["median_ms"] is None or b["median_ms"] is None:
                md.append(f"| {q} {nm} | {n:,} | {'TIMEOUT' if a['median_ms'] is None else f'{a['median_ms']:.3f}'} | "
                          f"{'TIMEOUT' if b['median_ms'] is None else f'{b['median_ms']:.3f}'} | - | {a['plan_key']} | {b['plan_key']} |")
                continue
            md.append(f"| {q} {nm} | {n:,} | {a['median_ms']:.3f} | {b['median_ms']:.3f} | {b['median_ms']/a['median_ms']:.1f}x | "
                      f"{a['plan_key']} | {b['plan_key']} |")
    md += ["", "Q8 z dodatkowym indeksem (extra):\n", "| N | z indeksami | extra | plan extra |", "|---|---|---|---|"]
    for n in sizes:
        a, e = ix[(n, "with", "Q8")], ix[(n, "extra", "Q8")]
        md.append(f"| {n:,} | {a['median_ms']:.3f} | {e['median_ms']:.3f} | {e['plan_key']} |")
    (RESULTS / "perf_summary.md").write_text("\n".join(md) + "\n", encoding="utf-8")


INDEX_DDL = []


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--sizes", default="1000,10000,100000,1000000")
    ap.add_argument("--runs", type=int, default=5)
    ap.add_argument("--queries", default="", help="podzbior zapytan, np. Q4 lub Q4,Q8 (wyniki scalane z CSV)")
    ap.add_argument("--report-only", action="store_true")
    ap.add_argument("--plot-only", action="store_true", help="tylko wykresy z results/perf_results.csv (bez bazy)")
    a = ap.parse_args()
    sizes = [int(x) for x in a.sizes.split(",")]
    t0 = time.time()
    if a.plot_only:
        plot_charts(read_csv_rows(), sizes)
        print("Wykresy zapisane w", RESULTS)
        sys.exit(0)
    if a.report_only:
        rows = read_csv_rows()
    else:
        rows = run(sizes, a.runs, set(a.queries.split(",")) if a.queries else None)
    # lista usunietych indeksow do raportu (pobierana z swiezo zbudowanej bazy migracji)
    with db.connect(DBNAME, autocommit=True) as c:
        INDEX_DDL[:] = get_secondary_indexes(c)
    report(rows, sizes)
    print(f"Gotowe w {time.time() - t0:.0f}s")
