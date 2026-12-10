#!/usr/bin/env bash
# Daily copy of the licence database (all shops + codes). Keeps 30 days.
# crontab -e  →  0 3 * * * bash /opt/guntinglab/backend/deploy/backup.sh
set -euo pipefail
DB="$(dirname "$0")/../data/guntinglab.db"
DEST="${BACKUP_DIR:-$HOME/backups/guntinglab}"
mkdir -p "$DEST"
sqlite3 "$DB" ".backup '$DEST/guntinglab-$(date +%F).db'" 2>/dev/null || cp "$DB" "$DEST/guntinglab-$(date +%F).db"
find "$DEST" -name 'guntinglab-*.db' -mtime +30 -delete
