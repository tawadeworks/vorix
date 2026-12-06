# Vorix — Men's T-Shirt Store

React (Vite) + Tailwind + SASS client, Node/Express + Mongoose API, MongoDB Atlas.

## Run
```bash
# 1. API  (http://localhost:5000)
cd server && npm install
cp .env.example .env      # then paste your Atlas string into MONGODB_URI
npm run dev

# 2. Client (http://localhost:5173, proxies /api -> :5000)
cd client && npm install && npm run dev
```
If `MONGODB_URI` is empty the API starts a temporary in-memory MongoDB (data lost on restart) and seeds 6 tees.

## Atlas setup
1. cloud.mongodb.com → create a free M0 cluster → Database Access: add a user → Network Access: add your IP.
2. Connect → Drivers → copy the string, e.g.
   `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/vorix_db?retryWrites=true&w=majority`
3. Put it in `server/.env` as `MONGODB_URI`. URL-encode special characters in the password.

## Notes
- Hidden admin: open `/admin` directly (no links anywhere). Credentials come from `ADMIN_USERNAME` / `ADMIN_PASSWORD` in `server/.env` (default `admin` / `admin1234`). Change them and `JWT_SECRET` before deploying.
- Prices, discounts and stock are computed server-side at checkout. Promo codes: `FIRST10`, `VORIX200`.
- Theme tokens: `client/src/styles/_themes.scss`; toggle persisted in `localStorage` (`vorix_theme`).
