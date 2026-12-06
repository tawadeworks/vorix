import mongoose from 'mongoose';

export default mongoose.model(
  'Notification',
  new mongoose.Schema(
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
      order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
      message: { type: String, required: true },
      read: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);
