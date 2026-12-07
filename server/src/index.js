import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import auth from './routes/auth.js';
import products from './routes/products.js';
import orders from './routes/orders.js';
import me from './routes/me.js';
import admin from './routes/admin.js';
import contact from './routes/contact.js';
import { seedIfEmpty } from './seed.js';

const isProd = process.env.NODE_ENV === 'production';
if (isProd) {
  const bad = [];
  if (!process.env.MONGODB_URI?.trim()) bad.push('MONGODB_URI');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24 || /dev-secret|change-me/.test(process.env.JWT_SECRET)) bad.push('JWT_SECRET (>= 24 random chars)');
  if (!process.env.ADMIN_PASSWORD) bad.push('ADMIN_PASSWORD');
  if (bad.length) { console.error('Missing/weak production config: ' + bad.join(', ')); process.exit(1); }
}

const app = express();
app.set('trust proxy', 1); // behind nginx on EC2: use the real client IP
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || true }));
app.use(express.json());

// Wrap async handlers so rejected promises reach the error handler (Express 4).
const wrap = (router) => {
  router.stack.forEach((l) => {
    if (l.route) l.route.stack.forEach((s) => {
      const fn = s.handle;
      if (fn.length <= 3) s.handle = (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
    });
  });
  return router;
};

// Tiny in-memory limiter for credential endpoints (per IP, per path).
const hits = new Map();
const limit = (max, windowMs) => (req, res, next) => {
  const k = req.ip + req.baseUrl + req.path, now = Date.now();
  const h = (hits.get(k) || []).filter((t) => now - t < windowMs);
  if (h.length >= max) return res.status(429).json({ message: 'Too many attempts. Please try again in a few minutes.' });
  h.push(now); hits.set(k, h); next();
};
setInterval(() => hits.clear(), 3600e3).unref();
app.use(['/api/auth/login', '/api/auth/signup', '/api/admin/login'], limit(20, 15 * 60e3));

app.get('/api/health', (_, res) => res.json({ ok: true }));
app.use('/api/auth', wrap(auth));
app.use('/api/products', wrap(products));
app.use('/api/orders', wrap(orders));
app.use('/api/me', wrap(me));
app.use('/api/admin', wrap(admin));
app.use('/api/contact', wrap(contact));

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found.' }));

// In production the API also serves the built React app (single server, single URL),
// when it was built alongside it. On Render only the API runs; the site is on GitHub Pages.
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (isProd && fs.existsSync(path.join(dist, 'index.html'))) {
  app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true }));
  app.use(express.static(dist, { maxAge: '1h' }));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong.' });
});

async function connect() {
  let uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.warn('\n⚠ MONGODB_URI is empty — using a temporary in-memory MongoDB (data is lost on restart).');
    console.warn('  Put your Atlas connection string in server/.env to persist data.\n');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    uri = (await MongoMemoryServer.create()).getUri('vorix_db');
  }
  await mongoose.connect(uri, { dbName: 'vorix_db' });
  console.log('MongoDB connected');
  await seedIfEmpty();
}

const port = process.env.PORT || 5000;
connect()
  .then(() => app.listen(port, () => console.log(`Vorix API on http://localhost:${port}`)))
  .catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });
