#!/usr/bin/env bash
# Respaldo de la base de datos de Zekvolt
# Requiere pg_dump en el PATH y SUPABASE_DB_URL definida.
# Uso: bash scripts/backup-db.sh

set -euo pipefail

if [[ -z "${SUPABASE_DB_URL:-}" ]]; then
  echo "Define SUPABASE_DB_URL con la cadena de conexión de Supabase." >&2
  exit 1
fi

OUT_DIR="$(pwd)/backups"
mkdir -p "$OUT_DIR"

STAMP="$(date +%Y%m%d-%H%M)"
FILE="$OUT_DIR/zekvolt-$STAMP.sql"

pg_dump "$SUPABASE_DB_URL" --no-owner --no-privileges -f "$FILE"

echo "Respaldo creado: $FILE"
