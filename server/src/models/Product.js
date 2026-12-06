import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    fit: { type: String, enum: ['Oversized', 'Regular', 'Boxy', 'Waffle'], required: true },
    gsm: { type: Number, required: true, min: 100 },
    fabric: { type: String, default: '100% Combed Cotton' },
    price: { type: Number, required: true, min: 1 },
    mrp: { type: Number, required: true, min: 1 },
    rating: { type: Number, default: 4.5 },
    ratingCount: { type: Number, default: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    badge: { type: String, default: 'New' },
    img: { type: String, default: '/images/tee-black.png' },
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
