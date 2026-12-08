const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'name is required'], trim: true },
    email: {
      type: String,
      required: [true, 'email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    // select:false so the hash never comes back in queries/responses.
    password: { type: String, required: [true, 'password is required'], select: false },
    phone: {
      type: String,
      required: [true, 'phone is required'],
      match: [/^[0-9]{10}$/, 'phone must be exactly 10 digits'],
    },
    role: {
      type: String,
      enum: ['patient', 'doctor', 'admin'],
      default: 'patient',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
