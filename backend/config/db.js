const mongoose = require('mongoose');

// Single shared connection helper. Mongoose caches the connection,
// so calling this multiple times is safe.
async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/medislot';
  await mongoose.connect(uri);
  console.log(`[DB] connected: ${mongoose.connection.name}`);
}

module.exports = connectDB;
