import express from 'express';
import mongoose from 'mongoose';
import Listing from '../models/Listing.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const r = express.Router();
r.use(requireAuth);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

r.get('/', async (req, res, next) => {
  try {
    const f = req.user.role === 'buyer' ? { buyerId: req.user.id } : { sellerId: req.user.id };
    res.json(await Order.find(f).sort({ createdAt: -1 }).lean());
  } catch (e) { next(e); }
});

r.post('/', async (req, res, next) => {
  try {
    if (req.user.role !== 'buyer') return res.status(403).json({ error: 'Only buyers can place an enquiry/order.' });
    const { listingId, visitDate = '', alternativeVisitDate = '', enquiryNote = '' } = req.body || {};
    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ error: 'Invalid listing.' });
    if (!DATE_RE.test(visitDate) || !DATE_RE.test(alternativeVisitDate)) {
      return res.status(400).json({ error: 'Please select both a visit date and an alternative visit date.' });
    }
    if (visitDate === alternativeVisitDate) {
      return res.status(400).json({ error: 'Please choose a different alternative date for the visit.' });
    }
    const l = await Listing.findOne({ _id: listingId, status: 'Available' });
    if (!l) return res.status(404).json({ error: 'This listing is no longer available.' });
    const u = await User.findById(req.user.id);
    const o = await Order.create({
      listingId: l._id,
      listingTitle: l.name,
      buyerId: req.user.id,
      sellerId: l.sellerId,
      buyerName: u.name,
      sellerName: l.sellerName,
      amount: l.price,
      quantity: l.quantity,
      visitDate,
      alternativeVisitDate,
      enquiryNote: String(enquiryNote || '').trim().slice(0, 1000)
    });
    res.status(201).json(o);
  } catch (e) { next(e); }
});

r.patch('/:id', async (req, res, next) => {
  try {
    const o = await Order.findById(req.params.id);
    if (!o || String(o.sellerId) !== req.user.id || req.user.role !== 'seller') {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (!['Accepted', 'Declined', 'Completed'].includes(req.body.status)) {
      return res.status(400).json({ error: 'Invalid order status.' });
    }
    o.status = req.body.status;
    await o.save();
    res.json(o);
  } catch (e) { next(e); }
});

export default r;
