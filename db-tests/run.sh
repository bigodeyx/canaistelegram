#!/bin/bash
# Builds a throwaway local Postgres from the project's migrations and checks the
# database rules there. Never points at the live database.
#   pip install "psycopg[binary]"; PG_BIN=/path/to/postgres/bin bash db-tests/run.sh
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd)
DIR=${PGTEST_DIR:-/tmp/pgtest}
PORT=55432
BIN=${PG_BIN:-$(cat "$DIR/bin" 2>/dev/null || dirname "$(command -v postgres)")}
run() { env -u PGHOST -u PGPORT -u PGUSER -u PGPASSWORD -u PGDATABASE -u PGSSLMODE "$BIN/psql" "host=$DIR port=$PORT user=postgres dbname=$1" -v ON_ERROR_STOP=1 -X -q "${@:2}"; }
mkdir -p "$DIR"
if [ ! -d "$DIR/data" ]; then
  if [ "$(id -u)" = 0 ]; then chown nobody "$DIR"; su -s /bin/sh nobody -c "$BIN/initdb -D $DIR/data -U postgres -A trust >/dev/null";
  else "$BIN/initdb" -D "$DIR/data" -U postgres -A trust >/dev/null; fi
fi
if ! run postgres -c "select 1" >/dev/null 2>&1; then
  START="$BIN/pg_ctl -D $DIR/data -o '-p $PORT -k $DIR -c listen_addresses=' -l $DIR/pg.log -w start"
  if [ "$(id -u)" = 0 ]; then su -s /bin/sh nobody -c "$START" >/dev/null; else sh -c "$START" >/dev/null; fi
fi
run postgres -c "drop database if exists test with (force)" -c "create database test"
run test -f "$ROOT/db-tests/bootstrap.sql"
for f in "$ROOT"/supabase/migrations/*.sql "$ROOT"/drizzle/migrations/*.sql; do
  # The bootstrap supplies the minimal platform objects needed by these migrations.
  # Never hide a failed migration: partial schema cannot validate access rules.
  echo "Applying $(basename "$f")"
  run test --single-transaction -f "$f"
done
[ -n "$EXTRA_SQL" ] && run test -f "$EXTRA_SQL"
TEST_DATABASE_URL="host=$DIR port=$PORT user=postgres dbname=test" python3 "$ROOT/db-tests/boost_rules_test.py"
