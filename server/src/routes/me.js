import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Notification from '../models/Notification.js';
import { requireUser } from '../middleware/auth.js';

const r = Router();
r.use(requireUser);

r.get('/wishlist', async (req, res) => {
  res.json(await Product.find({ _id: { $in: req.user.wishlist } }));
});

r.post('/wishlist/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) || !(await Product.exists({ _id: req.params.id })))
    return res.status(404).json({ message: 'Product not found.' });
  await req.user.updateOne({ $addToSet: { wishlist: req.params.id } });
  res.json({ ok: true });
});

r.delete('/wishlist/:id', async (req, res) => {
  await req.user.updateOne({ $pull: { wishlist: req.params.id } });
  res.json({ ok: true });
});

r.get('/addresses', (req, res) => res.json(req.user.addresses));

r.post('/addresses', async (req, res) => {
  try {
    req.user.addresses.push(req.body);
    await req.user.save();
    res.status(201).json(req.user.addresses);
  } catch (e) {
    res.status(400).json({ message: 'Enter all address fields, a 10-digit mobile and a 6-digit PIN.' });
  }
});

r.delete('/addresses/:id', async (req, res) => {
  req.user.addresses.pull({ _id: req.params.id });
  await req.user.save();
  res.json(req.user.addresses);
});

r.get('/notifications', async (req, res) => {
  res.json(await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30));
});

r.post('/notifications/read', async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ ok: true });
});

export default r;
