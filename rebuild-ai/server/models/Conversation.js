
import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    listingId: { type: String, required: true },
    listingTitle: { type: String, required: true },
    listingMeta: { type: String, default: "" },
    buyerId: { type: String, required: true },
    buyerName: { type: String, required: true },
    sellerId: { type: String, required: true },
    sellerName: { type: String, required: true },
    participants: [{ type: String, required: true }],
    lastMessageText: { type: String, default: "" },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

conversationSchema.index(
  { listingId: 1, buyerId: 1, sellerId: 1 },
  { unique: true }
);

export default mongoose.model("Conversation", conversationSchema);
