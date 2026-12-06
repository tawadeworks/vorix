import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Contact from '../models/Contact.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { requireAdmin, signToken } from '../middleware/auth.js';

const r = Router();

r.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username !== process.env.ADMIN_USERNAME || password !== process.env.ADMIN_PASSWORD)
    return res.status(401).json({ message: 'Invalid admin credentials.' });
  res.json({ token: signToken({ role: 'admin' }, '12h') });
});

r.use(requireAdmin);

const pick = (b) => {
  const o = {};
  for (const k of ['name', 'fit', 'gsm', 'fabric', 'price', 'mrp', 'rating', 'stock', 'badge', 'img']) if (b[k] !== undefined) o[k] = b[k];
  return o;
};

r.post('/products', async (req, res) => {
  try {
    res.status(201).json(await Product.create(pick(req.body)));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

r.put('/products/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Not found.' });
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
    if (!p) return res.status(404).json({ message: 'Not found.' });
    res.json(p);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

r.delete('/products/:id', async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

r.get('/orders', async (req, res) => {
  res.json(await Order.find().populate('user', 'name email').sort({ createdAt: -1 }));
});

const STATUS_MSG = {
  Processing: 'is being processed.',
  Packed: 'has been packed and will ship soon.',
  Shipped: 'is on its way to you!',
  Delivered: 'has been delivered. Do rate your tees!',
  'Return Requested': 'return request is under review.',
  Returned: 'has been returned. Your refund will be processed in 5–7 days.',
  Cancelled: 'was cancelled by Vorix. Any prepaid amount will be refunded in 5–7 days.',
};

r.patch('/orders/:id/status', async (req, res) => {
  const status = req.body?.status;
  if (!STATUS_MSG[status]) return res.status(400).json({ message: 'Invalid status.' });
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Not found.' });
  const cur = await Order.findById(req.params.id);
  if (!cur) return res.status(404).json({ message: 'Not found.' });
  if (['Cancelled', 'Returned'].includes(cur.status)) return res.status(400).json({ message: `${cur.status} orders cannot be changed.` });
  if (cur.status === status) return res.json(await cur.populate('user', 'name email'));

  // Conditional update so a concurrent change can't double-apply the stock restore.
  const o = await Order.findOneAndUpdate(
    { _id: cur._id, status: cur.status },
    { status, ...(status === 'Delivered' && { deliveredAt: new Date() }), ...(status === 'Cancelled' && { cancelReason: 'Cancelled by Vorix', cancelledAt: new Date() }) },
    { new: true }
  ).populate('user', 'name email');
  if (!o) return res.status(409).json({ message: 'Order was changed by someone else. Refresh and retry.' });
  if (status === 'Cancelled' || status === 'Returned') for (const it of o.items) await Product.updateOne({ _id: it.product }, { $inc: { stock: it.qty } });
  await Notification.create({ user: o.user._id, order: o._id, message: `Your order ${o.orderNumber} ${STATUS_MSG[status]}` });
  res.json(o);
});

// ---- Business overview (days are cut at midnight IST) ----
const IST = 19800000, DAY = 864e5;
const istDayStart = (t) => new Date(Math.floor((t + IST) / DAY) * DAY - IST);
const LOST = ['Cancelled', 'Returned']; // not counted as revenue

r.get('/stats', async (req, res) => {
  const today = istDayStart(Date.now());
  const since = new Date(today.getTime() - 29 * DAY);
  const [recent, allTime, customers, newToday, lowStock, pending] = await Promise.all([
    Order.find({ createdAt: { $gte: since } }).lean(),
    Order.aggregate([{ $match: { status: { $nin: LOST } } }, { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }]),
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: today } }),
    Product.find({ stock: { $lte: 10 } }).sort({ stock: 1 }).select('name stock img').lean(),
    Order.aggregate([{ $match: { status: { $in: ['Processing', 'Packed', 'Shipped', 'Return Requested'] } } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);

  const sum = (list) => {
    const ok = list.filter((o) => !LOST.includes(o.status));
    const revenue = ok.reduce((s, o) => s + o.total, 0);
    return {
      orders: ok.length,
      revenue,
      units: ok.reduce((s, o) => s + o.items.reduce((u, i) => u + i.qty, 0), 0),
      avgOrder: ok.length ? Math.round(revenue / ok.length) : 0,
      cancelled: list.filter((o) => o.status === 'Cancelled').length,
      returned: list.filter((o) => ['Returned', 'Return Requested'].includes(o.status)).length,
    };
  };
  const inRange = (from, to) => recent.filter((o) => o.createdAt >= from && (!to || o.createdAt < to));
  const yesterday = new Date(today.getTime() - DAY);

  const daily = [];
  for (let i = 6; i >= 0; i--) {
    const from = new Date(today.getTime() - i * DAY), to = new Date(from.getTime() + DAY);
    const s = sum(inRange(from, to));
    daily.push({ date: from, revenue: s.revenue, orders: s.orders });
  }

  const live = recent.filter((o) => !LOST.includes(o.status));
  const byProduct = {}, byPayment = {};
  for (const o of live) {
    byPayment[o.payment] = (byPayment[o.payment] || 0) + 1;
    for (const i of o.items) {
      const k = String(i.product);
      byProduct[k] ||= { name: i.name, img: i.img, units: 0, revenue: 0 };
      byProduct[k].units += i.qty;
      byProduct[k].revenue += i.qty * i.price;
    }
  }

  res.json({
    today: sum(inRange(today)),
    yesterday: sum(inRange(yesterday, today)),
    week: sum(inRange(new Date(today.getTime() - 6 * DAY))),
    month: sum(recent),
    allTime: { revenue: allTime[0]?.revenue || 0, orders: allTime[0]?.orders || 0 },
    customers, newCustomersToday: newToday,
    pending: Object.fromEntries(pending.map((p) => [p._id, p.n])),
    lowStock, daily,
    topProducts: Object.values(byProduct).sort((x, y) => y.units - x.units).slice(0, 5),
    byPayment,
  });
});

r.get('/messages', async (req, res) => res.json(await Contact.find().sort({ createdAt: -1 }).limit(200)));

export default r;
