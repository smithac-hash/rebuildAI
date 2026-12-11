import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true, index: true },
  listingTitle: { type: String, required: true },
  amount: { type: Number, required: true, min: 1 },
  currency: { type: String, default: 'INR' },
  demoOrderId: { type: String, required: true, unique: true, sparse: true },
  status: { type: String, enum: ['created', 'paid', 'failed'], default: 'created', index: true },
  paymentMethod: { type: String, default: '' },
  demoPaymentId: { type: String, default: '' },
  paidAt: { type: Date, default: null }
}, { timestamps: true });

export default mongoose.model('PaymentIntent', schema);
