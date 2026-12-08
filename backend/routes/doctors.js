const express = require('express');
const NodeCache = require('node-cache');

const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

// In-memory cache for the doctor list, 60-second TTL (Task 5a).
const cache = new NodeCache({ stdTTL: 60 });
const CACHE_KEY = 'doctors:all';

// GET /api/v1/doctors — public, cached for 60s.
// X-Cache: MISS (from MongoDB) or HIT (from memory).
router.get('/', async (req, res, next) => {
  try {
    const cached = cache.get(CACHE_KEY);
    if (cached) {
      return res
        .set('X-Cache', 'HIT')
        .json({ success: true, source: 'cache', data: cached });
    }

    const doctors = await Doctor.find({}).lean();

    cache.set(CACHE_KEY, doctors);

    res.set('X-Cache', 'MISS').json({ success: true, source: 'db', data: doctors });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/doctors/:id — doctor only. Toggles isAvailable
// and invalidates the cached list so the next GET is a MISS.
router.patch('/:id', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    // Single-key invalidation.
    cache.del(CACHE_KEY);

    res.json({
      success: true,
      message: `Dr. ${doctor.name} is now ${doctor.isAvailable ? 'available' : 'unavailable'}`,
      data: doctor,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
