const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'name is required'], trim: true },
    specialization: { type: String, required: [true, 'specialization is required'], trim: true },
    consultationFee: {
      type: Number,
      required: [true, 'consultationFee is required'],
      min: [100, 'consultationFee must be at least 100'],
      max: [5000, 'consultationFee cannot exceed 5000'],
    },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);
