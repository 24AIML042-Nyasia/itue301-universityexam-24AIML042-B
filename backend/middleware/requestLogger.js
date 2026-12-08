// Global request logger: [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
// Uses res.on('finish') so the final status code is captured.
module.exports = function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(
      `[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${ms.toFixed(1)} ms]`
    );
  });

  next();
};
