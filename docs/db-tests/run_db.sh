#!/usr/bin/env bash
# Jednorazowy kontener PostgreSQL do testow. NIE rusza compose / portu 5432 / wolumenu postgres_data.
set -euo pipefail
NAME=magazynownik-dbtest
PORT=${DBTEST_PORT:-55432}
PW=${DBTEST_PG_PASSWORD:-dbtest_pw}

case "${1:-}" in
  start)
    docker rm -f "$NAME" >/dev/null 2>&1 || true
    docker run -d --name "$NAME" -e POSTGRES_PASSWORD="$PW" -p "$PORT:5432" postgres:17-alpine \
      -c max_wal_size=4GB -c checkpoint_timeout=15min >/dev/null
    for i in $(seq 1 60); do
      # pg_isready bywa prawdziwe juz w fazie init - sprawdzamy realne polaczenie przez TCP
      if docker exec "$NAME" psql -h 127.0.0.1 -U postgres -tAc 'select 1' >/dev/null 2>&1; then
        echo "Baza gotowa na porcie $PORT"; exit 0
      fi
      sleep 1
    done
    echo "Timeout czekania na baze" >&2; exit 1 ;;
  stop)
    docker rm -f -v "$NAME" >/dev/null 2>&1 || true
    echo "Kontener $NAME usuniety" ;;
  *) echo "uzycie: $0 start|stop" >&2; exit 2 ;;
esac
