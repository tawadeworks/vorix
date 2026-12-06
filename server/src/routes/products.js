import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import Order from '../models/Order.js';
import { requireUser } from '../middleware/auth.js';

const r = Router();

r.get('/', async (req, res) => {
  const { fit, minGsm, maxGsm, minPrice, maxPrice, q, sort } = req.query;
  const f = {};
  if (fit && fit !== 'All') f.fit = fit;
  if (minGsm || maxGsm) f.gsm = { ...(minGsm && { $gte: +minGsm }), ...(maxGsm && { $lte: +maxGsm }) };
  if (minPrice || maxPrice) f.price = { ...(minPrice && { $gte: +minPrice }), ...(maxPrice && { $lte: +maxPrice }) };
  if (q) {
    const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    f.$or = [{ name: rx }, { fabric: rx }];
  }
  const order = { asc: { price: 1 }, desc: { price: -1 }, gsm: { gsm: -1 }, rating: { rating: -1 } }[sort] || { createdAt: 1 };
  res.json(await Product.find(f).sort(order));
});

r.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Product not found.' });
  res.json(p);
});

r.get('/:id/reviews', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.json([]);
  const list = await Review.find({ product: req.params.id }).populate('user', 'name').sort({ createdAt: -1 });
  res.json(list.map((v) => ({ _id: v._id, rating: v.rating, title: v.title, comment: v.comment, verified: v.verified, createdAt: v.createdAt, userId: v.user?._id, name: v.user?.name || 'Customer' })));
});

r.post('/:id/reviews', requireUser, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id) || !(await Product.exists({ _id: id }))) return res.status(404).json({ message: 'Product not found.' });
  const rating = Number(req.body?.rating);
  const comment = String(req.body?.comment || '').trim();
  const title = String(req.body?.title || '').trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ message: 'Choose a rating from 1 to 5 stars.' });
  if (comment.length < 5) return res.status(400).json({ message: 'Write at least 5 characters in your review.' });
  if (title.length > 80 || comment.length > 1000) return res.status(400).json({ message: 'Review is too long.' });
  const verified = !!(await Order.exists({ user: req.user._id, status: 'Delivered', 'items.product': id }));
  await Review.findOneAndUpdate({ product: id, user: req.user._id }, { rating, title, comment, verified }, { upsert: true, new: true, setDefaultsOnInsert: true });
  const [agg] = await Review.aggregate([{ $match: { product: new mongoose.Types.ObjectId(id) } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
  const updated = await Product.findByIdAndUpdate(id, { rating: Math.round(agg.avg * 10) / 10, ratingCount: agg.n }, { new: true });
  res.status(201).json({ rating: updated.rating, ratingCount: updated.ratingCount });
});

export default r;
