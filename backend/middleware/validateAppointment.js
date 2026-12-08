const mongoose = require('mongoose');
const { TIME_SLOTS } = require('../models/Appointment');

// Validates the POST /appointments body BEFORE any database call.
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'doctorId must be a valid ObjectId' });
  }

  if (!date || isNaN(new Date(date).getTime())) {
    return res.status(400).json({ success: false, message: 'date must be a valid date' });
  }

  // Store / compare dates at midnight UTC so same-day bookings match.
  const day = new Date(new Date(date).toISOString().slice(0, 10) + 'T00:00:00.000Z');
  const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
  if (day < today) {
    return res.status(400).json({ success: false, message: 'date cannot be in the past' });
  }

  if (!timeSlot || !TIME_SLOTS.includes(timeSlot)) {
    return res
      .status(400)
      .json({ success: false, message: `timeSlot must be one of: ${TIME_SLOTS.join(', ')}` });
  }

  if (visitType && !['in-person', 'video'].includes(visitType)) {
    return res
      .status(400)
      .json({ success: false, message: 'visitType must be in-person or video' });
  }

  // Normalized date reused by the route.
  req.body.date = day;
  next();
}

module.exports = validateAppointment;
