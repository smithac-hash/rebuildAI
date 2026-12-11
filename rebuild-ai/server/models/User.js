import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['buyer', 'seller'], required: true },
  location: { type: String, default: '' },
  gpsLocation: {
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    label: { type: String, default: '' }
  },
  businessName: { type: String, default: '', trim: true, maxlength: 150 },
  businessType: { type: String, default: '' },
  gstVerified: { type: Boolean, default: false },
  kycVerified: { type: Boolean, default: false }
}, { timestamps: true });

export default mongoose.model('User', schema);
