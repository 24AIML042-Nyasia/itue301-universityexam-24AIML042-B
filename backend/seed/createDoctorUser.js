// Creates the doctor LOGIN account. Per the paper's hint, the doctor role
// cannot come through /auth/register (it always registers patients), so the
// role is set directly here in the database.
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

async function run() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/medislot');

  const hash = await bcrypt.hash('doc1234', 10);
  const doc = await User.findOneAndUpdate(
    { email: 'doctor@medislot.com' },
    {
      name: 'Anita Rao',
      email: 'doctor@medislot.com',
      phone: '9876500011',
      password: hash,
      role: 'doctor',
    },
    { upsert: true, new: true }
  );
  console.log('Doctor login ready:', doc.email, 'role:', doc.role);
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
