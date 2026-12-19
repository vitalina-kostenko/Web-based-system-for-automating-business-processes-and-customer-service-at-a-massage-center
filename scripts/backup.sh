#!/usr/bin/env bash
# Зашифрована резервна копія бази.
#   DATABASE_URL=... BACKUP_PASSPHRASE=... scripts/backup.sh [папка]
# Результат: calma-YYYY-MM-DD-HHMM.sql.gz.enc (pg_dump → gzip → AES-256, ключ із пароля через PBKDF2).
# Відновлення: див. docs/backup.md
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE is required}"
OUT_DIR="${1:-backups}"
PG_DUMP="${PG_DUMP:-pg_dump}"
mkdir -p "$OUT_DIR"
FILE="$OUT_DIR/calma-$(date -u +%Y-%m-%d-%H%M).sql.gz.enc"

$PG_DUMP --no-owner --no-privileges --format=plain "$DATABASE_URL" \
  | gzip -9 \
  | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:BACKUP_PASSPHRASE -out "$FILE"

# Перевірка: копія розшифровується і містить таблиці застосунку.
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE -in "$FILE" \
  | gunzip | grep -q "CREATE TABLE public.appointments"

echo "Backup OK: $FILE ($(du -h "$FILE" | cut -f1))"
