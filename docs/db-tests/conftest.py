"""Fixtury pytest + zbieranie wynikow do results/functional_results.csv i functional_table.tex."""
import csv
from pathlib import Path

import pytest

import db
from report_tex import functional_tex

RESULTS = Path(__file__).parent / "results"
COLLECTED = []
DBNAME = "magazynownik"


class Rec:
    actual = None


def case(cid, category, description, expected):
    def deco(fn):
        fn.case = (cid, category, description, expected)
        return fn
    return deco


@pytest.fixture(scope="session")
def ids():
    """Swieza baza + dane seed (zatwierdzone), na ktorych pracuja testy (w transakcjach z rollbackiem)."""
    db.setup_database(DBNAME, log=lambda *_: None)
    d = {}
    with db.connect(DBNAME, autocommit=True) as c:
        def ins(key, sql, *p):
            d[key] = c.execute(sql + " RETURNING id", p).fetchone()[0]
        ins("country", "INSERT INTO countries(code,name) VALUES ('PL','Polska')")
        ins("city", "INSERT INTO cities(country_id,name) VALUES (%s,'Wrocław')", d["country"])
        ins("addr", "INSERT INTO addresses(city_id,postal_code,street,building_number) "
                    "VALUES (%s,'50-001','Główna','1')", d["city"])
        for k, t in (("adm", "admin"), ("wh", "warehouseman"), ("w1", "worker"), ("w2", "worker")):
            ins(k, "INSERT INTO app_users(login,password_hash,first_name,last_name,address_id,user_type) "
                   "VALUES (%s,'x','Jan','Kowalski',%s,%s)", k, d["addr"], t)
        ins("u_szt", "INSERT INTO units(symbol,name) VALUES ('szt','sztuka')")
        ins("u_kg", "INSERT INTO units(symbol,name,allows_fraction) VALUES ('kg','kilogram',true)")
        ins("t_wh", "INSERT INTO section_types(code,name,can_be_root) VALUES ('WH','Magazyn',true)")
        ins("t_shelf", "INSERT INTO section_types(code,name) VALUES ('SHELF','Regał')")
        ins("t_box", "INSERT INTO section_types(code,name) VALUES ('BOX','Pudełko')")
        c.execute("INSERT INTO sections_types_parents VALUES (%s,%s),(%s,%s)",
                  (d["t_shelf"], d["t_wh"], d["t_box"], d["t_shelf"]))
        ins("sec_A", "INSERT INTO sections(section_name,section_type_id) VALUES ('A',%s)", d["t_wh"])
        ins("sec_B", "INSERT INTO sections(parent_section_id,section_name,section_type_id) VALUES (%s,'B',%s)",
            d["sec_A"], d["t_shelf"])
        ins("sec_C", "INSERT INTO sections(parent_section_id,section_name,section_type_id) VALUES (%s,'C',%s)",
            d["sec_B"], d["t_box"])
        ins("cat", "INSERT INTO categories(name) VALUES ('Narzędzia')")

        def model(key, name, short, kind, unit, minq):
            ins(key, "INSERT INTO item_models(category_id,name,short_name,kind,unit_id,min_quantity) "
                     "VALUES (%s,%s,%s,%s,%s,%s)", d["cat"], name, short, kind, d[unit], minq)
        model("m_drill", "Wiertarka", "WIERT", "serializable", "u_szt", 0)
        model("m_screw", "Śruby M6", "SRM6", "consumable", "u_kg", 100)
        model("m_helmet", "Kask", "KASK", "returnable", "u_szt", 5)
        model("m_none", "Brak towaru", "BRAK", "returnable", "u_szt", 3)

        def item(key, model_, sec, serial, qty):
            ins(key, "INSERT INTO items(item_model_id,section_id,serial_number,quantity) VALUES (%s,%s,%s,%s)",
                d[model_], d[sec], serial, qty)
        item("i_drill1", "m_drill", "sec_B", "SN-1", 1)
        item("i_drill2", "m_drill", "sec_B", "SN-2", 1)
        item("i_screw", "m_screw", "sec_C", None, 50)
        item("i_helmet", "m_helmet", "sec_C", None, 10)
    return d


@pytest.fixture
def su(ids):
    c = db.connect(DBNAME)
    c.execute("SELECT 1")
    yield c
    c.rollback()
    c.close()


@pytest.fixture
def as_role(ids):
    conns = []

    def make(role):
        c = db.connect(DBNAME, user=role)
        c.execute("SELECT 1")
        conns.append(c)
        return c
    yield make
    for c in conns:
        c.rollback()
        c.close()


@pytest.fixture
def rec():
    return Rec()


@pytest.fixture(autouse=True)
def _bind_rec(request, rec):
    request.node._rec = rec


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    out = yield
    rep = out.get_result()
    fn = getattr(item, "function", None)
    meta = getattr(fn, "case", None)
    if meta is None or rep.when not in ("call", "setup"):
        return
    if rep.when == "setup" and rep.passed:
        return
    r = getattr(item, "_rec", None)
    cid, cat, desc, exp = meta
    if rep.passed:
        actual, status = (r.actual if r and r.actual else "zgodnie z oczekiwaniem"), "PASS"
    else:
        msg = str(call.excinfo.value).strip().splitlines()[0] if call.excinfo else "błąd"
        actual, status = msg[:300], "FAIL"
    COLLECTED.append((cid, cat, desc, exp, actual, status))


def pytest_sessionfinish(session):
    if not COLLECTED:
        return
    RESULTS.mkdir(exist_ok=True)
    rows = sorted(COLLECTED, key=lambda r: r[0])
    with open(RESULTS / "functional_results.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["id", "category", "description_pl", "expected", "actual", "status"])
        w.writerows(rows)
    (RESULTS / "functional_table.tex").write_text(functional_tex(rows), encoding="utf-8")
