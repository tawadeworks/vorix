#!/usr/bin/env bash
# One-time setup on a fresh Amazon Linux 2023 EC2 instance (t3.micro / free tier).
# Usage:  sudo bash setup-ec2.sh git@github.com:<you>/<repo>.git
#         LOCAL_MONGO=1 sudo -E bash setup-ec2.sh ...   # MongoDB on this instance instead of Atlas
set -euo pipefail
REPO="${1:?Usage: setup-ec2.sh <git-ssh-url>}"
APP_USER=vorix
APP_DIR=/opt/vorix

# 1 GB RAM instances need swap for `vite build` / npm ci.
if ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

dnf install -y git nginx
curl -fsSL https://rpm.nodesource.com/setup_22.x | bash -
dnf install -y nodejs

# Optional: MongoDB on the same instance (keeps everything inside the AWS free tier).
if [ "${LOCAL_MONGO:-0}" = 1 ] && ! command -v mongod >/dev/null; then
  cat > /etc/yum.repos.d/mongodb-org-8.0.repo <<'REPO'
[mongodb-org-8.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/amazon/2023/mongodb-org/8.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://pgp.mongodb.com/server-8.0.asc
REPO
  dnf install -y mongodb-org
  # 1 GB RAM: cap the WiredTiger cache. mongod listens on localhost only (default bindIp).
  grep -q cacheSizeGB /etc/mongod.conf || sed -i 's/^storage:/storage:\n  wiredTiger:\n    engineConfig:\n      cacheSizeGB: 0.25/' /etc/mongod.conf
  systemctl enable --now mongod
fi

id -u $APP_USER &>/dev/null || useradd --system --create-home --shell /sbin/nologin $APP_USER
mkdir -p $APP_DIR && chown $APP_USER:$APP_USER $APP_DIR

# Deploy key (read-only) so the server can pull the private repo.
KEY=/home/$APP_USER/.ssh/id_ed25519
if [ ! -f $KEY ]; then
  sudo -u $APP_USER mkdir -p /home/$APP_USER/.ssh
  sudo -u $APP_USER ssh-keygen -t ed25519 -N '' -f $KEY -C "vorix-ec2-deploy"
  sudo -u $APP_USER sh -c "ssh-keyscan github.com >> /home/$APP_USER/.ssh/known_hosts"
  echo; echo "=== Add this PUBLIC key in GitHub: repo > Settings > Deploy keys (read-only) ==="
  cat $KEY.pub
  echo "=== Then re-run this script. ==="; exit 0
fi

[ -d $APP_DIR/.git ] || sudo -u $APP_USER git clone "$REPO" $APP_DIR

# Secrets live ONLY here, never in git. Edit it, then: sudo systemctl restart vorix
if [ ! -f /etc/vorix.env ]; then
  cat > /etc/vorix.env <<ENV
NODE_ENV=production
PORT=5000
MONGODB_URI=$([ "${LOCAL_MONGO:-0}" = 1 ] && echo mongodb://127.0.0.1:27017/vorix_db)
JWT_SECRET=$(openssl rand -hex 32)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=$(openssl rand -base64 12 | tr -d '/+=')
CLIENT_ORIGIN=
ENV
  chmod 600 /etc/vorix.env
  echo "Check MONGODB_URI and CLIENT_ORIGIN in /etc/vorix.env, then run: sudo bash $APP_DIR/deploy/update.sh"
  echo "Admin password: sudo grep ADMIN_PASSWORD /etc/vorix.env"
fi

cp $APP_DIR/deploy/vorix.service /etc/systemd/system/vorix.service
cp $APP_DIR/deploy/nginx-vorix.conf /etc/nginx/conf.d/vorix.conf
rm -f /etc/nginx/conf.d/default.conf
sed -i 's/listen\(.*\) default_server;/listen\1;/' /etc/nginx/nginx.conf   # stock server block would clash with ours
systemctl daemon-reload
systemctl enable --now nginx
systemctl enable vorix
echo "Setup done."
