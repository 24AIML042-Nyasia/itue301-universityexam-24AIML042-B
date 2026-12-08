// Seeds 3 doctors (one unavailable) into the medislot database.
// Run: npm run seed   (from /backend)
require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');

const DOCTORS = [
  { name: 'Anita Rao', specialization: 'General Physician', consultationFee: 500, isAvailable: true },
  { name: 'Ravi Menon', specialization: 'Cardiologist', consultationFee: 1200, isAvailable: true },
  { name: 'Sneha Kulkarni', specialization: 'Dermatologist', consultationFee: 800, isAvailable: false },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/medislot');
  await Doctor.deleteMany({});
  const docs = await Doctor.insertMany(DOCTORS);
  docs.forEach((d) =>
    console.log(`Seeded: Dr. ${d.name} (${d.specialization}) fee=${d.consultationFee} available=${d.isAvailable}`)
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
