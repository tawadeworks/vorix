# Deploying Vorix on AWS (EC2 free tier + MongoDB Atlas M0)

One EC2 `t3.micro` (Amazon Linux 2023) runs nginx -> Node. Node serves the API and the built React app, so there is a single URL.
Database: MongoDB Atlas M0 (free forever, not an AWS service).

## 1. MongoDB Atlas (free)
Create an M0 cluster, a DB user, and allow network access (EC2's public IP, or 0.0.0.0/0 while testing).
Connection string -> `mongodb+srv://USER:PASS@CLUSTER.mongodb.net/vorix_db?retryWrites=true&w=majority`

## 2. EC2
Launch: Amazon Linux 2023, **t3.micro** (free-tier eligible), 8 GB gp3, security group: SSH (22) from *your IP only*, HTTP (80) from anywhere.
Allocate an Elastic IP only if needed and keep it attached (an unattached one is billed).

## 3. Server setup
```bash
scp -i key.pem -r deploy ec2-user@<IP>:~     # or git clone once the deploy key exists
ssh -i key.pem ec2-user@<IP>
sudo bash deploy/setup-ec2.sh git@github.com:<you>/<repo>.git   # prints a deploy key -> add it in GitHub (read-only), re-run
sudo nano /etc/vorix.env      # set MONGODB_URI, ADMIN_PASSWORD, CLIENT_ORIGIN=http://<IP>
sudo bash /opt/vorix/deploy/update.sh
```
Open `http://<IP>`.

## Updating
`ssh` in and run `sudo bash /opt/vorix/deploy/update.sh`.

## Notes
- Secrets live only in `/etc/vorix.env` (chmod 600). `.env` files are git-ignored.
- In production the API refuses to start without `MONGODB_URI`, a strong `JWT_SECRET`, and `ADMIN_PASSWORD`.
- Login/signup/admin-login are rate limited (20 attempts / 15 min / IP).
- HTTPS: put CloudFront in front (free `*.cloudfront.net`), or use a domain + certbot.
