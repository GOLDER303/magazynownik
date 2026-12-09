"""Wspolne helpery: polaczenia, aplikowanie migracji Flyway (V1..V10) z podmiana placeholderow."""
import os
import re
from pathlib import Path

import psycopg

HOST = os.environ.get("DBTEST_HOST", "localhost")
PORT = int(os.environ.get("DBTEST_PORT", "55432"))
SUPER_PW = os.environ.get("DBTEST_PG_PASSWORD", "dbtest_pw")
PASSWORDS = {"admin": "admin_test_pw", "warehouseman": "wh_test_pw", "user": "user_test_pw"}
MIG_DIR = Path(__file__).resolve().parents[2] / "backend/src/main/resources/db/migration"


def connect(dbname, user="postgres", password=None, autocommit=False):
    if password is None:
        password = SUPER_PW if user == "postgres" else PASSWORDS[user]
    return psycopg.connect(host=HOST, port=PORT, dbname=dbname, user=user,
                           password=password, autocommit=autocommit)


def migrations():
    """Pliki migracji posortowane NUMERYCZNIE po wersji (V2 przed V10)."""
    files = [p for p in MIG_DIR.glob("V*__*.sql")]
    return sorted(files, key=lambda p: int(re.match(r"V(\d+)__", p.name).group(1)))


def render(sql):
    for role, pw in (("admin", PASSWORDS["admin"]), ("warehouseman", PASSWORDS["warehouseman"]),
                     ("user", PASSWORDS["user"])):
        sql = sql.replace("${%s_password}" % role, pw)
    assert "${" not in sql, "nieuzupelniony placeholder"
    return sql


def setup_database(dbname="magazynownik", log=print):
    """Tworzy swieza baze i aplikuje V1..V10 jako superuser."""
    with connect("postgres", autocommit=True) as c:
        c.execute("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname=%s", (dbname,))
        c.execute(f'DROP DATABASE IF EXISTS "{dbname}"')
        c.execute(f'CREATE DATABASE "{dbname}"')
    with connect(dbname, autocommit=True) as c:
        for f in migrations():
            c.execute(render(f.read_text(encoding="utf-8")))
            log(f"  zastosowano {f.name}")


def expect(conn, exc, sql, params=None):
    """Wykonuje SQL w savepoincie; oczekuje wyjatku typu exc. Zwraca wyjatek."""
    try:
        with conn.transaction():
            conn.execute(sql, params)
    except psycopg.Error as e:
        if not isinstance(e, exc):
            raise AssertionError(f"oczekiwano {exc.__name__}, otrzymano {type(e).__name__}: "
                                 f"{str(e).splitlines()[0]}") from None
        return e
    raise AssertionError(f"oczekiwano {exc.__name__}, brak bledu")


if __name__ == "__main__":
    setup_database()
