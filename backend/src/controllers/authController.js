const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { signToken } = require('../utils/jwt');
const R = require('../utils/response');

// ── POST /api/v1/auth/register ───────────────────────────────────────────────
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Duplicate email check
    if (db.users.find((u) => u.email === email)) {
      return R.badRequest(res, 'Email already in use.');
    }

    const hashed = await bcrypt.hash(password, 12);
    const user = {
      id: uuidv4(),
      name,
      email,
      password: hashed,
      role: 'user',
      created_at: new Date().toISOString(),
    };
    db.users.push(user);

    const token = signToken({ id: user.id, role: user.role });
    return R.created(res, { token, user: sanitise(user) }, 'Account created successfully.');
  } catch (err) {
    return R.error(res, 'Registration failed. Please try again.');
  }
};

// ── POST /api/v1/auth/login ──────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.users.find((u) => u.email === email);
    if (!user) return R.unauthorized(res, 'Invalid email or password.');

    const match = await bcrypt.compare(password, user.password);
    if (!match) return R.unauthorized(res, 'Invalid email or password.');

    const token = signToken({ id: user.id, role: user.role });
    return R.success(res, { token, user: sanitise(user) }, 'Login successful.');
  } catch {
    return R.error(res, 'Login failed. Please try again.');
  }
};

// ── GET /api/v1/auth/me ──────────────────────────────────────────────────────
const me = (req, res) => {
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return R.notFound(res, 'User not found.');
  return R.success(res, sanitise(user));
};

// Strips password before sending user object
const sanitise = ({ password, ...rest }) => rest;

module.exports = { register, login, me };
