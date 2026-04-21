const db = require('../config/database');
const R = require('../utils/response');

// ── GET /api/v1/admin/users ──────────────────────────────────────────────────
const getAllUsers = (req, res) => {
  const users = db.users.map(({ password, ...u }) => u);
  return R.success(res, { users, total: users.length });
};

// ── DELETE /api/v1/admin/users/:id ──────────────────────────────────────────
const deleteUser = (req, res) => {
  const idx = db.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return R.notFound(res, 'User not found.');
  if (db.users[idx].id === req.user.id) {
    return R.badRequest(res, 'Admins cannot delete themselves.');
  }
  db.users.splice(idx, 1);
  // Cascade-delete tasks
  db.tasks = db.tasks.filter((t) => t.user_id !== req.params.id);
  return R.success(res, null, 'User deleted.');
};

// ── GET /api/v1/admin/stats ──────────────────────────────────────────────────
const getStats = (req, res) => {
  const stats = {
    totalUsers: db.users.length,
    totalTasks: db.tasks.length,
    tasksByStatus: {
      pending: db.tasks.filter((t) => t.status === 'pending').length,
      in_progress: db.tasks.filter((t) => t.status === 'in_progress').length,
      done: db.tasks.filter((t) => t.status === 'done').length,
    },
    tasksByPriority: {
      low: db.tasks.filter((t) => t.priority === 'low').length,
      medium: db.tasks.filter((t) => t.priority === 'medium').length,
      high: db.tasks.filter((t) => t.priority === 'high').length,
    },
  };
  return R.success(res, stats);
};

module.exports = { getAllUsers, deleteUser, getStats };
