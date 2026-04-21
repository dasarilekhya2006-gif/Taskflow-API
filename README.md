# TaskFlow API

> Scalable REST API with JWT Authentication, Role-Based Access Control, and Task Management.

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| Runtime | Node.js 18+ |
| Framework | Express.js |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Validation | express-validator |
| Docs | Swagger / OpenAPI 3.0 |
| DB (dev) | In-memory (mirrors Postgres schema) |
| DB (prod) | PostgreSQL via pg / Sequelize |

---

## Quick Start

```bash
# 1 — Install dependencies
cd backend
npm install

# 2 — Configure environment
cp .env.example .env
# Edit JWT_SECRET in .env

# 3 — Start dev server (hot-reload)
npm run dev

# 4 — Open frontend
open frontend/index.html   # or serve with any static server
```

**Server:** http://localhost:5000  
**Swagger docs:** http://localhost:5000/api-docs  
**Seed admin:** `admin@taskflow.dev` / `Admin@123`

---

## Project Structure

```
taskflow/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js      # In-memory DB (swap for pg/mongoose)
│   │   │   └── swagger.js       # OpenAPI spec config
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── taskController.js
│   │   │   └── adminController.js
│   │   ├── middleware/
│   │   │   ├── auth.js          # JWT verify + role guard
│   │   │   └── validate.js      # express-validator rules
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── tasks.js
│   │   │   └── admin.js
│   │   ├── utils/
│   │   │   ├── jwt.js
│   │   │   └── response.js      # Standardised API envelopes
│   │   └── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    └── index.html               # Single-file React SPA
```

---

## API Reference

### Base URL
```
http://localhost:5000/api/v1
```

### Authentication

All protected endpoints require:
```
Authorization: Bearer <token>
```

### Endpoints

#### Auth
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | ✗ | Register user |
| POST | `/auth/login` | ✗ | Login → JWT |
| GET | `/auth/me` | ✓ | Get profile |

#### Tasks
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/tasks` | ✓ | List tasks (own / all for admin) |
| GET | `/tasks/:id` | ✓ | Get single task |
| POST | `/tasks` | ✓ | Create task |
| PUT | `/tasks/:id` | ✓ | Update task |
| DELETE | `/tasks/:id` | ✓ | Delete task |

Query params for GET `/tasks`: `status`, `priority`, `page`, `limit`

#### Admin (role: admin only)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/stats` | Platform statistics |
| GET | `/admin/users` | All users |
| DELETE | `/admin/users/:id` | Delete user + cascade tasks |

---

## Response Envelope

Every response follows the same shape:

```json
{
  "success": true,
  "message": "OK",
  "data": { ... }
}
```

Errors:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "msg": "...", "path": "email" }]
}
```

---

## Database Schema (PostgreSQL DDL)

```sql
CREATE TABLE users (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(255) UNIQUE NOT NULL,
  password   VARCHAR(255) NOT NULL,
  role       VARCHAR(10) DEFAULT 'user' CHECK (role IN ('user','admin')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE tasks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  status      VARCHAR(20) DEFAULT 'pending'
              CHECK (status IN ('pending','in_progress','done')),
  priority    VARCHAR(10) DEFAULT 'medium'
              CHECK (priority IN ('low','medium','high')),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_status  ON tasks(status);
```

---

## Security Practices

- Passwords hashed with **bcrypt** (cost factor 12)
- JWTs signed with **HS256**, configurable expiry
- Input sanitised and validated on every mutation route
- Role guard middleware prevents privilege escalation
- `Authorization` header only — no tokens in query strings
- JSON body size capped at `10kb`
- CORS configured (restrict origins in production)

---

## Scalability Note

See [SCALABILITY.md](./SCALABILITY.md) for a detailed breakdown.

**TL;DR:** swap the in-memory DB for PostgreSQL, add Redis for token blacklisting and caching, containerise with Docker, and route traffic through an Nginx load balancer. The modular controller/route structure supports easy decomposition into microservices.
