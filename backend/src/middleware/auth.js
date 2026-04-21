const { verifyToken } = require('../utils/jwt');
const { unauthorized, forbidden } = require('../utils/response');
const db = require('../config/database');

/**
 * authenticate — verifies Bearer JWT in Authorization header.
 * Attaches decoded user to req.user.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return unauthorized(res, 'Access denied. No token provided.');
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);
    // Confirm user still exists in DB
    const user = db.users.find((u) => u.id === decoded.id);
    if (!user) return unauthorized(res, 'User no longer exists.');
    req.user = { id: user.id, role: user.role, name: user.name, email: user.email };
    next();
  } catch {
    return unauthorized(res, 'Invalid or expired token.');
  }
};

/**
 * authorise — role-based guard factory.
 * Usage: router.get('/admin', authenticate, authorise('admin'), handler)
 */
const authorise = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return forbidden(res, 'You do not have permission to perform this action.');
  }
  next();
};

module.exports = { authenticate, authorise };
