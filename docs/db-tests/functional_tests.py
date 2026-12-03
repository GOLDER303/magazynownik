"""Testy funkcjonalne bazy Magazynownik (PostgreSQL, migracje V1..V10).
Uruchomienie: python functional_tests.py  (lub: pytest)."""
import sys
from decimal import Decimal as D

import psycopg
import pytest
from psycopg import errors as E

from conftest import case
from db import connect, expect


def new_loan(c, ids, item, qty, status="open", due=None):
    lid = c.execute("INSERT INTO loans(issued_by_id,borrower_id,status,due_date) VALUES (%s,%s,%s,%s) RETURNING id",
                    (ids["wh"], ids["w1"], status, due)).fetchone()[0]
    ll = c.execute("INSERT INTO loan_lines(loan_id,item_id,qty_issued) VALUES (%s,%s,%s) RETURNING id",
                   (lid, item, qty)).fetchone()[0]
    return lid, ll


def ret(c, ids, line, qty):
    c.execute("INSERT INTO loan_returns(loan_line_id,qty,received_by_id) VALUES (%s,%s,%s)", (line, qty, ids["wh"]))


def avail(c, item):
    return c.execute("SELECT fn_get_item_available_qty(%s)", (item,)).fetchone()[0]


# ------------------------------------------------------------------ ROLE / UPRAWNIENIA
CAT = "Role i uprawnienia"


@case("R01", CAT, "admin może wstawić użytkownika do app_users", "INSERT zakończony sukcesem")
def test_r01(as_role, ids):
    c = as_role("admin")
    n = c.execute("INSERT INTO app_users(login,password_hash,first_name,last_name,address_id,user_type) "
                  "VALUES ('nowy','h','A','B',%s,'worker')", (ids["addr"],)).rowcount
    assert n == 1


@case("R02", CAT, "admin może zmodyfikować (UPDATE) użytkownika w app_users", "UPDATE 1 wiersza")
def test_r02(as_role, ids):
    c = as_role("admin")
    assert c.execute("UPDATE app_users SET first_name='Zmiana' WHERE id=%s", (ids["w1"],)).rowcount == 1


@case("R03", CAT, "admin może modyfikować słowniki adresowe (cities, countries, addresses)", "INSERT/UPDATE bez błędu")
def test_r03(as_role, ids):
    c = as_role("admin")
    cid = c.execute("INSERT INTO countries(code,name) VALUES ('DE','Niemcy') RETURNING id").fetchone()[0]
    c.execute("INSERT INTO cities(country_id,name) VALUES (%s,'Berlin')", (cid,))
    assert c.execute("UPDATE addresses SET street='Nowa' WHERE id=%s", (ids["addr"],)).rowcount == 1


@case("R04", CAT, "admin NIE może wstawiać do items", "InsufficientPrivilege")
def test_r04(as_role, ids):
    expect(as_role("admin"), E.InsufficientPrivilege,
           "INSERT INTO items(item_model_id,section_id,serial_number) VALUES (%s,%s,'X')",
           (ids["m_drill"], ids["sec_B"]))


@case("R05", CAT, "admin NIE może modyfikować ani czytać items (UPDATE, SELECT)", "InsufficientPrivilege x2")
def test_r05(as_role, ids):
    c = as_role("admin")
    expect(c, E.InsufficientPrivilege, "UPDATE items SET quantity=5")
    expect(c, E.InsufficientPrivilege, "SELECT * FROM items")


@case("R06", CAT, "warehouseman może czytać (SELECT) app_users", "SELECT zwraca wiersze")
def test_r06(as_role, ids):
    assert as_role("warehouseman").execute("SELECT count(*) FROM app_users").fetchone()[0] >= 4


@case("R07", CAT, "warehouseman NIE może wstawiać do app_users", "InsufficientPrivilege")
def test_r07(as_role, ids):
    expect(as_role("warehouseman"), E.InsufficientPrivilege,
           "INSERT INTO app_users(login,password_hash,first_name,last_name,address_id,user_type) "
           "VALUES ('h','h','A','B',%s,'worker')", (ids["addr"],))


@case("R08", CAT, "warehouseman NIE może zmodyfikować ani usunąć app_users", "InsufficientPrivilege x2")
def test_r08(as_role, ids):
    c = as_role("warehouseman")
    expect(c, E.InsufficientPrivilege, "UPDATE app_users SET first_name='X'")
    expect(c, E.InsufficientPrivilege, "DELETE FROM app_users")


@case("R09", CAT, "warehouseman może wstawić item (INSERT) i go zmodyfikować (UPDATE)", "INSERT 1, UPDATE 1")
def test_r09(as_role, ids):
    c = as_role("warehouseman")
    iid = c.execute("INSERT INTO items(item_model_id,section_id,serial_number,quantity) "
                    "VALUES (%s,%s,'SN-NEW',1) RETURNING id", (ids["m_drill"], ids["sec_B"])).fetchone()[0]
    assert c.execute("UPDATE items SET quantity=2 WHERE id=%s", (iid,)).rowcount == 1


@case("R10", CAT, "warehouseman może wstawić pożyczkę i pozycję oraz zmienić status pożyczki",
      "INSERT loans/loan_lines/loan_returns oraz UPDATE loans bez błędu")
def test_r10(as_role, ids):
    c = as_role("warehouseman")
    lid, ll = new_loan(c, ids, ids["i_helmet"], 1)
    ret(c, ids, ll, 1)
    assert c.execute("UPDATE loans SET status='settled', settled_at=now() WHERE id=%s", (lid,)).rowcount == 1


@case("R11", CAT, "warehouseman może zarządzać katalogiem i lokalizacjami (categories, units, sections...)",
      "INSERT bez błędu")
def test_r11(as_role, ids):
    c = as_role("warehouseman")
    c.execute("INSERT INTO categories(name) VALUES ('Nowa')")
    c.execute("INSERT INTO units(symbol,name) VALUES ('m','metr')")
    c.execute("INSERT INTO sections(parent_section_id,section_name,section_type_id) VALUES (%s,'B2',%s)",
              (ids["sec_A"], ids["t_shelf"]))


@case("R12", CAT, "warehouseman może czytać wszystkie 4 widoki (v_*)", "SELECT z widoków bez błędu")
def test_r12(as_role, ids):
    c = as_role("warehouseman")
    for v in ("v_available_stock", "v_overdue_loans", "v_low_stock_alerts", "v_section_tree"):
        c.execute(f"SELECT * FROM {v}").fetchall()


@case("R13", CAT, "warehouseman NIE może czytać addresses/cities/countries", "InsufficientPrivilege")
def test_r13(as_role, ids):
    c = as_role("warehouseman")
    for t in ("addresses", "cities", "countries"):
        expect(c, E.InsufficientPrivilege, f"SELECT * FROM {t}")


@case("R14", CAT, "user może czytać items", "SELECT zwraca wiersze")
def test_r14(as_role, ids):
    assert as_role("user").execute("SELECT count(*) FROM items").fetchone()[0] == 4


@case("R15", CAT, "user NIE może wykonać INSERT/UPDATE/DELETE na items", "InsufficientPrivilege x3")
def test_r15(as_role, ids):
    c = as_role("user")
    expect(c, E.InsufficientPrivilege, "INSERT INTO items(item_model_id,section_id,serial_number) VALUES (%s,%s,'Z')",
           (ids["m_drill"], ids["sec_B"]))
    expect(c, E.InsufficientPrivilege, "UPDATE items SET quantity=9")
    expect(c, E.InsufficientPrivilege, "DELETE FROM items")


@case("R16", CAT, "user NIE może czytać addresses (dane osobowe)", "InsufficientPrivilege")
def test_r16(as_role, ids):
    expect(as_role("user"), E.InsufficientPrivilege, "SELECT * FROM addresses")


@case("R17", CAT, "user może czytać loans, loan_lines, categories, units, item_models, app_users",
      "SELECT bez błędu")
def test_r17(as_role, ids):
    c = as_role("user")
    for t in ("loans", "loan_lines", "categories", "units", "item_models", "app_users"):
        c.execute(f"SELECT * FROM {t}").fetchall()


@case("R18", CAT, "user NIE może pisać do loans ani czytać loan_returns/sections/widoków (zgodnie z V10)",
      "InsufficientPrivilege")
def test_r18(as_role, ids):
    c = as_role("user")
    expect(c, E.InsufficientPrivilege, "INSERT INTO loans(issued_by_id,borrower_id) VALUES (%s,%s)",
           (ids["wh"], ids["w1"]))
    for t in ("loan_returns", "sections", "v_available_stock"):
        expect(c, E.InsufficientPrivilege, f"SELECT * FROM {t}")


@case("R19", CAT, "admin NIE może czytać loans ani sections (brak uprawnień)", "InsufficientPrivilege")
def test_r19(as_role, ids):
    c = as_role("admin")
    expect(c, E.InsufficientPrivilege, "SELECT * FROM loans")
    expect(c, E.InsufficientPrivilege, "SELECT * FROM sections")


@case("R20", CAT, "role admin/warehouseman/user to LOGIN, bez SUPERUSER/CREATEDB/CREATEROLE",
      "rolcanlogin=t, pozostałe f")
def test_r20(su):
    rows = su.execute("SELECT rolname,rolcanlogin,rolsuper,rolcreatedb,rolcreaterole FROM pg_roles "
                      "WHERE rolname IN ('admin','warehouseman','user') ORDER BY 1").fetchall()
    assert len(rows) == 3 and all(r[1] and not r[2] and not r[3] and not r[4] for r in rows), rows


@case("R21", CAT, "logowanie z błędnym hasłem jest odrzucane", "OperationalError")
def test_r21(ids):
    with pytest.raises(psycopg.OperationalError):
        connect("magazynownik", user="admin", password="zle_haslo")


# ------------------------------------------------------------------ TRIGGER items
CAT = "Wyzwalacz: numer seryjny"


@case("T01", CAT, "model serializable bez numeru seryjnego -> błąd", "CheckViolation")
def test_t01(su, ids):
    e = expect(su, E.CheckViolation, "INSERT INTO items(item_model_id,section_id) VALUES (%s,%s)",
               (ids["m_drill"], ids["sec_B"]))
    assert "seryjny" in str(e)


@case("T02", CAT, "model serializable z pustym/białym numerem seryjnym -> błąd", "CheckViolation x2")
def test_t02(su, ids):
    for s in ("", "   "):
        expect(su, E.CheckViolation, "INSERT INTO items(item_model_id,section_id,serial_number) VALUES (%s,%s,%s)",
               (ids["m_drill"], ids["sec_B"], s))


@case("T03", CAT, "model consumable z numerem seryjnym -> błąd", "CheckViolation")
def test_t03(su, ids):
    e = expect(su, E.CheckViolation, "INSERT INTO items(item_model_id,section_id,serial_number) VALUES (%s,%s,'S1')",
               (ids["m_screw"], ids["sec_B"]))
    assert "seryjnego" in str(e)


@case("T04", CAT, "poprawne wstawienia: serializable z serią, consumable bez serii, returnable z serią i bez",
      "4 x INSERT OK")
def test_t04(su, ids):
    q = "INSERT INTO items(item_model_id,section_id,serial_number,quantity) VALUES (%s,%s,%s,1)"
    su.execute(q, (ids["m_drill"], ids["sec_B"], "SN-OK"))
    su.execute(q, (ids["m_screw"], ids["sec_B"], None))
    su.execute(q, (ids["m_helmet"], ids["sec_B"], "K-1"))
    su.execute(q, (ids["m_helmet"], ids["sec_B"], None))


@case("T05", CAT, "UPDATE serial_number na NULL dla modelu serializable -> błąd", "CheckViolation")
def test_t05(su, ids):
    expect(su, E.CheckViolation, "UPDATE items SET serial_number=NULL WHERE id=%s", (ids["i_drill1"],))


@case("T06", CAT, "UPDATE item_model_id na model serializable bez serii -> błąd", "CheckViolation")
def test_t06(su, ids):
    expect(su, E.CheckViolation, "UPDATE items SET item_model_id=%s WHERE id=%s", (ids["m_drill"], ids["i_helmet"]))


@case("T07", CAT, "UPDATE serial_number na consumable -> błąd", "CheckViolation")
def test_t07(su, ids):
    expect(su, E.CheckViolation, "UPDATE items SET serial_number='X' WHERE id=%s", (ids["i_screw"],))


# ------------------------------------------------------------------ TRIGGER sections
CAT = "Wyzwalacz: zagnieżdżanie sekcji"
INS_SEC = "INSERT INTO sections(parent_section_id,section_name,section_type_id) VALUES (%s,%s,%s) RETURNING id"


@case("S01", CAT, "typ bez can_be_root jako sekcja główna -> błąd", "CheckViolation")
def test_s01(su, ids):
    e = expect(su, E.CheckViolation, INS_SEC, (None, "Rzut", ids["t_shelf"]))
    assert "główną" in str(e)


@case("S02", CAT, "niedozwolone zagnieżdżenie typów (BOX bezpośrednio w WH) -> błąd", "CheckViolation")
def test_s02(su, ids):
    e = expect(su, E.CheckViolation, INS_SEC, (ids["sec_A"], "Pud", ids["t_box"]))
    assert "nie może znajdować się" in str(e)


@case("S03", CAT, "poprawne drzewo: WH > SHELF > BOX oraz drugi korzeń WH", "INSERT OK")
def test_s03(su, ids):
    r = su.execute(INS_SEC, (None, "A2", ids["t_wh"])).fetchone()[0]
    s = su.execute(INS_SEC, (r, "S", ids["t_shelf"])).fetchone()[0]
    su.execute(INS_SEC, (s, "P", ids["t_box"]))


@case("S04", CAT, "UPDATE: przeniesienie sekcji pod potomka (cykl) -> błąd", "CheckViolation (cykl)")
def test_s04(su, ids):
    su.execute("INSERT INTO sections_types_parents VALUES (%s,%s)", (ids["t_shelf"], ids["t_shelf"]))
    s1 = su.execute(INS_SEC, (ids["sec_A"], "S1", ids["t_shelf"])).fetchone()[0]
    s2 = su.execute(INS_SEC, (s1, "S2", ids["t_shelf"])).fetchone()[0]
    s3 = su.execute(INS_SEC, (s2, "S3", ids["t_shelf"])).fetchone()[0]
    e = expect(su, E.CheckViolation, "UPDATE sections SET parent_section_id=%s WHERE id=%s", (s3, s1))
    assert "cykl" in str(e)


@case("S05", CAT, "UPDATE: sekcja jako własny rodzic (cykl długości 1) -> błąd", "CheckViolation")
def test_s05(su, ids):
    su.execute("INSERT INTO sections_types_parents VALUES (%s,%s)", (ids["t_shelf"], ids["t_shelf"]))
    expect(su, E.CheckViolation, "UPDATE sections SET parent_section_id=id WHERE id=%s", (ids["sec_B"],))


@case("S06", CAT, "UPDATE: poprawne przeniesienie sekcji w obrębie dozwolonych typów", "UPDATE 1")
def test_s06(su, ids):
    b2 = su.execute(INS_SEC, (ids["sec_A"], "B2", ids["t_shelf"])).fetchone()[0]
    assert su.execute("UPDATE sections SET parent_section_id=%s WHERE id=%s", (b2, ids["sec_C"])).rowcount == 1


@case("S07", CAT, "UPDATE: zmiana typu korzenia na typ bez can_be_root -> błąd", "CheckViolation")
def test_s07(su, ids):
    expect(su, E.CheckViolation, "UPDATE sections SET section_type_id=%s WHERE id=%s", (ids["t_shelf"], ids["sec_A"]))


@case("S08", CAT, "UPDATE: zmiana typu dziecka na niedozwolony dla rodzica -> błąd", "CheckViolation")
def test_s08(su, ids):
    expect(su, E.CheckViolation, "UPDATE sections SET section_type_id=%s WHERE id=%s", (ids["t_wh"], ids["sec_B"]))


# ------------------------------------------------------------------ CONSTRAINTS
CAT = "Ograniczenia"


@case("C01", CAT, "CHECK: items.quantity < 0 -> błąd", "CheckViolation ck_item_quantity")
def test_c01(su, ids):
    e = expect(su, E.CheckViolation, "UPDATE items SET quantity=-1 WHERE id=%s", (ids["i_helmet"],))
    assert e.diag.constraint_name == "ck_item_quantity"


@case("C02", CAT, "CHECK: loan_lines.qty_issued <= 0 -> błąd", "CheckViolation ck_loan_line_qty x2")
def test_c02(su, ids):
    lid, _ = new_loan(su, ids, ids["i_helmet"], 1)
    for q in (0, -2):
        e = expect(su, E.CheckViolation, "INSERT INTO loan_lines(loan_id,item_id,qty_issued) VALUES (%s,%s,%s)",
                   (lid, ids["i_drill1"], q))
        assert e.diag.constraint_name == "ck_loan_line_qty"


@case("C03", CAT, "CHECK: loan_returns.qty <= 0 -> błąd", "CheckViolation ck_loan_return_qty")
def test_c03(su, ids):
    _, ll = new_loan(su, ids, ids["i_helmet"], 1)
    e = expect(su, E.CheckViolation,
               "INSERT INTO loan_returns(loan_line_id,qty,received_by_id) VALUES (%s,0,%s)", (ll, ids["wh"]))
    assert e.diag.constraint_name == "ck_loan_return_qty"


@case("C04", CAT, "CHECK: item_models.min_quantity < 0 -> błąd", "CheckViolation ck_item_model_min_qty")
def test_c04(su, ids):
    e = expect(su, E.CheckViolation,
               "INSERT INTO item_models(category_id,name,short_name,kind,unit_id,min_quantity) "
               "VALUES (%s,'N','N','returnable',%s,-1)", (ids["cat"], ids["u_szt"]))
    assert e.diag.constraint_name == "ck_item_model_min_qty"


@case("C05", CAT, "CHECK: categories - kategoria nie może być własnym rodzicem", "CheckViolation ck_category_not_own_parent")
def test_c05(su, ids):
    e = expect(su, E.CheckViolation, "UPDATE categories SET parent_id=id WHERE id=%s", (ids["cat"],))
    assert e.diag.constraint_name == "ck_category_not_own_parent"


@case("C06", CAT, "CHECK: sections - sekcja nie może być własnym rodzicem (przy wyłączonym wyzwalaczu, "
                  "bo wyzwalacz BEFORE przechwytuje ten przypadek wcześniej)",
      "CheckViolation ck_section_not_own_parent")
def test_c06(su, ids):
    su.execute("ALTER TABLE sections DISABLE TRIGGER trg_validate_section_nesting")
    e = expect(su, E.CheckViolation, "UPDATE sections SET parent_section_id=id WHERE id=%s", (ids["sec_B"],))
    assert e.diag.constraint_name == "ck_section_not_own_parent"


@case("C07", CAT, "UNIQUE: duplikat app_users.login -> błąd", "UniqueViolation uq_app_user_login")
def test_c07(su, ids):
    e = expect(su, E.UniqueViolation,
               "INSERT INTO app_users(login,password_hash,first_name,last_name,address_id,user_type) "
               "VALUES ('adm','h','A','B',%s,'worker')", (ids["addr"],))
    assert e.diag.constraint_name == "uq_app_user_login"


@case("C08", CAT, "UNIQUE: ten sam numer seryjny dla tego samego modelu -> błąd", "UniqueViolation uq_item_model_serial")
def test_c08(su, ids):
    e = expect(su, E.UniqueViolation,
               "INSERT INTO items(item_model_id,section_id,serial_number) VALUES (%s,%s,'SN-1')",
               (ids["m_drill"], ids["sec_B"]))
    assert e.diag.constraint_name == "uq_item_model_serial"


@case("C09", CAT, "UNIQUE: ten sam numer seryjny dla RÓŻNYCH modeli jest dozwolony", "INSERT OK")
def test_c09(su, ids):
    su.execute("INSERT INTO items(item_model_id,section_id,serial_number) VALUES (%s,%s,'SN-1')",
               (ids["m_helmet"], ids["sec_B"]))


@case("C10", CAT, "częściowy UNIQUE uq_item_stock_per_section: drugi stan (bez serii) tego samego modelu w tej samej "
                  "sekcji -> błąd", "UniqueViolation uq_item_stock_per_section")
def test_c10(su, ids):
    e = expect(su, E.UniqueViolation,
               "INSERT INTO items(item_model_id,section_id,quantity) VALUES (%s,%s,1)",
               (ids["m_helmet"], ids["sec_C"]))
    assert e.diag.constraint_name == "uq_item_stock_per_section"


@case("C11", CAT, "częściowy UNIQUE nie blokuje stanu bez serii w INNEJ sekcji ani wielu pozycji z serią",
      "INSERT OK")
def test_c11(su, ids):
    su.execute("INSERT INTO items(item_model_id,section_id,quantity) VALUES (%s,%s,1)", (ids["m_helmet"], ids["sec_B"]))
    su.execute("INSERT INTO items(item_model_id,section_id,serial_number) VALUES (%s,%s,'K1'),(%s,%s,'K2')",
               (ids["m_helmet"], ids["sec_C"], ids["m_helmet"], ids["sec_C"]))


@case("C12", CAT, "UNIQUE: duplikat countries.code, units.symbol, item_models.name -> błąd", "UniqueViolation x3")
def test_c12(su, ids):
    expect(su, E.UniqueViolation, "INSERT INTO countries(code,name) VALUES ('PL','X')")
    expect(su, E.UniqueViolation, "INSERT INTO units(symbol,name) VALUES ('szt','X')")
    expect(su, E.UniqueViolation,
           "INSERT INTO item_models(category_id,name,short_name,kind,unit_id) VALUES (%s,'Kask','Z','returnable',%s)",
           (ids["cat"], ids["u_szt"]))


@case("C13", CAT, "UNIQUE: ta sama para (loan_id, item_id) w loan_lines -> błąd", "UniqueViolation uq_loan_line_loan_item")
def test_c13(su, ids):
    lid, _ = new_loan(su, ids, ids["i_helmet"], 1)
    e = expect(su, E.UniqueViolation, "INSERT INTO loan_lines(loan_id,item_id,qty_issued) VALUES (%s,%s,1)",
               (lid, ids["i_helmet"]))
    assert e.diag.constraint_name == "uq_loan_line_loan_item"


@case("C14", CAT, "UNIQUE NULLS NOT DISTINCT: dwie kategorie główne o tej samej nazwie -> błąd",
      "UniqueViolation uq_category_parent_name")
def test_c14(su, ids):
    e = expect(su, E.UniqueViolation, "INSERT INTO categories(name) VALUES ('Narzędzia')")
    assert e.diag.constraint_name == "uq_category_parent_name"


@case("C15", CAT, "FK: pożyczka z nieistniejącym borrower_id / issued_by_id -> błąd", "ForeignKeyViolation x2")
def test_c15(su, ids):
    expect(su, E.ForeignKeyViolation, "INSERT INTO loans(issued_by_id,borrower_id) VALUES (%s,999999)", (ids["wh"],))
    expect(su, E.ForeignKeyViolation, "INSERT INTO loans(issued_by_id,borrower_id) VALUES (999999,%s)", (ids["w1"],))


@case("C16", CAT, "FK: item w nieistniejącej sekcji / nieistniejącego modelu -> błąd", "ForeignKeyViolation x2")
def test_c16(su, ids):
    expect(su, E.ForeignKeyViolation,
           "INSERT INTO items(item_model_id,section_id,quantity) VALUES (%s,999999,1)", (ids["m_helmet"],))
    expect(su, E.ForeignKeyViolation,
           "INSERT INTO items(item_model_id,section_id,quantity) VALUES (999999,%s,1)", (ids["sec_B"],))


@case("C17", CAT, "FK: usunięcie rekordu referencjonowanego (kraj z miastem, item z pozycją pożyczki) -> błąd",
      "ForeignKeyViolation x2")
def test_c17(su, ids):
    new_loan(su, ids, ids["i_helmet"], 1)
    expect(su, E.ForeignKeyViolation, "DELETE FROM countries WHERE id=%s", (ids["country"],))
    expect(su, E.ForeignKeyViolation, "DELETE FROM items WHERE id=%s", (ids["i_helmet"],))


@case("C18", CAT, "FK: użytkownik z nieistniejącym adresem / zwrot z nieistniejącą pozycją -> błąd",
      "ForeignKeyViolation x2")
def test_c18(su, ids):
    expect(su, E.ForeignKeyViolation,
           "INSERT INTO app_users(login,password_hash,first_name,last_name,address_id,user_type) "
           "VALUES ('q','h','A','B',999999,'worker')")
    expect(su, E.ForeignKeyViolation,
           "INSERT INTO loan_returns(loan_line_id,qty,received_by_id) VALUES (999999,1,%s)", (ids["wh"],))


@case("C19", CAT, "NOT NULL: app_users.login, items.item_model_id, loans.borrower_id, sections.section_name",
      "NotNullViolation x4")
def test_c19(su, ids):
    expect(su, E.NotNullViolation,
           "INSERT INTO app_users(login,password_hash,first_name,last_name,address_id,user_type) "
           "VALUES (NULL,'h','A','B',%s,'worker')", (ids["addr"],))
    expect(su, E.NotNullViolation, "INSERT INTO items(item_model_id,section_id) VALUES (NULL,%s)", (ids["sec_B"],))
    expect(su, E.NotNullViolation, "INSERT INTO loans(issued_by_id,borrower_id) VALUES (%s,NULL)", (ids["wh"],))
    expect(su, E.NotNullViolation, "INSERT INTO sections(section_name,section_type_id) VALUES (NULL,%s)",
           (ids["t_wh"],))


@case("C20", CAT, "typ ENUM: niedozwolona wartość user_type / loan_status / item_kind -> błąd",
      "InvalidTextRepresentation x3")
def test_c20(su, ids):
    expect(su, E.InvalidTextRepresentation,
           "INSERT INTO app_users(login,password_hash,first_name,last_name,address_id,user_type) "
           "VALUES ('q','h','A','B',%s,'superadmin')", (ids["addr"],))
    expect(su, E.InvalidTextRepresentation, "INSERT INTO loans(issued_by_id,borrower_id,status) VALUES (%s,%s,'xx')",
           (ids["wh"], ids["w1"]))
    expect(su, E.InvalidTextRepresentation,
           "INSERT INTO item_models(category_id,name,short_name,kind,unit_id) VALUES (%s,'Q','Q','zly',%s)",
           (ids["cat"], ids["u_szt"]))


@case("C21", CAT, "wartości domyślne: items.quantity=0, is_active=true, version=0; loans.status='open'",
      "wartości domyślne ustawione")
def test_c21(su, ids):
    r = su.execute("INSERT INTO items(item_model_id,section_id,serial_number) VALUES (%s,%s,'DEF') "
                   "RETURNING quantity,is_active,version", (ids["m_drill"], ids["sec_B"])).fetchone()
    assert r == (0, True, 0), r
    assert new_loan(su, ids, ids["i_helmet"], 1) and \
        su.execute("SELECT status FROM loans ORDER BY id DESC LIMIT 1").fetchone()[0] == "open"


@case("C22", CAT, "identity GENERATED ALWAYS: ręczne podanie id -> błąd", "GeneratedAlways")
def test_c22(su, ids):
    expect(su, E.GeneratedAlways, "INSERT INTO countries(id,code,name) VALUES (500,'XX','X')")


# ------------------------------------------------------------------ FUNKCJE / WIDOKI
CAT = "Funkcje i widoki"


@case("V01", CAT, "fn_get_item_available_qty bez pożyczek = quantity", "10")
def test_v01(su, ids):
    assert avail(su, ids["i_helmet"]) == 10


@case("V02", CAT, "fn_get_item_available_qty po pożyczeniu 4 z 10 -> 6", "6")
def test_v02(su, ids):
    new_loan(su, ids, ids["i_helmet"], 4)
    assert avail(su, ids["i_helmet"]) == 6


@case("V03", CAT, "fn_get_item_available_qty po pożyczeniu 4 i zwrocie częściowym 1 -> 7", "7")
def test_v03(su, ids):
    _, ll = new_loan(su, ids, ids["i_helmet"], 4, "partially_returned")
    ret(su, ids, ll, 1)
    assert avail(su, ids["i_helmet"]) == 7


@case("V04", CAT, "fn_get_item_available_qty po pełnym zwrocie wraca do 10", "10")
def test_v04(su, ids):
    _, ll = new_loan(su, ids, ids["i_helmet"], 4)
    ret(su, ids, ll, 3)
    ret(su, ids, ll, 1)
    assert avail(su, ids["i_helmet"]) == 10


@case("V05", CAT, "fn_get_item_available_qty ignoruje pożyczki settled i cancelled", "10")
def test_v05(su, ids):
    new_loan(su, ids, ids["i_helmet"], 4, "settled")
    su.execute("INSERT INTO loans(issued_by_id,borrower_id,status) VALUES (%s,%s,'cancelled')", (ids["wh"], ids["w1"]))
    assert avail(su, ids["i_helmet"]) == 10


@case("V06", CAT, "fn_get_item_available_qty: materiał consumable nie jest pomniejszany przez pożyczki", "50")
def test_v06(su, ids):
    new_loan(su, ids, ids["i_screw"], 20)
    assert avail(su, ids["i_screw"]) == 50


@case("V07", CAT, "fn_get_item_available_qty dla nieistniejącego id -> NULL", "NULL")
def test_v07(su, ids):
    assert avail(su, 999999) is None


@case("V08", CAT, "fn_get_section_path(C) = 'A > B > C'", "A > B > C")
def test_v08(su, ids):
    r = su.execute("SELECT fn_get_section_path(%s)", (ids["sec_C"],)).fetchone()[0]
    assert r == "A > B > C", r


@case("V09", CAT, "fn_get_section_path: korzeń = 'A', własny separator, nieistniejąca sekcja -> NULL",
      "'A', 'A / B', NULL")
def test_v09(su, ids):
    f = lambda *a: su.execute("SELECT fn_get_section_path(%s,%s)" if len(a) == 2 else "SELECT fn_get_section_path(%s)",
                              a).fetchone()[0]
    assert f(ids["sec_A"]) == "A"
    assert f(ids["sec_B"], " / ") == "A / B"
    assert f(999999) is None


@case("V10", CAT, "v_overdue_loans pokazuje przeterminowaną otwartą pożyczkę z days_overdue i open_lines",
      "wiersz: days_overdue=5, open_lines=1")
def test_v10(su, ids):
    lid, _ = new_loan(su, ids, ids["i_drill1"], 1, "open")
    su.execute("UPDATE loans SET due_date = CURRENT_DATE - 5 WHERE id=%s", (lid,))
    r = su.execute("SELECT days_overdue, open_lines, borrower_id FROM v_overdue_loans WHERE loan_id=%s",
                   (lid,)).fetchone()
    assert r == (5, 1, ids["w1"]), r


@case("V11", CAT, "v_overdue_loans pomija: termin dzisiaj, brak terminu, pożyczki settled/cancelled",
      "0 wierszy")
def test_v11(su, ids):
    lids = []
    for st, due in (("open", "CURRENT_DATE"), ("open", "NULL"), ("settled", "CURRENT_DATE - 10"),
                    ("cancelled", "CURRENT_DATE - 10")):
        lid, _ = new_loan(su, ids, ids["i_helmet"] if len(lids) == 0 else ids["i_drill1"], 1, st)
        su.execute(f"UPDATE loans SET due_date={due} WHERE id=%s", (lid,))
        lids.append(lid)
    n = su.execute("SELECT count(*) FROM v_overdue_loans WHERE loan_id = ANY(%s)", (lids,)).fetchone()[0]
    assert n == 0, n


@case("V12", CAT, "v_overdue_loans: open_lines maleje po zwrocie (częściowy: 1, pełny: 0)", "1 potem 0")
def test_v12(su, ids):
    lid, ll = new_loan(su, ids, ids["i_helmet"], 4, "partially_returned")
    su.execute("UPDATE loans SET due_date=CURRENT_DATE-1 WHERE id=%s", (lid,))
    q = "SELECT open_lines FROM v_overdue_loans WHERE loan_id=%s"
    ret(su, ids, ll, 1)
    assert su.execute(q, (lid,)).fetchone()[0] == 1
    ret(su, ids, ll, 3)
    assert su.execute(q, (lid,)).fetchone()[0] == 0


@case("V13", CAT, "v_low_stock_alerts pokazuje model poniżej minimum (Śruby: 50 < 100, brakuje 50)",
      "qty_available=50, qty_missing=50")
def test_v13(su, ids):
    r = su.execute("SELECT qty_available, qty_missing FROM v_low_stock_alerts WHERE item_model_id=%s",
                   (ids["m_screw"],)).fetchone()
    assert r == (50, 50), r


@case("V14", CAT, "v_low_stock_alerts: model bez żadnych sztuk (min 3) widoczny z qty 0; model powyżej minimum "
                  "(Kask 10 >= 5) nieobecny", "Brak towaru: 0/3; Kask nieobecny")
def test_v14(su, ids):
    r = su.execute("SELECT qty_total, qty_missing FROM v_low_stock_alerts WHERE item_model_id=%s",
                   (ids["m_none"],)).fetchone()
    assert r == (0, 3), r
    assert su.execute("SELECT count(*) FROM v_low_stock_alerts WHERE item_model_id=%s",
                      (ids["m_helmet"],)).fetchone()[0] == 0


@case("V15", CAT, "v_low_stock_alerts reaguje na pożyczki: po pożyczeniu 8 z 10 kasków (min 5) alert, brakuje 3",
      "qty_available=2, qty_missing=3")
def test_v15(su, ids):
    new_loan(su, ids, ids["i_helmet"], 8)
    r = su.execute("SELECT qty_available, qty_missing FROM v_low_stock_alerts WHERE item_model_id=%s",
                   (ids["m_helmet"],)).fetchone()
    assert r == (2, 3), r


@case("V16", CAT, "v_low_stock_alerts pomija nieaktywne modele", "0 wierszy")
def test_v16(su, ids):
    su.execute("UPDATE item_models SET is_active=false WHERE id=%s", (ids["m_none"],))
    assert su.execute("SELECT count(*) FROM v_low_stock_alerts WHERE item_model_id=%s",
                      (ids["m_none"],)).fetchone()[0] == 0


@case("V17", CAT, "v_section_tree: głębokość i ścieżka (A=0, B=1, C=2; ścieżka 'A > B > C')",
      "depth 0/1/2, path 'A > B > C'")
def test_v17(su, ids):
    rows = {r[0]: r[1:] for r in su.execute(
        "SELECT section_id, depth, path, section_type_code FROM v_section_tree").fetchall()}
    assert rows[ids["sec_A"]][0] == 0 and rows[ids["sec_B"]][0] == 1
    assert rows[ids["sec_C"]] == (2, "A > B > C", "BOX"), rows[ids["sec_C"]]


@case("V18", CAT, "v_available_stock: qty_total/qty_on_loan/qty_available po pożyczce (10 / 4 / 6), "
                  "nieaktywny item pominięty", "10, 4, 6; nieaktywny nieobecny")
def test_v18(su, ids):
    new_loan(su, ids, ids["i_helmet"], 4)
    r = su.execute("SELECT qty_total,qty_on_loan,qty_available FROM v_available_stock WHERE item_id=%s",
                   (ids["i_helmet"],)).fetchone()
    assert r == (10, 4, 6), r
    su.execute("UPDATE items SET is_active=false WHERE id=%s", (ids["i_helmet"],))
    assert su.execute("SELECT count(*) FROM v_available_stock WHERE item_id=%s", (ids["i_helmet"],)).fetchone()[0] == 0


if __name__ == "__main__":
    sys.exit(pytest.main([__file__, "-v", "-p", "no:cacheprovider"] + sys.argv[1:]))
