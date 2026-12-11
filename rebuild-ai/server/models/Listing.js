import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sellerName: { type: String, required: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  category: { type: String, required: true },
  condition: { type: String, default: 'Not assessed' },
  quantity: { type: String, required: true },
  price: { type: Number, required: true, min: 1 },
  location: { type: String, default: '' },
  latitude: { type: Number, default: null },
  longitude: { type: Number, default: null },
  status: { type: String, enum: ['Available', 'Reserved', 'Sold', 'Draft'], default: 'Available' },
  assessment: { type: mongoose.Schema.Types.Mixed, default: null },
  imageData: { type: String, default: '' }
}, { timestamps: true });
export default mongoose.model('Listing', schema);
