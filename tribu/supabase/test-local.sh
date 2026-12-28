#!/usr/bin/env bash
# Levanta un Postgres temporal, aplica el esquema y corre las pruebas de RLS.
# Requiere postgresql instalado en local. No toca Supabase.
set -euo pipefail

DIR="${TMPDIR:-/tmp}/tribu-pgtest"
PGBIN="$(dirname "$(command -v initdb || echo /usr/lib/postgresql/16/bin/initdb)")"
EMAIL="${1:-admin@test.com}"

rm -rf "$DIR"; mkdir -p "$DIR"
"$PGBIN/initdb" -D "$DIR/data" -U postgres --auth=trust >/dev/null
"$PGBIN/pg_ctl" -D "$DIR/data" -o "-k $DIR -p 5433 -c listen_addresses=''" -l "$DIR/log" start >/dev/null
trap '"$PGBIN/pg_ctl" -D "$DIR/data" stop -m immediate >/dev/null 2>&1 || true' EXIT
sleep 2

SQLDIR="$(cd "$(dirname "$0")" && pwd)"
TMP_SCHEMA="$DIR/schema.sql"
sed "s/cambia-esto@ejemplo.com/$EMAIL/" "$SQLDIR/schema.sql" > "$TMP_SCHEMA"

PSQL=(psql -h "$DIR" -p 5433 -U postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -f "$SQLDIR/test-local-prelude.sql"
"${PSQL[@]}" -f "$TMP_SCHEMA"
"${PSQL[@]}" -f "$SQLDIR/test-rls.sql"
