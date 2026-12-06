import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken, requireUser } from '../middleware/auth.js';

const r = Router();

r.post('/signup', async (req, res) => {
  const { name, email, phone = '', password } = req.body || {};
  if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: 'Name, email and password are required.' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email.' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });
  if (phone && !/^[6-9]\d{9}$/.test(phone)) return res.status(400).json({ message: 'Enter a valid 10-digit Indian mobile number.' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'An account with this email already exists.' });
  const user = await User.create({ name, email, phone, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: signToken({ id: user._id, role: 'user' }), user: user.toPublic() });
});

r.post('/login', async (req, res) => {
  const { email = '', password = '' } = req.body || {};
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ message: 'Invalid email or password.' });
  res.json({ token: signToken({ id: user._id, role: 'user' }), user: user.toPublic() });
});

r.get('/me', requireUser, (req, res) => res.json({ user: req.user.toPublic() }));

r.put('/profile', requireUser, async (req, res) => {
  const { name = '', phone = '' } = req.body || {};
  if (name.trim().length < 2) return res.status(400).json({ message: 'Enter your name.' });
  if (phone && !/^[6-9]\d{9}$/.test(phone)) return res.status(400).json({ message: 'Enter a valid 10-digit Indian mobile number.' });
  req.user.name = name.trim();
  req.user.phone = phone;
  await req.user.save();
  res.json({ user: req.user.toPublic() });
});

r.post('/change-password', requireUser, async (req, res) => {
  const { currentPassword = '', newPassword = '' } = req.body || {};
  if (!(await bcrypt.compare(currentPassword, req.user.passwordHash))) return res.status(400).json({ message: 'Current password is incorrect.' });
  if (newPassword.length < 6) return res.status(400).json({ message: 'New password must be at least 6 characters.' });
  if (newPassword === currentPassword) return res.status(400).json({ message: 'New password must be different from the current one.' });
  req.user.passwordHash = await bcrypt.hash(newPassword, 10);
  await req.user.save();
  res.json({ ok: true });
});

export default r;
