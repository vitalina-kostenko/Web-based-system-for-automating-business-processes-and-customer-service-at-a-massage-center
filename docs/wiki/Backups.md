# Backups

Data is protected on two levels.

| Level | What it is | Retention |
|---|---|---|
| Neon change history | restore the database to any second in the past (Restore → Point in time) | up to 6 hours on the free plan, 7-30 days on paid plans |
| Daily backup (GitHub Actions) | `pg_dump` → gzip → AES-256 encryption with `BACKUP_PASSPHRASE` | 14 days, in the run artifacts |

Encrypted fields stay encrypted inside the backup: restoring it also needs the field encryption key, see [Encryption](Encryption).

```mermaid
flowchart LR
  neon[(Neon Postgres)] -->|continuous| pitr[Point-in-time history]
  sched[[GitHub Actions<br/>daily 03:17 Kyiv]] --> dump[pg_dump]
  neon --> dump
  dump --> gz[gzip] --> enc["openssl AES-256-CBC<br/>PBKDF2, 200 000 iterations"]
  enc --> art[Run artifact, kept 14 days]
  art -.restore.-> branch[(New Neon branch)]
```

## Setup (once)
1. GitHub → repository → Settings → Secrets and variables → Actions → New repository secret:
   - `DATABASE_URL`: Neon connection string (the same as in Vercel);
   - `BACKUP_PASSPHRASE`: a long random password (`openssl rand -base64 32`). Keep it separately, the backup cannot be restored without it.
2. Actions → **Daily database backup** → **Run workflow** to test it. After that a backup is made every day at 03:17 Kyiv time.

Scheduled workflows run only from the default branch (`main`), so it starts working after the PR is merged.

## Restore
```bash
# 1. Download the db-backup-... artifact from the Actions run and unzip it
# 2. Decrypt and load it into an empty database (for example a new Neon branch)
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE \
  -in calma-2026-12-19-0117.sql.gz.enc | gunzip | psql "$RESTORE_DATABASE_URL"
```
Test a restore once per sprint: create a Neon branch, load the backup, start the app with that branch's `DATABASE_URL`.
