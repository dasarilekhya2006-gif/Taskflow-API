const { body, validationResult } = require('express-validator');
const { badRequest } = require('../utils/response');

/** Run collected validation rules and short-circuit if errors exist */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return badRequest(res, 'Validation failed', errors.array());
  }
  next();
};

// ── Auth validators ──────────────────────────────────────────────────────────

const registerRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters.'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Must be a valid email.')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required.')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters.')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter.')
    .matches(/[0-9]/).withMessage('Password must contain at least one number.'),
];

const loginRules = [
  body('email').trim().notEmpty().withMessage('Email is required.').isEmail().normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required.'),
];

// ── Task validators ──────────────────────────────────────────────────────────

const createTaskRules = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required.')
    .isLength({ max: 200 }).withMessage('Title must be ≤ 200 characters.'),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('status')
    .optional()
    .isIn(['pending', 'in_progress', 'done']).withMessage('Status must be pending | in_progress | done.'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high']).withMessage('Priority must be low | medium | high.'),
];

const updateTaskRules = [
  body('title').optional().trim().isLength({ min: 1, max: 200 }),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('status').optional().isIn(['pending', 'in_progress', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high']),
];

module.exports = {
  validate,
  registerRules,
  loginRules,
  createTaskRules,
  updateTaskRules,
};
