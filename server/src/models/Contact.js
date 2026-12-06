import mongoose from 'mongoose';

export default mongoose.model(
  'Contact',
  new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, default: '' },
      subject: { type: String, required: true },
      message: { type: String, required: true, trim: true },
    },
    { timestamps: true }
  )
);
