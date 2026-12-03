#!/usr/bin/env bash
# Calosc: kontener -> testy funkcjonalne -> testy wydajnosciowe -> sprzatanie.
set -euo pipefail
cd "$(dirname "$0")"
[ -d .venv ] || { python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt; }
./run_db.sh start
trap './run_db.sh stop' EXIT
.venv/bin/python functional_tests.py -q || true
.venv/bin/python perf_tests.py "$@"
