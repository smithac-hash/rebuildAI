
import express from "express";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Inspection from "../models/Inspection.js";

const router = express.Router();

function requireDemoRole(req, res, next) {
  if (process.env.NODE_ENV === "production" ||
      process.env.DEMO_AUTH_ENABLED !== "true") {
    return res.status(403).json({
      error: "Demo messaging is disabled.",
    });
  }

  const role = req.header("x-demo-role");

  if (!["buyer", "seller"].includes(role)) {
    return res.status(401).json({ error: "Invalid demo role." });
  }

  req.demoUser = {
    role,
    id: role === "buyer" ? "buyer-demo" : "seller-demo",
  };

  next();
}

router.use(requireDemoRole);

function canAccess(conversation, user) {
  return user.role === "buyer"
    ? conversation.buyerId === user.id
    : conversation.sellerId === user.id;
}

function emitUpdate(req, conversationId, event, data) {
  req.app.get("io")
    ?.to(`conversation:${conversationId}`)
    .emit(event, data);
}

router.get("/conversations", async (req, res, next) => {
  try {
    const filter = req.demoUser.role === "buyer"
      ? { buyerId: req.demoUser.id }
      : { sellerId: req.demoUser.id };

    const conversations = await Conversation.find(filter)
      .sort({ lastMessageAt: -1 })
      .lean();

    const result = await Promise.all(
      conversations.map(async (c) => {
        const lastMessage = await Message.findOne({
          conversationId: String(c._id),
        }).sort({ createdAt: -1 }).lean();

        return {
          id: String(c._id),
          ...c,
          displayName: req.demoUser.role === "buyer"
            ? c.sellerName
            : c.buyerName,
          preview: lastMessage?.text || "Start the conversation",
        };
      })
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/conversations/:id/messages", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid conversation ID." });
    }

    const conversation = await Conversation.findById(req.params.id);

    if (!conversation || !canAccess(conversation, req.demoUser)) {
      return res.status(404).json({ error: "Conversation not found." });
    }

    const messages = await Message.find({
      conversationId: String(conversation._id),
    }).sort({ createdAt: 1 }).lean();

    res.json(messages.map((m) => ({
      id: String(m._id),
      senderRole: m.senderRole,
      text: m.text,
      createdAt: m.createdAt,
    })));
  } catch (error) {
    next(error);
  }
});

router.post("/conversations/:id/messages", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid conversation ID." });
    }

    const text = typeof req.body.text === "string"
      ? req.body.text.trim()
      : "";

    if (!text || text.length > 3000) {
      return res.status(400).json({
        error: "Message must contain 1 to 3000 characters.",
      });
    }

    const conversation = await Conversation.findById(req.params.id);

    if (!conversation || !canAccess(conversation, req.demoUser)) {
      return res.status(404).json({ error: "Conversation not found." });
    }

    const message = await Message.create({
      conversationId: String(conversation._id),
      senderId: req.demoUser.id,
      senderRole: req.demoUser.role,
      text,
    });

    conversation.lastMessageText = text;
    conversation.lastMessageAt = message.createdAt;
    await conversation.save();

    const result = {
      id: String(message._id),
      senderRole: message.senderRole,
      text: message.text,
      createdAt: message.createdAt,
    };

    emitUpdate(req, String(conversation._id), "message:new", result);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/inspections", async (req, res, next) => {
  try {
    const filter = req.demoUser.role === "buyer"
      ? { buyerId: req.demoUser.id }
      : { sellerId: req.demoUser.id };

    const inspections = await Inspection.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    res.json(inspections.map((i) => ({
      id: String(i._id),
      ...i,
    })));
  } catch (error) {
    next(error);
  }
});

router.post("/inspections", async (req, res, next) => {
  try {
    if (req.demoUser.role !== "buyer") {
      return res.status(403).json({
        error: "Only buyers can request inspections.",
      });
    }

    const { conversationId, date, time, visitors, note } = req.body;

    if (!mongoose.isValidObjectId(conversationId)) {
      return res.status(400).json({ error: "Invalid conversation ID." });
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !time || !/^\d{2}:\d{2}$/.test(time)) {
      return res.status(400).json({ error: "Valid date and time are required." });
    }

    if (!Number.isInteger(Number(visitors)) ||
        Number(visitors) < 1 || Number(visitors) > 4) {
      return res.status(400).json({ error: "Visitors must be between 1 and 4." });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation || !canAccess(conversation, req.demoUser)) {
      return res.status(404).json({ error: "Conversation not found." });
    }

    const inspection = await Inspection.create({
      conversationId: String(conversation._id),
      listingId: conversation.listingId,
      listingTitle: conversation.listingTitle,
      buyerId: conversation.buyerId,
      sellerId: conversation.sellerId,
      buyerName: conversation.buyerName,
      date,
      time,
      visitors: Number(visitors),
      note: typeof note === "string" ? note.slice(0, 1000) : "",
    });

    const result = { id: String(inspection._id), ...inspection.toObject() };
    emitUpdate(req, conversationId, "inspection:updated", result);

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.patch("/inspections/:id/respond", async (req, res, next) => {
  try {
    if (req.demoUser.role !== "seller") {
      return res.status(403).json({ error: "Only sellers can respond." });
    }

    const item = await Inspection.findById(req.params.id);

    if (!item || item.sellerId !== req.demoUser.id) {
      return res.status(404).json({ error: "Inspection not found." });
    }

    const { action, date, time, note } = req.body;

    if (item.status !== "pending") {
      return res.status(400).json({ error: "This request is no longer pending." });
    }

    if (!["accept", "decline", "propose"].includes(action)) {
      return res.status(400).json({ error: "Invalid response action." });
    }

    if (action === "accept") item.status = "accepted";
    if (action === "decline") item.status = "declined";

    if (action === "propose") {
      if (!date || !time) {
        return res.status(400).json({ error: "A proposed date and time are required." });
      }
      item.status = "proposed";
      item.proposedDate = date;
      item.proposedTime = time;
    }

    item.sellerNote = typeof note === "string" ? note.slice(0, 1000) : "";
    await item.save();

    const result = { id: String(item._id), ...item.toObject() };
    emitUpdate(req, item.conversationId, "inspection:updated", result);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.patch("/inspections/:id/confirm", async (req, res, next) => {
  try {
    if (req.demoUser.role !== "buyer") {
      return res.status(403).json({ error: "Only buyers can confirm." });
    }

    const item = await Inspection.findById(req.params.id);

    if (!item || item.buyerId !== req.demoUser.id) {
      return res.status(404).json({ error: "Inspection not found." });
    }

    if (item.status !== "proposed") {
      return res.status(400).json({ error: "There is no proposed time to confirm." });
    }

    item.date = item.proposedDate;
    item.time = item.proposedTime;
    item.status = "confirmed";
    await item.save();

    const result = { id: String(item._id), ...item.toObject() };
    emitUpdate(req, item.conversationId, "inspection:updated", result);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.patch("/inspections/:id/cancel", async (req, res, next) => {
  try {
    const item = await Inspection.findById(req.params.id);

    if (!item ||
        (item.buyerId !== req.demoUser.id &&
         item.sellerId !== req.demoUser.id)) {
      return res.status(404).json({ error: "Inspection not found." });
    }

    if (!["pending", "proposed", "accepted", "confirmed"].includes(item.status)) {
      return res.status(400).json({ error: "This inspection cannot be cancelled." });
    }

    item.status = "cancelled";
    await item.save();

    const result = { id: String(item._id), ...item.toObject() };
    emitUpdate(req, item.conversationId, "inspection:updated", result);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
