#!/usr/bin/env bash
# Pull latest code, rebuild the React app and restart. Run on the server: sudo bash /opt/vorix/deploy/update.sh
set -euo pipefail
cd /opt/vorix
sudo -u vorix git pull --ff-only
sudo -u vorix npm ci --omit=dev --prefix server
sudo -u vorix npm ci --prefix client            # build needs devDependencies (vite, tailwind)
sudo -u vorix npm run build --prefix client
systemctl restart vorix
sleep 3
curl -fsS http://127.0.0.1:5000/api/health && echo " <- API healthy"
