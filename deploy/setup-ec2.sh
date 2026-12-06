#!/usr/bin/env bash
# One-time setup on a fresh Amazon Linux 2023 EC2 instance (t3.micro / free tier).
# Usage:  sudo bash setup-ec2.sh git@github.com:<you>/<repo>.git
set -euo pipefail
REPO="${1:?Usage: setup-ec2.sh <git-ssh-url>}"
APP_USER=vorix
APP_DIR=/opt/vorix

# 1 GB RAM instances need swap for `vite build` / npm ci.
if ! swapon --show | grep -q .; then
  fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

dnf install -y git nginx
curl -fsSL https://rpm.nodesource.com/setup_22.x | bash -
dnf install -y nodejs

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
MONGODB_URI=
JWT_SECRET=$(openssl rand -hex 32)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin1234
CLIENT_ORIGIN=
ENV
  chmod 600 /etc/vorix.env
  echo "Fill in MONGODB_URI (and CLIENT_ORIGIN) in /etc/vorix.env, then run: sudo bash $APP_DIR/deploy/update.sh"
fi

cp $APP_DIR/deploy/vorix.service /etc/systemd/system/vorix.service
cp $APP_DIR/deploy/nginx-vorix.conf /etc/nginx/conf.d/vorix.conf
rm -f /etc/nginx/conf.d/default.conf
systemctl daemon-reload
systemctl enable --now nginx
systemctl enable vorix
echo "Setup done."
