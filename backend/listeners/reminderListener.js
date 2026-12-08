const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Handles 'appointment-booked': simulates sending an SMS reminder.
// Runs asynchronously in the background — the API response is never
// delayed by this work.
appointmentEvents.on('appointment-booked', async (payload) => {
  const startedAt = new Date().toISOString();
  try {
    console.log(`[REMINDER] start  ${startedAt} appt=${payload.appointmentNo}`);

    // Simulate a slow external SMS gateway (2 seconds).
    await delay(2000);

    console.log(
      `[REMINDER] done    ${new Date().toISOString()} appt=${payload.appointmentNo} ` +
        `-> SMS for ${payload.patientName}: Dr. ${payload.doctorName} on ${payload.date} at ${payload.timeSlot}`
    );
  } catch (err) {
    // Caught and logged — never crashes the server.
    console.error('[REMINDER] failed:', err.message);
  }
});
