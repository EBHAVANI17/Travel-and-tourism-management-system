#!/bin/sh
# Dumps the database to $BACKUP_DIR and deletes dumps older than $BACKUP_KEEP_DAYS.
# Each dump is checked by listing its contents; a broken dump makes the script fail.
# Env: PGHOST PGUSER PGPASSWORD PGDATABASE (standard libpq), BACKUP_DIR, BACKUP_KEEP_DAYS
set -eu
BACKUP_DIR="${BACKUP_DIR:-/backups}"
KEEP="${BACKUP_KEEP_DAYS:-14}"
DB="${PGDATABASE:-travvy}"
mkdir -p "$BACKUP_DIR"
stamp=$(date -u +%Y%m%d-%H%M%S)
file="$BACKUP_DIR/$DB-$stamp.dump"

pg_dump --format=custom --compress=6 --no-owner --file="$file.part" "$DB"
pg_restore --list "$file.part" > /dev/null
mv "$file.part" "$file"
echo "$(date -u +%FT%TZ) backup ok: $file ($(du -h "$file" | cut -f1))"

find "$BACKUP_DIR" -name "$DB-*.dump" -mtime +"$KEEP" -print -delete | sed 's/^/removed old backup: /'
