// Global error handler, registered last.
// Maps Mongoose errors to meaningful JSON without exposing raw errors.
module.exports = function errorHandler(err, req, res, next) {
  // Validation error (schema rules) -> 400 with a list of messages
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: messages });
  }

  // Duplicate key (e.g. email already registered) -> 409
  if (err.code && err.code === 11000) {
    const field = Object.keys(err.keyValue || {}).join(', ');
    return res.status(409).json({
      success: false,
      message: `Duplicate value for: ${field || 'unique field'}`,
    });
  }

  // Invalid ObjectId -> 400
  if (err.name === 'CastError') {
    return res
      .status(400)
      .json({ success: false, message: `Invalid ${err.path}: not a valid ObjectId` });
  }

  console.error('[ERROR]', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
};
