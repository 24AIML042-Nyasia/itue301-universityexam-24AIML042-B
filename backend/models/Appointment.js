const mongoose = require('mongoose');

const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30',
];

const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: Date, required: [true, 'date is required'] },
    timeSlot: { type: String, enum: TIME_SLOTS, required: [true, 'timeSlot is required'] },
    visitType: {
      type: String,
      enum: ['in-person', 'video'],
      default: 'in-person',
    },
    fee: { type: Number, min: [0, 'fee cannot be negative'] },
    status: {
      type: String,
      enum: [...STATUS_FLOW, 'cancelled'],
      default: 'booked',
    },
  },
  { timestamps: true }
);

// Prevent the same doctor being double-booked for a slot on a date.
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });

// Fast "my appointments, newest first" lookup.
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.TIME_SLOTS = TIME_SLOTS;
module.exports.STATUS_FLOW = STATUS_FLOW;
