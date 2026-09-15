# PROJECT SPECIFICATIONS - Gestion de Actividades

> **Purpose:** This document describes the full project structure, modules, API, database, and known issues.
> It is designed to be consumed by AI coding assistants (Claude Code, Cursor, Copilot, etc.) to quickly understand the codebase.

---

## 1. PROJECT OVERVIEW

**Name:** Gestion de Actividades (Activity Management System)

**Description:** A Kanban-style activity/task management system for work teams. It includes:
- A REST API backend (NestJS)
- A mobile application (React Native + Expo, iOS/Android)
- A web application (React + @dnd-kit drag-and-drop)

**Workflow:** Activities move through states: PENDIENTE -> EN_PROCESO -> COMPLETADA (or CANCELADA). Admins create activities, Encargados manage them, and Trabajadores execute and report results.

**Roles:**
- `ADMINISTRADOR` - Full access. Manages users and all activities.
- `ENCARGADO` - Creates/manages activities. Views own activities.
- `TRABAJADOR` - Views assigned activities, submits results/images.

---

## 2. TECH STACK

| Layer | Technology | Version |
|-------|-----------|---------|
| Backend | NestJS | 12.x |
| ORM | Prisma | 5.22 |
| Database | PostgreSQL | latest |
| Auth | JWT (Passport.js) | - |
| WebSockets | Socket.IO | 4.8 |
| Mobile/Web | React Native + Expo | SDK 52 |
| State | TanStack React Query | 5.x |
| Drag-and-Drop | @dnd-kit | 6.3 / 10.0 |
| Tests | Vitest + supertest | 4.1 |
| Process Manager | PM2 | - |
| Reverse Proxy | Nginx | - |
| TypeScript | Backend: 6.0, Mobile: 5.3 | - |

---

## 3. DIRECTORY STRUCTURE

```
gestion-de-actividades/
├── README.md                    # Full project documentation
├── GUIA-ESTUDIO.md              # Study guide for all technologies
├── schema_v2.sql                # Standalone SQL schema
├── PROJECT_SPEC.md              # This file
│
├── backend/                     # NestJS REST API + WebSocket
│   ├── .env                     # Environment config (DATABASE_URL, JWT_SECRET, PORT)
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma        # Data model (7 tables)
│   │   ├── seed.ts              # Seed script (3 test users)
│   │   └── migrations/          # SQL migrations
│   ├── src/
│   │   ├── main.ts              # Entry point
│   │   ├── app.module.ts        # Root module
│   │   ├── auth/                # JWT authentication
│   │   ├── usuarios/            # User CRUD
│   │   ├── actividades/         # Activity CRUD + state machine
│   │   ├── asignaciones/        # Worker assignment
│   │   ├── resultados/          # Activity results
│   │   ├── imagenes/            # Image upload
│   │   ├── historial/           # Audit log
│   │   ├── events/              # WebSocket gateway
│   │   ├── prisma/              # Prisma service
│   │   └── common/              # Guards, decorators, filters
│   └── test/                    # E2E tests (minimal)
│
├── mobile/                      # React Native + Expo (cross-platform)
│   ├── App.tsx                  # Root component
│   ├── index.ts                 # Entry point
│   └── src/
│       ├── api/                 # HTTP client (Axios)
│       ├── screens/             # Screen components (native + .web.tsx)
│       ├── components/          # Reusable components
│       ├── hooks/               # Custom React hooks
│       ├── context/             # Auth context
│       ├── navigation/          # React Navigation
│       ├── lib/                 # Utilities, constants, storage
│       └── types/               # TypeScript types
│
├── deploy/                      # Production deployment
│   ├── deploy.sh                # Debian 12 deploy script
│   ├── ecosystem.config.js      # PM2 config
│   └── nginx-gestion.conf       # Nginx config
│
└── docs/                        # PDF manuals
```

---

## 4. DATABASE SCHEMA (PostgreSQL - 7 tables)

### usuarios
System users with role-based access.
| Column | Type | Constraints |
|--------|------|-------------|
| id | BigInt | PK, auto-increment |
| nombre | String | required |
| apellido | String | required |
| email | String | UNIQUE, required |
| password_hash | String | required |
| rol | Enum | ADMINISTRADOR / ENCARGADO / TRABAJADOR |
| activo | Boolean | default true (soft delete) |
| created_at | DateTime | auto |
| updated_at | DateTime | auto |

### trabajadores
Worker profile (1:1 with usuarios where rol=TRABAJADOR).
| Column | Type | Constraints |
|--------|------|-------------|
| id | BigInt | PK |
| usuario_id | BigInt | UNIQUE FK -> usuarios |
| nombre | String | (duplicated from usuarios) |
| apellido | String | (duplicated from usuarios) |
| email | String | UNIQUE |
| activo | Boolean | |

### actividades
Kanban items / tasks.
| Column | Type | Constraints |
|--------|------|-------------|
| id | BigInt | PK |
| titulo | String | required |
| descripcion | String? | optional |
| ubicacion | String? | optional |
| fecha_inicio | DateTime? | optional |
| fecha_fin | DateTime? | CHECK >= fecha_inicio |
| estado | Enum | PENDIENTE / EN_PROCESO / COMPLETADA / CANCELADA |
| activo | Boolean | soft delete |
| encargado_id | BigInt | FK -> usuarios |
| created_at, updated_at | DateTime | |

### actividad_trabajador
Many-to-many: activities <-> workers.
| Column | Type | Constraints |
|--------|------|-------------|
| actividad_id | BigInt | FK -> actividades |
| trabajador_id | BigInt | FK -> trabajadores |
| asignado_por | BigInt | FK -> usuarios |
| fecha_asignacion | DateTime | |
| UNIQUE(actividad_id, trabajador_id) | | |

### resultados
Activity results/notes.
| Column | Type | Constraints |
|--------|------|-------------|
| id | BigInt | PK |
| actividad_id | BigInt | FK -> actividades |
| resultado | Text | required |
| observacion | String? | optional |
| registrado_por | BigInt | FK -> usuarios |
| fecha_resultado | DateTime | |

### imagenes
Photo evidence attached to activities.
| Column | Type | Constraints |
|--------|------|-------------|
| id | BigInt | PK |
| actividad_id | BigInt | FK -> actividades |
| nombre_archivo | String | |
| ruta | String | file path on disk |
| descripcion | String? | |
| subido_por | BigInt | FK -> usuarios |

### historial_actividad
Audit log for state changes.
| Column | Type | Constraints |
|--------|------|-------------|
| id | BigInt | PK |
| actividad_id | BigInt | FK -> actividades |
| usuario_id | BigInt | FK -> usuarios |
| estado_anterior | String | |
| estado_nuevo | String | |
| motivo | String? | |

---

## 5. API ENDPOINTS (25 total)

### Auth
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | /auth/login | No | Login. Returns { access_token, user } |

### Usuarios (Users)
| Method | Route | Auth | Roles | Description |
|--------|-------|------|-------|-------------|
| GET | /usuarios | JWT | ADMIN, ENCARGADO | List users (paginated, filterable) |
| GET | /usuarios/:id | JWT | ADMIN | Get user by ID |
| POST | /usuarios | JWT | ADMIN | Create user |
| PATCH | /usuarios/:id | JWT | ADMIN | Update user |
| DELETE | /usuarios/:id | JWT | ADMIN | Soft-delete user |

### Actividades (Activities)
| Method | Route | Auth | Roles | Description |
|--------|-------|------|-------|-------------|
| GET | /actividades | JWT | All | List activities (role-filtered) |
| GET | /actividades/estadisticas | JWT | All | Count by state |
| GET | /actividades/:id | JWT | All | Detail with workers, results, images |
| POST | /actividades | JWT | ADMIN, ENCARGADO | Create activity |
| PATCH | /actividades/:id | JWT | ADMIN, ENCARGADO | Update activity |
| PATCH | /actividades/:id/estado | JWT | All | Change state (validates transitions) |
| DELETE | /actividades/:id | JWT | ADMIN, ENCARGADO | Soft-delete activity |

### Asignaciones (Worker Assignments)
| Method | Route | Auth | Roles | Description |
|--------|-------|------|-------|-------------|
| POST | /actividades/:id/trabajadores | JWT | ADMIN, ENCARGADO | Assign worker(s) - single or bulk |
| DELETE | /actividades/:id/trabajadores/:trabajadorId | JWT | ADMIN, ENCARGADO | Unassign worker |

### Resultados (Results)
| Method | Route | Auth | Roles | Description |
|--------|-------|------|-------|-------------|
| GET | /actividades/:id/resultados | JWT | All | List results |
| GET | /actividades/:id/resultados/:resultadoId | JWT | All | Get result |
| POST | /actividades/:id/resultados | JWT | All | Create result |
| PATCH | /actividades/:id/resultados/:resultadoId | JWT | All | Update (author or admin only) |
| DELETE | /actividades/:id/resultados/:resultadoId | JWT | All | Delete (author or admin only) |

### Imagenes (Images)
| Method | Route | Auth | Roles | Description |
|--------|-------|------|-------|-------------|
| GET | /actividades/:id/imagenes | JWT | All | List images |
| POST | /actividades/:id/imagenes | JWT | All | Upload image (multipart, max 10MB) |
| PATCH | /imagenes/:id | JWT | All | Update description (author or admin) |
| DELETE | /imagenes/:id | JWT | All | Delete image + file from disk |

### Historial (History)
| Method | Route | Auth | Roles | Description |
|--------|-------|------|-------|-------------|
| GET | /actividades/:id/historial | JWT | All | State change history |

### Other
| Route | Description |
|-------|-------------|
| /api | Swagger/OpenAPI docs |
| /uploads/* | Static file serving for images |

---

## 6. WEBSOCKET EVENTS

| Event | When | Payload |
|-------|------|---------|
| activity:created | New activity | Full activity object |
| activity:updated | Activity updated | Full activity object |
| activity:stateChanged | State changed | { activity, estadoAnterior, estadoNuevo } |
| activity:deleted | Activity deleted | { id } |
| result:changed | Result CRUD | { actividadId } |
| worker:changed | Worker assign/remove | { actividadId } |
| image:changed | Image upload/delete | { actividadId } |

---

## 7. STATE MACHINE (Activity States)

```
PENDIENTE  ──>  EN_PROCESO  ──>  COMPLETADA
    │                │
    └────────────────┴────────>  CANCELADA
```

**Rules:**
- PENDIENTE -> EN_PROCESO: Any authenticated user
- EN_PROCESO -> COMPLETADA: Any authenticated user
- PENDIENTE -> CANCELADA: Any authenticated user
- EN_PROCESO -> CANCELADA: Any authenticated user
- No reverse transitions allowed
- All transitions logged to historial_actividad

---

## 8. AUTHENTICATION & AUTHORIZATION

- **Strategy:** JWT with Passport.js
- **Token payload:** { sub: userId, rol: userRole }
- **Expiration:** 24h
- **Password hashing:** bcrypt (10 rounds)
- **Rate limiting:** 10 login attempts per 15 minutes
- **RBAC:** Custom RolesGuard checks `@Roles()` decorator on controllers

---

## 9. ENVIRONMENT VARIABLES

```
# backend/.env
DATABASE_URL="postgresql://postgres:123456@localhost:5432/gestion_actividades"
JWT_SECRET="k7$xLm9!pQ2rT5vW8yB3nF6jH0sD4gK1mAeUiOcXfZhRpCvNbQwYt"
JWT_EXPIRATION="24h"
PORT=3000
CORS_ORIGINS="http://localhost:3000,http://localhost:5173,http://localhost:8081"
```

---

## 10. DEPLOYMENT

- **OS:** Debian 12
- **Process Manager:** PM2 (fork mode, 1 instance, 500MB max memory)
- **Reverse Proxy:** Nginx with SSL (Let's Encrypt)
- **Firewall:** UFW (ports 80, 443, 22 only)
- **Deploy script:** `deploy/deploy.sh` (automated setup)

---

## 11. KNOWN ISSUES AND FAILURES

### CRITICAL

1. **Secrets committed to git.** The `backend/.env` file contains database password and JWT secret in plain text and is tracked by git. This is a security vulnerability. The `.gitignore` lists `.env` but the file already exists in the repo.

2. **Zero unit tests.** Despite Vitest being configured for `**/*.spec.ts`, there are no unit test files anywhere in `backend/src/`. The only test is a scaffolded E2E test that tests a non-existent route (`GET /` returning "Hello World!").

3. **Orphan `comentarios` table.** The initial Prisma migration creates a `comentarios` table that does NOT exist in the current `schema.prisma`. It exists in the database but has no Prisma model and is unused.

4. **PM2 `cwd` path bug in deploy script.** The `ecosystem.config.js` sets `cwd: './backend'`, but `deploy.sh` runs PM2 from inside the `backend/` directory, making the path resolve to `backend/backend/` which does not exist. This would cause PM2 to fail to start the application.

### MODERATE

5. **`trabajadores` data duplication.** The `trabajadores` table duplicates `nombre`, `apellido`, and `email` from `usuarios`. If the usuarios update succeeds but the trabajadores update fails (race condition), data becomes inconsistent.

6. **No HTTPS in mobile dev.** The mobile app uses `http://localhost:3000`. In production, the API URL must be reconfigured for HTTPS.

7. **`@dnd-kit` in devDependencies.** Used at runtime for web Kanban board but listed in `devDependencies` in `mobile/package.json`. Should be in `dependencies`.

8. **No health check endpoint.** No `/health` or `/ping` endpoint for monitoring or load balancer checks.

9. **Uploads not persistent.** The deploy script does not configure persistent storage for `uploads/`. Server restarts or rebuilds lose all uploaded images.

10. **Single PM2 instance.** Uses `fork` mode with 1 instance. No failover or load distribution.

### MINOR

11. **`noFallthroughCasesInSwitch: false`** in backend tsconfig disables a useful safety check.

12. **No `.env.example`** file to guide new developers.

13. **WebSocket uses `process.env` directly** instead of `ConfigService`, inconsistent with the rest of the app.

14. **Weak dev database password** (`postgres:123456`). Should be stronger even in development.

---

## 12. ENTRY POINTS

| What | File | Description |
|------|------|-------------|
| Backend start | `backend/src/main.ts` | NestJS bootstrap |
| Mobile/Web start | `mobile/index.ts` -> `mobile/App.tsx` | Expo root |
| Database seed | `backend/prisma/seed.ts` | Creates 3 test users |
| Production deploy | `deploy/deploy.sh` | Full Debian 12 setup |

---

## 13. SEED DATA

The seed script creates 3 users:

| Name | Email | Password | Role |
|------|-------|----------|------|
| Admin User | admin@test.com | admin123 | ADMINISTRADOR |
| Encargado User | encargado@test.com | encargado123 | ENCARGADO |
| Trabajador User | trabajador@test.com | trabajador123 | TRABAJADOR |

---

## 14. KEY CONVENTIONS FOR AI ASSISTANTS

- **Backend pattern:** Each module follows Controller -> Service -> Prisma pattern with DTOs for validation
- **Frontend pattern:** Platform-specific files use `.web.tsx` suffix for web variants
- **API calls:** All go through `mobile/src/api/client.ts` (Axios instance with auth interceptor)
- **State management:** React Query with optimistic updates for mutations
- **Styling:** Centralized design tokens in `mobile/src/lib/constants.ts` and `mobile/src/lib/webStyles.ts`
- **Error handling:** Backend uses `AllExceptionsFilter`, frontend uses `errorHandler.ts` + Toast notifications
- **Auth flow:** Login -> JWT stored in SecureStore (native) or localStorage (web) -> Axios interceptor adds Bearer token
