const express = require('express');

const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

// Business rule: video visits cost 80% of the doctor's fee, rounded.
function computeFee(doctor, visitType) {
  return visitType === 'video'
    ? Math.round(doctor.consultationFee * 0.8)
    : doctor.consultationFee;
}

// Unique human-readable reference, e.g. MS1760172345991-482
function generateAppointmentNo() {
  return `MS${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
}

// POST /api/v1/appointments - patient books an appointment.
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;

      // (a) doctor must exist and be available
      const doctor = await Doctor.findById(doctorId);
      if (!doctor) {
        return res.status(400).json({ success: false, message: 'Doctor not found' });
      }
      if (!doctor.isAvailable) {
        return res
          .status(400)
          .json({ success: false, message: `Dr. ${doctor.name} is not available for bookings` });
      }

      // (b) clash check: same doctor, same date, same slot, not cancelled
      const clash = await Appointment.findOne({
        doctorId,
        date,
        timeSlot,
        status: { $ne: 'cancelled' },
      });
      if (clash) {
        return res.status(409).json({
          success: false,
          message: `Slot already booked: Dr. ${doctor.name} at ${timeSlot} on that date (appointment ${clash.appointmentNo})`,
        });
      }

      // (c) fee is computed on the server, client value ignored
      const fee = computeFee(doctor, visitType);

      // (d) unique appointmentNo
      const appointment = await Appointment.create({
        appointmentNo: generateAppointmentNo(),
        patientId: req.user.id,
        doctorId,
        date,
        timeSlot,
        visitType,
        fee,
        status: 'booked',
      });

      const patient = await User.findById(req.user.id).select('name');

      // (e) saved - 201 goes out WITHOUT waiting for the reminder.
      // Background work is emitted to the event system (Task 5c).
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        patientName: patient ? patient.name : 'patient',
        doctorName: doctor.name,
        date: date.toISOString().slice(0, 10),
        timeSlot,
      });

      res.status(201).json({
        success: true,
        message: 'Appointment booked',
        data: {
          id: appointment._id,
          appointmentNo: appointment.appointmentNo,
          doctorName: doctor.name,
          date: date.toISOString().slice(0, 10),
          timeSlot,
          visitType,
          fee,
          status: appointment.status,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/appointments/my - the logged-in patient's appointments,
// newest first, with doctor name + specialization populated.
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, timeSlot: 1 });

    res.json({ success: true, data: appointments });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel - owner only (403 otherwise),
// only while status is 'booked'.
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ success: false, message: 'You can only cancel your own appointments' });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel: appointment is already '${appointment.status}'`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    // Populate doctorId so the response matches GET /appointments/my shape.
    await appointment.populate('doctorId', 'name specialization');

    res.json({ success: true, message: 'Appointment cancelled', data: appointment });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/status - doctor moves the visit
// forward one step: booked -> checked-in -> in-consultation -> completed.
// Backward or skipped moves are rejected with 400.
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const { STATUS_FLOW } = require('../models/Appointment');

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const current = appointment.status;
    const idx = STATUS_FLOW.indexOf(current);

    if (idx === -1) {
      return res
        .status(400)
        .json({ success: false, message: `Cannot advance: appointment is '${current}'` });
    }
    if (idx === STATUS_FLOW.length - 1) {
      return res.status(400).json({ success: false, message: 'Appointment is already completed' });
    }

    appointment.status = STATUS_FLOW[idx + 1];
    await appointment.save();

    res.json({
      success: true,
      message: `Status moved ${current} -> ${appointment.status}`,
      data: appointment,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
