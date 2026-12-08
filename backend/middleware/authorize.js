// authorize('doctor') or authorize('doctor', 'admin'):
// returns 403 when req.user.role is not in the allowed list.
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied: requires role ${roles.join(' or ')}`,
      });
    }
    next();
  };
}

module.exports = authorize;
