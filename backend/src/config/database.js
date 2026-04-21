// In-memory database — simulates a Postgres schema with tables
// In production replace with pg / sequelize / prisma

const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

// ── Schema Definition (mirrors SQL DDL) ────────────────────────────────────
//
// TABLE users (
//   id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
//   name        VARCHAR(100) NOT NULL,
//   email       VARCHAR(255) UNIQUE NOT NULL,
//   password    VARCHAR(255) NOT NULL,     -- bcrypt hash
//   role        VARCHAR(10) DEFAULT 'user' CHECK (role IN ('user','admin')),
//   created_at  TIMESTAMPTZ DEFAULT NOW()
// );
//
// TABLE tasks (
//   id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
//   user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
//   title        VARCHAR(200) NOT NULL,
//   description  TEXT,
//   status       VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','in_progress','done')),
//   priority     VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
//   created_at   TIMESTAMPTZ DEFAULT NOW(),
//   updated_at   TIMESTAMPTZ DEFAULT NOW()
// );

const db = {
  users: [],
  tasks: [],
};

// Seed one admin user on startup
(async () => {
  const hash = await bcrypt.hash('Admin@123', 12);
  db.users.push({
    id: uuidv4(),
    name: 'Admin',
    email: 'admin@taskflow.dev',
    password: hash,
    role: 'admin',
    created_at: new Date().toISOString(),
  });
})();

module.exports = db;
