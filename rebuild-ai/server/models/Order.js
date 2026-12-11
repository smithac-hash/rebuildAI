import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
  listingTitle: String,
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  buyerName: String,
  sellerName: String,
  amount: { type: Number, required: true },
  quantity: { type: String, default: '' },
  visitDate: { type: String, default: '' },
  alternativeVisitDate: { type: String, default: '' },
  enquiryNote: { type: String, default: '', maxlength: 1000 },
  status: { type: String, enum: ['Pending', 'Accepted', 'Declined', 'Completed', 'Cancelled'], default: 'Pending' },
  paymentStatus: { type: String, enum: ['not_required', 'pending', 'paid', 'failed'], default: 'not_required' },
  paymentMethod: { type: String, default: '' },
  paymentId: { type: String, default: '' },
  paidAt: { type: Date, default: null }
}, { timestamps: true });
export default mongoose.model('Order', schema);
