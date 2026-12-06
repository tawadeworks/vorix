import { Router } from 'express';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { requireUser } from '../middleware/auth.js';

const r = Router();
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

r.get('/mine', requireUser, async (req, res) => {
  res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
});

r.post('/', requireUser, async (req, res) => {
  const { items, address, payment, coupon = '' } = req.body || {};
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ message: 'Your bag is empty.' });
  if (!['UPI', 'Card', 'COD'].includes(payment)) return res.status(400).json({ message: 'Choose a payment method.' });
  const a = address || {};
  if (!a.name || !a.line1 || !a.city || !a.state || !/^\d{6}$/.test(a.pin || '') || !/^[6-9]\d{9}$/.test(a.phone || ''))
    return res.status(400).json({ message: 'Enter a complete delivery address with a valid 6-digit PIN and 10-digit mobile.' });

  // Prices always come from the database, never from the client.
  const lines = [];
  const need = new Map();
  for (const it of items) {
    const qty = Math.floor(Number(it.qty));
    if (!SIZES.includes(it.size) || !(qty > 0)) return res.status(400).json({ message: 'Invalid item in bag.' });
    const p = await Product.findById(it.productId).catch(() => null);
    if (!p) return res.status(400).json({ message: 'An item in your bag is no longer available.' });
    need.set(p.id, (need.get(p.id) || 0) + qty);
    if (need.get(p.id) > p.stock) return res.status(409).json({ message: `Only ${p.stock} left of ${p.name}.` });
    lines.push({ product: p._id, name: p.name, img: p.img, size: it.size, qty, price: p.price });
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const c = String(coupon).toUpperCase();
  const discount = c === 'FIRST10' ? Math.round(subtotal * 0.1) : c === 'VORIX200' && subtotal >= 799 ? 200 : 0;
  const shipping = subtotal - discount >= 999 ? 0 : 79;
  const codFee = payment === 'COD' ? 49 : 0;
  const total = Math.max(0, subtotal - discount + shipping + codFee);

  // Atomic stock decrement; roll back on any failure.
  const done = [];
  for (const [id, qty] of need) {
    const ok = await Product.findOneAndUpdate({ _id: id, stock: { $gte: qty } }, { $inc: { stock: -qty } });
    if (!ok) {
      for (const [pid, q] of done) await Product.updateOne({ _id: pid }, { $inc: { stock: q } });
      return res.status(409).json({ message: 'Stock changed while ordering. Please review your bag.' });
    }
    done.push([id, qty]);
  }

  const order = await Order.create({
    orderNumber: 'VRX-' + Math.floor(10000 + Math.random() * 90000),
    user: req.user._id,
    items: lines,
    address: { name: a.name, phone: a.phone, line1: a.line1, city: a.city, state: a.state, pin: a.pin },
    payment, subtotal, discount, shipping, codFee, total,
  });
  res.status(201).json(order);
});

const CANCEL_REASONS = [
  'Ordered the wrong size or item',
  'Delivery is taking too long',
  'Found a better price elsewhere',
  'I changed my mind',
];

r.post('/:id/cancel', requireUser, async (req, res) => {
  const reason = req.body?.reason;
  if (!CANCEL_REASONS.includes(reason)) return res.status(400).json({ message: 'Please select a reason.' });
  // Atomic: only the first cancel on a still-cancellable order wins (prevents double stock restore).
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: 'Processing' },
    { status: 'Cancelled', cancelReason: reason, cancelledAt: new Date() },
    { new: true }
  ).catch(() => null);
  if (!order) return res.status(400).json({ message: 'This order can no longer be cancelled. Cancellation is only possible while the order is Processing.' });
  for (const it of order.items) await Product.updateOne({ _id: it.product }, { $inc: { stock: it.qty } });
  res.json(order);
});

const RETURN_REASONS = [
  'Size or fit issue',
  'Product quality issue',
  'Received a wrong or damaged item',
  'Product looks different from the photos',
];
const RETURN_WINDOW_DAYS = 15;

r.post('/:id/return', requireUser, async (req, res) => {
  const reason = req.body?.reason;
  if (!RETURN_REASONS.includes(reason)) return res.status(400).json({ message: 'Please select a reason.' });
  const cur = await Order.findOne({ _id: req.params.id, user: req.user._id }).catch(() => null);
  if (!cur || cur.status !== 'Delivered') return res.status(400).json({ message: 'Only delivered orders can be returned.' });
  const since = cur.deliveredAt || cur.updatedAt;
  if (Date.now() - new Date(since).getTime() > RETURN_WINDOW_DAYS * 864e5)
    return res.status(400).json({ message: `The ${RETURN_WINDOW_DAYS}-day return window has ended for this order.` });
  const order = await Order.findOneAndUpdate(
    { _id: cur._id, status: 'Delivered' },
    { status: 'Return Requested', returnReason: reason, returnRequestedAt: new Date() },
    { new: true }
  );
  if (!order) return res.status(400).json({ message: 'This order can no longer be returned.' });
  res.json(order);
});

export default r;
