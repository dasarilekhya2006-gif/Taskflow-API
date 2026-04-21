const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const R = require('../utils/response');

// ── GET /api/v1/tasks ────────────────────────────────────────────────────────
// users see only their own tasks; admins see all
const getTasks = (req, res) => {
  const { status, priority, page = 1, limit = 10 } = req.query;

  let tasks = req.user.role === 'admin'
    ? [...db.tasks]
    : db.tasks.filter((t) => t.user_id === req.user.id);

  // Filters
  if (status) tasks = tasks.filter((t) => t.status === status);
  if (priority) tasks = tasks.filter((t) => t.priority === priority);

  // Sort newest first
  tasks.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  // Pagination
  const total = tasks.length;
  const start = (Number(page) - 1) * Number(limit);
  const paged = tasks.slice(start, start + Number(limit));

  return R.success(res, {
    tasks: paged,
    pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) },
  });
};

// ── GET /api/v1/tasks/:id ────────────────────────────────────────────────────
const getTask = (req, res) => {
  const task = db.tasks.find((t) => t.id === req.params.id);
  if (!task) return R.notFound(res, 'Task not found.');
  if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
    return R.forbidden(res, 'Access denied.');
  }
  return R.success(res, task);
};

// ── POST /api/v1/tasks ───────────────────────────────────────────────────────
const createTask = (req, res) => {
  const { title, description = '', status = 'pending', priority = 'medium' } = req.body;
  const task = {
    id: uuidv4(),
    user_id: req.user.id,
    title,
    description,
    status,
    priority,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  db.tasks.push(task);
  return R.created(res, task, 'Task created.');
};

// ── PUT /api/v1/tasks/:id ────────────────────────────────────────────────────
const updateTask = (req, res) => {
  const idx = db.tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return R.notFound(res, 'Task not found.');

  const task = db.tasks[idx];
  if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
    return R.forbidden(res, 'Access denied.');
  }

  const allowed = ['title', 'description', 'status', 'priority'];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) task[field] = req.body[field];
  });
  task.updated_at = new Date().toISOString();

  return R.success(res, task, 'Task updated.');
};

// ── DELETE /api/v1/tasks/:id ─────────────────────────────────────────────────
const deleteTask = (req, res) => {
  const idx = db.tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return R.notFound(res, 'Task not found.');

  const task = db.tasks[idx];
  if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
    return R.forbidden(res, 'Access denied.');
  }

  db.tasks.splice(idx, 1);
  return R.success(res, null, 'Task deleted.');
};

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask };
