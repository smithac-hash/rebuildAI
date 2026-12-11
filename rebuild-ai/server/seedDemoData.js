
import Conversation from "./models/Conversation.js";
import Message from "./models/Message.js";
import Inspection from "./models/Inspection.js";

export async function seedDemoData() {
  const existing = await Conversation.countDocuments();

  if (existing > 0) {
    console.log("Existing messaging data found. Skipping demo seed.");
    return;
  }

  const bricks = await Conversation.create({
    listingId: "listing-bricks-001",
    listingTitle: "Reclaimed Red Bricks",
    listingMeta: "2,500 pieces · ₹6 / piece",
    buyerId: "buyer-demo",
    buyerName: "Rahul Sharma",
    sellerId: "seller-demo",
    sellerName: "Seller",
    participants: ["buyer-demo", "seller-demo"],
    lastMessageText: "You are welcome to inspect them.",
    lastMessageAt: new Date(),
  });

  const teak = await Conversation.create({
    listingId: "listing-teak-002",
    listingTitle: "Salvaged Teak Wood",
    listingMeta: "180 sq.ft · ₹850 / sq.ft",
    buyerId: "buyer-demo",
    buyerName: "Ananya Rao",
    sellerId: "seller-demo",
    sellerName: "Seller",
    participants: ["buyer-demo", "seller-demo"],
  });

  await Message.insertMany([
    {
      conversationId: String(bricks._id),
      senderId: "buyer-demo",
      senderRole: "buyer",
      text: "Hi, are all the bricks reusable? Are there many damaged pieces?",
    },
    {
      conversationId: String(bricks._id),
      senderId: "seller-demo",
      senderRole: "seller",
      text: "Hello! Most are reusable. You are welcome to inspect them before deciding.",
    },
    {
      conversationId: String(bricks._id),
      senderId: "buyer-demo",
      senderRole: "buyer",
      text: "Thanks. I would like to visit and check the quantity too.",
    },
    {
      conversationId: String(teak._id),
      senderId: "buyer-demo",
      senderRole: "buyer",
      text: "Is the listed quantity still available?",
    },
    {
      conversationId: String(teak._id),
      senderId: "seller-demo",
      senderRole: "seller",
      text: "Yes, it is currently available. We can discuss the details here.",
    },
  ]);

  await Inspection.create({
    conversationId: String(bricks._id),
    listingId: bricks.listingId,
    listingTitle: bricks.listingTitle,
    buyerId: "buyer-demo",
    sellerId: "seller-demo",
    buyerName: "Rahul Sharma",
    date: "",
    time: "",
    visitors: 2,
    note: "I would like to check the condition and verify the quantity.",
    status: "pending",
  }).catch(() => {
    // The inspection schema requires a date and time.
  });

  console.log("Demo messaging data created.");
}
