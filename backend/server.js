require('dotenv').config();

const express = require('express');
const cors = require('cors');

const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const doctorRoutes = require('./routes/doctors');
const appointmentRoutes = require('./routes/appointments');

// Register the background listener ONCE at server start (Task 5).
require('./listeners/reminderListener');

const app = express();

app.use(cors());
app.use(express.json());

// Global request logger — applies to every request.
app.use(requestLogger);

// Simple health probe.
app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'MediSlot API is running' });
});

// Versioned REST routes (Task 3).
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);

// 404 + global error handler — registered LAST (Task 3).
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[SERVER] MediSlot API listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[DB] connection failed:', err.message);
    process.exit(1);
  });
