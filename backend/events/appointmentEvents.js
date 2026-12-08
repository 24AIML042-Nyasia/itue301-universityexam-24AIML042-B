const EventEmitter = require('events');

// Custom event emitter for appointment lifecycle events.
class AppointmentEventEmitter extends EventEmitter {}

// Single shared instance across the app.
const appointmentEvents = new AppointmentEventEmitter();

// Safety: unhandled listener errors must never crash the server.
appointmentEvents.on('error', (err) => {
  console.error('[EVENTS] listener error:', err.message);
});

module.exports = appointmentEvents;
