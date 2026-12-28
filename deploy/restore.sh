#!/bin/sh
# Restores a dump made by backup.sh into a database.
#   deploy/restore.sh /backups/travvy-20261227-031500.dump            -> restores into $PGDATABASE (asks first)
#   deploy/restore.sh /backups/travvy-....dump travvy_restore_check   -> restores into a new database to test a backup
# Env: PGHOST PGUSER PGPASSWORD PGDATABASE (standard libpq)
set -eu
file="${1:?usage: restore.sh <dump file> [target database]}"
target="${2:-${PGDATABASE:-travvy}}"
[ -f "$file" ] || { echo "no such file: $file" >&2; exit 1; }

if [ "$target" = "${PGDATABASE:-travvy}" ] && [ "${FORCE:-}" != "yes" ]; then
  printf 'This REPLACES everything in database "%s". Stop the API first. Type the database name to go on: ' "$target"
  read -r answer
  [ "$answer" = "$target" ] || { echo "cancelled"; exit 1; }
fi

if ! psql -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$target'" | grep -q 1; then
  createdb "$target"
fi
pg_restore --clean --if-exists --no-owner --single-transaction --exit-on-error -d "$target" "$file"
echo "restored $file into $target"
psql -d "$target" -tAc "SELECT 'users: ' || count(*) FROM users UNION ALL SELECT 'bookings: ' || (SELECT count(*) FROM bookings) + (SELECT count(*) FROM stay_bookings) + (SELECT count(*) FROM vehicle_bookings) UNION ALL SELECT 'payments: ' || count(*) FROM payments"
