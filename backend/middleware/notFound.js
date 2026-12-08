// 404 handler for unknown routes — structured JSON, no stack trace.
module.exports = function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};
