import { Router } from 'express';
import Contact from '../models/Contact.js';

const r = Router();
const SUBJECTS = ['Order help', 'Returns & exchange', 'Sizing advice', 'Payment issue', 'Other'];

r.post('/', async (req, res) => {
  const { name = '', email = '', phone = '', subject = '', message = '' } = req.body || {};
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Enter your name.';
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter a valid email.';
  if (phone && !/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  if (!SUBJECTS.includes(subject)) errors.subject = 'Choose a topic.';
  if (message.trim().length < 10) errors.message = 'Message must be at least 10 characters.';
  if (Object.keys(errors).length) return res.status(400).json({ message: 'Please fix the highlighted fields.', errors });
  await Contact.create({ name, email, phone, subject, message });
  res.status(201).json({ ok: true });
});

export default r;
