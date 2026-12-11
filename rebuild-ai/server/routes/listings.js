import express from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Listing from '../models/Listing.js';
import Assessment from '../models/Assessment.js';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const r = express.Router();
r.use(requireAuth);

const CITY_COORDS = {
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  mysuru: [12.2958, 76.6394],
  mysore: [12.2958, 76.6394],
  mumbai: [19.076, 72.8777],
  pune: [18.5204, 73.8567],
  delhi: [28.6139, 77.209],
  hyderabad: [17.385, 78.4867],
  chennai: [13.0827, 80.2707],
  kolkata: [22.5726, 88.3639],
  kochi: [9.9312, 76.2673],
  jaipur: [26.9124, 75.7873],
  ahmedabad: [23.0225, 72.5714],
  coimbatore: [11.0168, 76.9558]
};

function resolveCoords(locationText, latInput, lngInput) {
  const lat = latInput !== undefined && latInput !== null && latInput !== '' ? Number(latInput) : NaN;
  const lng = lngInput !== undefined && lngInput !== null && lngInput !== '' ? Number(lngInput) : NaN;
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
    return { latitude: lat, longitude: lng };
  }
  const lower = String(locationText || '').toLowerCase();
  for (const [city, coords] of Object.entries(CITY_COORDS)) {
    if (lower.includes(city)) return { latitude: coords[0], longitude: coords[1] };
  }
  return { latitude: null, longitude: null };
}

const DEMO_LISTINGS = [
  {
    name: 'Reclaimed Red Clay Bricks (Batch of 1,200)',
    description: 'Salvaged solid terracotta clay bricks from a 12-year-old residential teardown. Mortar cleaned and palletized for immediate pickup.',
    category: 'Bricks',
    condition: 'Good',
    quantity: '1,200 bricks',
    price: 8400,
    location: 'Indiranagar, Bengaluru',
    latitude: 12.9784,
    longitude: 77.6408,
    assessment: {
      material: 'Red Clay Bricks',
      grade: 'Good',
      conditionGrade: 'Good',
      visibleCondition: 'Clean edges, uniform colour, minimal mortar residue',
      visibleDefects: ['Minor surface dust on outer stack'],
      reuseRecommendation: 'Suitable for non-load-bearing partition walls and landscaping after standard site inspection.',
      summary: 'Well-preserved reclaimed bricks ready for reuse.'
    }
  },
  {
    name: 'Seasoned Teakwood Door Frames & Shutters',
    description: 'Six solid teakwood door frames removed during an office interior renovation. Straight grain with minor hinge marks.',
    category: 'Doors & Windows',
    condition: 'Good',
    quantity: '6 frames',
    price: 19500,
    location: 'Whitefield, Bengaluru',
    latitude: 12.9698,
    longitude: 77.75,
    assessment: {
      material: 'Teakwood Timber',
      grade: 'Good',
      conditionGrade: 'Good',
      visibleCondition: 'Intact timber sections with original polish',
      visibleDefects: ['Old screw holes around hinge recesses'],
      reuseRecommendation: 'Recommended for carpentry refurbishment or direct residential fit-out.',
      summary: 'High-salvage-value hardwood door frames.'
    }
  },
  {
    name: 'Surplus TMT Steel Reinforcement Bars (12mm)',
    description: 'Unused leftover 12mm Fe500D TMT steel rods stored under covered shed on a completed commercial site.',
    category: 'Metal',
    condition: 'Good',
    quantity: '450 kg',
    price: 24500,
    location: 'Andheri East, Mumbai',
    latitude: 19.1136,
    longitude: 72.8697,
    assessment: {
      material: 'TMT Steel Rebar',
      grade: 'Good',
      conditionGrade: 'Good',
      visibleCondition: 'Straight bars with minimal surface oxidation',
      visibleDefects: ['Light dust near bundle ends'],
      reuseRecommendation: 'Suitable for secondary structural work after engineer verification.',
      summary: 'Clean surplus steel bars in good visible condition.'
    }
  },
  {
    name: 'Reclaimed Vitrified Floor Tiles (600x600mm)',
    description: 'Unboxed surplus matte grey vitrified tiles from a retail showroom project. Uniform batch shade.',
    category: 'Tiles',
    condition: 'Good',
    quantity: '320 sq ft',
    price: 9600,
    location: 'Kothrud, Pune',
    latitude: 18.5074,
    longitude: 73.8077,
    assessment: {
      material: 'Vitrified Ceramic Tiles',
      grade: 'Good',
      conditionGrade: 'Good',
      visibleCondition: 'Unchipped corners, clean glazed surface',
      visibleDefects: [],
      reuseRecommendation: 'Ready for direct flooring or wall cladding reuse.',
      summary: 'Surplus unused tiles in consistent shade.'
    }
  },
  {
    name: 'Salvaged Pinewood Shuttering Planks',
    description: 'Used formwork timber planks from one slab cycle. Denailing completed and stacked dry.',
    category: 'Wood',
    condition: 'Fair',
    quantity: '35 planks',
    price: 7200,
    location: 'Gachibowli, Hyderabad',
    latitude: 17.4401,
    longitude: 78.3489,
    assessment: {
      material: 'Pinewood Formwork Planks',
      grade: 'Fair',
      conditionGrade: 'Fair',
      visibleCondition: 'Sound planks with minor cement staining',
      visibleDefects: ['Surface concrete residue', 'Minor nail indentations'],
      reuseRecommendation: 'Suitable for temporary shuttering, scaffolding walkways, or rustic joinery.',
      summary: 'Usable formwork timber in fair visible condition.'
    }
  },
  {
    name: 'Precast Concrete Interlocking Paver Blocks',
    description: '60mm M35 zig-zag paver blocks lifted from a temporary driveway. Sound edges and ready for relaying.',
    category: 'Concrete',
    condition: 'Fair',
    quantity: '800 blocks',
    price: 11200,
    location: 'Guindy, Chennai',
    latitude: 13.0067,
    longitude: 80.2206,
    assessment: {
      material: 'Concrete Paver Blocks',
      grade: 'Fair',
      conditionGrade: 'Fair',
      visibleCondition: 'Intact blocks with light surface wear',
      visibleDefects: ['Minor edge scuffing on ~5% of blocks'],
      reuseRecommendation: 'Ideal for courtyards, parking bays, and walkways.',
      summary: 'Durable salvaged pavers ready for site reuse.'
    }
  }
];

r.get('/', async (req, res, next) => {
  try {
    const filter = req.query.mine === 'true' ? { sellerId: req.user.id } : { status: 'Available' };
    if (req.user.role === 'seller' && req.query.mine !== 'true') filter.status = 'Available';
    const items = await Listing.find(filter).sort({ createdAt: -1 }).lean();
    res.json(items.map(x => ({ ...x, id: String(x._id), seller: String(x.sellerId) })));
  } catch (e) { next(e); }
});

r.post('/demo-seed', async (req, res, next) => {
  try {
    const demoEmail = 'demo.seller@rebuildai.local';
    let demoSeller = await User.findOne({ email: demoEmail });
    if (!demoSeller) {
      const passwordHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
      demoSeller = await User.create({
        name: 'GreenSalvage Traders',
        email: demoEmail,
        passwordHash,
        role: 'seller',
        location: 'Bengaluru, Karnataka',
        gpsLocation: { lat: 12.9716, lng: 77.5946, label: 'Bengaluru, Karnataka' },
        businessName: 'GreenSalvage Traders',
        businessType: 'Partnership',
        kycVerified: true
      });
    }

    const existingAvailable = await Listing.find({ sellerId: demoSeller._id, status: 'Available' }).select('name').lean();
    const existingNames = new Set(existingAvailable.map(x => x.name));
    const toInsert = DEMO_LISTINGS
      .filter(item => !existingNames.has(item.name))
      .map(item => ({ ...item, sellerId: demoSeller._id, sellerName: demoSeller.name, status: 'Available' }));

    let insertedCount = 0;
    if (toInsert.length) {
      const created = await Listing.insertMany(toInsert);
      insertedCount = created.length;
    }

    res.json({
      ok: true,
      insertedCount,
      message: insertedCount
        ? `Loaded ${insertedCount} sample material listings with GPS coordinates.`
        : 'Sample listings are already available in the marketplace.'
    });
  } catch (e) { next(e); }
});

r.post('/', requireRole('seller'), async (req, res, next) => {
  try {
    const { name, description = '', category, quantity, price, location = '', latitude, longitude, assessmentId } = req.body;
    if (!name?.trim() || !description?.trim() || !category || !quantity?.trim() || !Number.isFinite(Number(price)) || Number(price) <= 0) {
      return res.status(400).json({ error: 'Complete the material name, description, category, quantity and a valid price.' });
    }
    if (!mongoose.isValidObjectId(assessmentId)) {
      return res.status(400).json({ error: 'A valid AI assessment is required before publishing.' });
    }
    const verified = await Assessment.findOne({ _id: assessmentId, sellerId: req.user.id, usedAt: null });
    if (!verified || !['fair', 'good'].includes(String(verified.grade).toLowerCase())) {
      return res.status(400).json({ error: 'Only your unused Good or Fair AI assessment can be published. Complete a new AI assessment first.' });
    }
    const u = await User.findById(req.user.id);
    const assessment = verified.toObject();
    delete assessment._id;
    delete assessment.__v;
    delete assessment.sellerId;
    delete assessment.usedAt;
    delete assessment.listingId;

    const coords = resolveCoords(location, latitude, longitude);
    const x = await Listing.create({
      sellerId: req.user.id,
      sellerName: u.name,
      name,
      description,
      category,
      condition: verified.grade,
      quantity,
      price: Number(price),
      location,
      latitude: coords.latitude,
      longitude: coords.longitude,
      assessment
    });
    verified.usedAt = new Date();
    verified.listingId = x._id;
    await verified.save();
    res.status(201).json({ ...x.toObject(), id: String(x._id), seller: String(x.sellerId) });
  } catch (e) { next(e); }
});

r.patch('/:id', requireRole('seller'), async (req, res, next) => {
  try {
    const x = await Listing.findOne({ _id: req.params.id, sellerId: req.user.id });
    if (!x) return res.status(404).json({ error: 'Listing not found.' });
    for (const k of ['name', 'category', 'quantity', 'location', 'status']) {
      if (req.body[k] !== undefined) x[k] = req.body[k];
    }
    if (req.body.price !== undefined) x.price = Number(req.body.price);
    if (req.body.latitude !== undefined || req.body.longitude !== undefined || req.body.location !== undefined) {
      const coords = resolveCoords(x.location, req.body.latitude ?? x.latitude, req.body.longitude ?? x.longitude);
      x.latitude = coords.latitude;
      x.longitude = coords.longitude;
    }
    if (req.body.assessment !== undefined) {
      return res.status(400).json({ error: 'Assessment reports are linked only when a verified assessment is used to publish a listing.' });
    }
    await x.save();
    res.json(x);
  } catch (e) { next(e); }
});

r.delete('/:id', requireRole('seller'), async (req, res, next) => {
  try {
    const x = await Listing.findOneAndDelete({ _id: req.params.id, sellerId: req.user.id });
    if (!x) return res.status(404).json({ error: 'Listing not found.' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default r;
