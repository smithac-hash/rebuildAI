import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  material: { type: String, default: 'Uncertain' },
  visibleCondition: { type: String, default: 'Uncertain' },
  grade: { type: String, enum: ['Good', 'Fair', 'Poor', 'Unsuitable'], required: true },
  assessedAt: { type: Date, default: Date.now },
  visibleDefects: { type: [String], default: [] },
  reuseRecommendation: { type: String, default: '' },
  inspectionRequired: { type: Boolean, default: true },
  summary: { type: String, default: '' },
  usedAt: { type: Date, default: null },
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', default: null }
}, { timestamps: true });

export default mongoose.model('Assessment', schema);
