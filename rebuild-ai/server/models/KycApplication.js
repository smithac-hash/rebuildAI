import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  location: { type: String, default: '' },
  businessName: { type: String, default: '', trim: true, maxlength: 150 },
  businessType: { type: String, required: true, trim: true },
  gstVerificationRequested: { type: Boolean, default: false },
  // Uploaded documents are processed in memory and deliberately not retained.
  identityDocument: { type: String, default: 'not-retained' },
  gstDocument: { type: String, default: 'not-retained' },
  businessDocument: { type: String, default: 'not-retained' }, // legacy field for existing records
  status: { type: String, enum: ['Pending', 'AI Verified', 'Rejected', 'Needs Resubmission'], default: 'Pending', index: true },
  reviewerNote: { type: String, default: '' },
  reviewedAt: { type: Date, default: null },
  aiScreening: {
    decision: { type: String, enum: ['PASS', 'FAIL', 'REVIEW'] },
    confidence: Number,
    identityDocumentType: String,
    gstDocumentType: String,
    identityNameFound: String,
    gstBusinessNameFound: String,
    reasons: { type: [String], default: [] },
    limitations: String
  }
}, { timestamps: true });

export default mongoose.model('KycApplication', schema);
