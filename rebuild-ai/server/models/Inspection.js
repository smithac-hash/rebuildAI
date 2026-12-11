
import mongoose from "mongoose";

const inspectionSchema = new mongoose.Schema(
  {
    conversationId: { type: String, required: true, index: true },
    listingId: { type: String, required: true },
    listingTitle: { type: String, default: "Material listing" },
    buyerId: { type: String, required: true },
    sellerId: { type: String, required: true },
    buyerName: { type: String, default: "Buyer" },
    date: { type: String, required: true },
    preferredSlots: { type: [mongoose.Schema.Types.Mixed], default: [] },
    time: { type: String, required: true },
    visitors: { type: Number, min: 1, max: 4, default: 1 },
    note: { type: String, maxlength: 1000, default: "" },
    status: {
      type: String,
      enum: [
        "pending",
        "accepted",
        "declined",
        "proposed",
        "confirmed",
        "cancelled",
        "completed",
      ],
      default: "pending",
    },
    proposedDate: { type: String, default: "" },
    proposedTime: { type: String, default: "" },
    sellerNote: { type: String, maxlength: 1000, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("Inspection", inspectionSchema);
