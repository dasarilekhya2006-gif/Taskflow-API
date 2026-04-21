# Scalability & Deployment Notes — TaskFlow

## Current Architecture (Monolith)

```
Client (React SPA)
       │
       ▼
  Nginx / CDN  ─── static assets
       │
       ▼
Express API (Node.js)
       │
  ┌────┴────┐
  │         │
 PostgreSQL Redis
```

---

## 1. Database Layer

**Current:** In-memory JS objects (dev/demo only).

**Production path:**
- Drop in **PostgreSQL** via `pg` + Sequelize / Prisma
- Add connection pooling (`pg-pool`, max: 20 per instance)
- Read replicas for heavy read workloads
- Indexes on `tasks.user_id`, `tasks.status`, `tasks.priority` (already in schema DDL)
- Use `updated_at` triggers for cache invalidation

---

## 2. Caching (Redis)

| Use case | Strategy | TTL |
|----------|----------|-----|
| User profile (`/auth/me`) | Cache-aside | 5 min |
| Task list per user | Cache-aside, invalidate on mutation | 2 min |
| JWT blacklist (logout) | SET with EX = token remaining lifetime | dynamic |
| Rate limit counters | Sliding window in Redis | 1 min |

```js
// Example: cache-aside pattern
const cached = await redis.get(`tasks:${userId}`);
if (cached) return JSON.parse(cached);
const tasks = await db.query(...);
await redis.setex(`tasks:${userId}`, 120, JSON.stringify(tasks));
```

---

## 3. Horizontal Scaling

- Stateless API (JWT, no server-side sessions) → scale with **PM2 cluster** or **Docker replicas**
- `docker-compose.yml` orchestrates API + Postgres + Redis
- Add **Nginx** as reverse proxy / load balancer (round-robin across API containers)

```
                  ┌─────────────┐
   Client ──────► │    Nginx    │
                  └──┬──┬──┬───┘
                     │  │  │
              API:1  │  │  │ API:2  API:3
                     ▼  ▼  ▼
                  (stateless Node instances)
                         │
                    PostgreSQL (primary)
                    + read replicas
                         │
                       Redis
```

---

## 4. Microservices Path (future)

The current modular structure (one controller per domain) maps cleanly to services:

| Service | Owns |
|---------|------|
| `auth-service` | `/auth/*` — users table, JWTs |
| `task-service` | `/tasks/*` — tasks table |
| `admin-service` | `/admin/*` — admin operations |

Inter-service communication: **REST** (internal) or **message queue** (RabbitMQ / BullMQ) for async ops (e.g. send email on registration).

API Gateway (Kong / Nginx) handles routing, rate limiting, and auth token forwarding.

---

## 5. Observability

| Concern | Tool |
|---------|------|
| Structured logging | Winston + JSON output |
| Distributed tracing | OpenTelemetry + Jaeger |
| Metrics | Prometheus + Grafana |
| Uptime monitoring | UptimeRobot / Datadog |
| Error tracking | Sentry |

---

## 6. Docker

```dockerfile
# backend/Dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY src/ ./src/
EXPOSE 5000
CMD ["node", "src/server.js"]
```

```yaml
# docker-compose.yml (production sketch)
version: "3.9"
services:
  api:
    build: ./backend
    ports: ["5000:5000"]
    environment:
      - DATABASE_URL=postgres://user:pass@db:5432/taskflow
      - REDIS_URL=redis://cache:6379
      - JWT_SECRET=${JWT_SECRET}
    depends_on: [db, cache]
    deploy:
      replicas: 3

  db:
    image: postgres:16-alpine
    volumes: [pgdata:/var/lib/postgresql/data]

  cache:
    image: redis:7-alpine

volumes:
  pgdata:
```

---

## 7. CI/CD Sketch

```
Push to main
   │
   ▼
GitHub Actions
   ├── lint + test
   ├── docker build & push to ECR
   └── deploy to ECS / Railway / Render
```
