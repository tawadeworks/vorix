import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        img: String,
        size: String,
        qty: Number,
        price: Number,
      },
    ],
    address: { name: String, phone: String, line1: String, city: String, state: String, pin: String },
    payment: { type: String, enum: ['UPI', 'Card', 'COD'], required: true },
    subtotal: Number,
    discount: { type: Number, default: 0 },
    shipping: { type: Number, default: 0 },
    codFee: { type: Number, default: 0 },
    total: Number,
    cancelReason: { type: String, default: '' },
    cancelledAt: Date,
    deliveredAt: Date,
    returnReason: { type: String, default: '' },
    returnRequestedAt: Date,
    status: {
      type: String,
      enum: ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled', 'Return Requested', 'Returned'],
      default: 'Processing',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
