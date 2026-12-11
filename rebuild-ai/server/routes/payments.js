import express from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import Listing from '../models/Listing.js';
import Order from '../models/Order.js';
import PaymentIntent from '../models/PaymentIntent.js';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const r = express.Router();
r.use(requireAuth, requireRole('buyer'));

const PAYMENT_PRESETS = {
  upi: [
    { label: 'GPay UPI', value: 'rahul.sharma@okaxis' },
    { label: 'PhonePe UPI', value: 'ananya.k@ybl' }
  ],
  card: [
    { label: 'Visa Classic', number: '4111 •••• •••• 1111', expiry: '12/28', cvv: '123', holder: 'Rahul Sharma' },
    { label: 'RuPay Debit', number: '6070 •••• •••• 4021', expiry: '08/29', cvv: '456', holder: 'Ananya Kulkarni' }
  ],
  netbanking: [
    { label: 'State Bank of India', code: 'SBI' },
    { label: 'HDFC Bank', code: 'HDFC' },
    { label: 'ICICI Bank', code: 'ICICI' }
  ]
};

r.get('/presets', (_req, res) => {
  res.json(PAYMENT_PRESETS);
});

r.post('/create-order', async (req, res, next) => {
  try {
    const { listingId } = req.body;
    if (!mongoose.isValidObjectId(listingId)) {
      return res.status(400).json({ error: 'A valid listing is required.' });
    }

    const listing = await Listing.findOne({ _id: listingId, status: 'Available' }).lean();
    if (!listing) return res.status(404).json({ error: 'This listing is no longer available.' });
    if (String(listing.sellerId) === String(req.user.id)) {
      return res.status(403).json({ error: 'You cannot buy your own listing.' });
    }
    if (!Number.isFinite(Number(listing.price)) || Number(listing.price) <= 0) {
      return res.status(400).json({ error: 'This listing has an invalid price.' });
    }

    const orderRef = `ORD-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

    await PaymentIntent.create({
      buyerId: req.user.id,
      sellerId: listing.sellerId,
      listingId: listing._id,
      listingTitle: listing.name,
      amount: Number(listing.price),
      currency: 'INR',
      demoOrderId: orderRef
    });

    const buyer = await User.findById(req.user.id).select('name email').lean();
    res.status(201).json({
      orderId: orderRef,
      amount: Number(listing.price),
      currency: 'INR',
      listingTitle: listing.name,
      sellerName: listing.sellerName || '',
      quantity: listing.quantity || '',
      buyerName: buyer?.name || '',
      buyerEmail: buyer?.email || '',
      presets: PAYMENT_PRESETS
    });
  } catch (e) { next(e); }
});

r.post('/verify', async (req, res, next) => {
  try {
    const {
      orderId,
      paymentMethod = 'UPI',
      accountLabel = 'rahul.sharma@okaxis'
    } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: 'Order reference is required.' });
    }

    const intent = await PaymentIntent.findOne({ demoOrderId: orderId, buyerId: req.user.id });
    if (!intent) return res.status(404).json({ error: 'Payment request not found for this buyer.' });

    if (intent.status === 'paid') {
      const existing = await Order.findOne({
        buyerId: req.user.id,
        listingId: intent.listingId,
        paymentId: intent.demoPaymentId
      });
      return res.json({ success: true, order: existing });
    }

    const listing = await Listing.findOne({ _id: intent.listingId, status: 'Available' });
    if (!listing) {
      return res.status(409).json({ error: 'This listing is no longer available.' });
    }

    const paymentId = `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const methodSummary = accountLabel
      ? `${paymentMethod} (${String(accountLabel).slice(0, 40)})`
      : String(paymentMethod || 'UPI');

    const buyer = await User.findById(req.user.id).select('name').lean();
    const paidAt = new Date();
    const order = await Order.create({
      listingId: listing._id,
      listingTitle: listing.name,
      buyerId: req.user.id,
      sellerId: listing.sellerId,
      buyerName: buyer?.name || '',
      sellerName: listing.sellerName || '',
      amount: intent.amount,
      quantity: listing.quantity,
      status: 'Accepted',
      paymentStatus: 'paid',
      paymentMethod: methodSummary,
      paymentId,
      paidAt
    });

    const reserved = await Listing.findOneAndUpdate(
      { _id: listing._id, status: 'Available' },
      { $set: { status: 'Sold' } },
      { returnDocument: 'after' }
    );
    if (!reserved) {
      await Order.findByIdAndDelete(order._id);
      return res.status(409).json({ error: 'Another buyer has already purchased this listing.' });
    }

    intent.status = 'paid';
    intent.paymentMethod = methodSummary;
    intent.demoPaymentId = paymentId;
    intent.paidAt = paidAt;
    await intent.save();

    res.json({ success: true, order });
  } catch (e) { next(e); }
});

export default r;
