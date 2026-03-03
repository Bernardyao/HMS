#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
TMP_DIR="$ROOT_DIR/.tmp"
PGDATA="$TMP_DIR/pgdata"
PGLOG="$TMP_DIR/postgres.log"
DB_HOST="${TEST_DB_HOST:-127.0.0.1}"
DB_PORT="${TEST_DB_PORT:-5433}"
DB_NAME="${TEST_DB_NAME:-hms_test}"
DB_USER="${TEST_DB_USER:-hms_test}"
DB_PASSWORD="${TEST_DB_PASSWORD:-hms_test}"

mkdir -p "$TMP_DIR"

if ! command -v initdb >/dev/null 2>&1 || ! command -v pg_ctl >/dev/null 2>&1 || ! command -v psql >/dev/null 2>&1; then
  echo "PostgreSQL CLI not found. Install postgres (initdb/pg_ctl/psql) first." >&2
  exit 1
fi

if [ ! -f "$PGDATA/PG_VERSION" ]; then
  initdb -D "$PGDATA" -U "$DB_USER" -A trust >/dev/null
fi

if ! pg_isready -h "$DB_HOST" -p "$DB_PORT" -q; then
  pg_ctl -D "$PGDATA" -l "$PGLOG" -o "-p $DB_PORT" start >/dev/null
fi

psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -tc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1 || \
  psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "CREATE DATABASE $DB_NAME;" >/dev/null

export TEST_DB_HOST="$DB_HOST"
export TEST_DB_PORT="$DB_PORT"
export TEST_DB_NAME="$DB_NAME"
export TEST_DB_USER="$DB_USER"
export TEST_DB_PASSWORD="$DB_PASSWORD"
export RUN_INTEGRATION_TESTS=true

cd "$ROOT_DIR"
./gradlew integrationTest --no-daemon
