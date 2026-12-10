#!/usr/bin/env bash
# Pull the latest code and restart the backend. Run on the VPS:
#   bash /opt/guntinglab/backend/deploy/update.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
git pull --ff-only origin master
cd backend
./venv/bin/pip install -q -r requirements.txt
sudo systemctl restart guntinglab-backend
sleep 3
curl -fsS http://127.0.0.1:8000/health && echo "  ✓ backend up"
