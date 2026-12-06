import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const signToken = (payload, expiresIn = '7d') =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });

const read = (req) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(h.slice(7), process.env.JWT_SECRET);
  } catch {
    return null;
  }
};

export async function requireUser(req, res, next) {
  const t = read(req);
  if (!t || t.role !== 'user') return res.status(401).json({ message: 'Please log in.' });
  const user = await User.findById(t.id);
  if (!user) return res.status(401).json({ message: 'Account not found.' });
  req.user = user;
  next();
}

export function requireAdmin(req, res, next) {
  const t = read(req);
  if (!t || t.role !== 'admin') return res.status(401).json({ message: 'Admin login required.' });
  next();
}
