# Task Management System

A full-stack multi-tenant task management application with role-based access control (RBAC), organizational hierarchy scoping, drag-and-drop Kanban board, dark mode, and comprehensive audit logging.

## Tech Stack

| Layer            | Technology                                       |
| ---------------- | ------------------------------------------------ |
| Monorepo         | Nx 22                                            |
| Package Manager  | Bun                                              |
| Backend          | NestJS 11, TypeORM 0.3, SQLite                   |
| Authentication   | Passport JWT, bcrypt                             |
| Validation       | class-validator, class-transformer               |
| Frontend         | Angular 19 (standalone components, signals)      |
| Styling          | Tailwind CSS 3, PostCSS                          |
| Drag & Drop      | Angular CDK                                      |
| Testing          | Jest 30, ts-jest                                 |
| Language         | TypeScript 5.7                                   |

## Project Structure

```
vrushali-secure-tasks/
├── api/                          # NestJS backend
│   └── src/
│       ├── main.ts               # Bootstrap, CORS, validation pipe
│       ├── seed.ts               # Database seeder
│       └── app/
│           ├── app.module.ts     # Root module
│           ├── database.module.ts
│           ├── auth/             # Auth module (login, register, profile)
│           ├── tasks/            # Task CRUD + RBAC scoping
│           └── audit-log/        # Audit log module
├── apps/
│   └── dashboard/                # Angular frontend
│       └── src/
│           ├── main.ts
│           ├── styles.css        # Tailwind entry
│           └── app/
│               ├── core/         # Services, guards, interceptors
│               ├── features/     # Auth & task feature modules
│               └── shared/       # Layout component
├── libs/
│   ├── auth/                     # JWT strategy, guards, decorators
│   │   └── src/
│   └── data/                     # Shared entities & DTOs
│       └── src/
│           ├── entities/         # User, Task, Organization, AuditLog
│           ├── dto/              # CreateTask, UpdateTask, Login, Register
│           └── models/
├── tailwind.config.js
├── postcss.config.js
└── nx.json
```

## Getting Started

### Prerequisites

- **Node.js** >= 20
- **Bun** >= 1.1 (package manager)

### Installation

```bash
# Clone the repository
git clone <repo-url> && cd vrushali-secure-tasks

# Install dependencies
bun install
```

### Environment Variables

Create a `.env` file in the project root (optional — defaults are provided):

```env
DB_DATABASE=db.sqlite
JWT_SECRET=super-secret-change-me
PORT=3000
```

### Seed the Database

Populate the database with sample organizations, users, and tasks:

```bash
bun run seed
```

This creates:

| Role  | Email                  | Organization             | Password    |
| ----- | ---------------------- | ------------------------ | ----------- |
| OWNER | owner@taskms.com              | Headquarters        | password123 |
| ADMIN | admin@taskms.com              | Headquarters        | password123 |
| USER  | user@taskms.com               | Headquarters        | password123 |
| ADMIN | admin@engineering.taskms.com  | Engineering (child)  | password123 |

### Running the Application

```bash
# Start the API server (port 3000)
bun run start:api

# Start the Angular dashboard (port 4200)
bun run start:dashboard
```

Open **http://localhost:4200** and log in with any seed user.

## API Endpoints

Global prefix: `/api`. All endpoints require JWT authentication unless marked **Public**.

### Authentication

| Method | Path                 | Auth   | Description              |
| ------ | -------------------- | ------ | ------------------------ |
| POST   | `/api/auth/register` | Public | Register a new user      |
| POST   | `/api/auth/login`    | Public | Login and receive JWT    |
| GET    | `/api/auth/profile`  | JWT    | Get current user profile |

### Tasks

| Method | Path                       | Auth | Roles        | Description                                |
| ------ | -------------------------- | ---- | ------------ | ------------------------------------------ |
| POST   | `/api/tasks`               | JWT  | Any          | Create a task                              |
| GET    | `/api/tasks`               | JWT  | Any          | List tasks (role-scoped, supports filters) |
| GET    | `/api/tasks/:id`           | JWT  | Any          | Get a single task                          |
| PUT    | `/api/tasks/:id`           | JWT  | Any          | Update a task                              |
| DELETE | `/api/tasks/:id`           | JWT  | Any          | Delete a task                              |
| PUT    | `/api/tasks/reorder/batch` | JWT  | ADMIN, OWNER | Batch reorder tasks (drag-and-drop)        |

**Query Parameters** for `GET /api/tasks`:
- `status` — filter by `TODO`, `IN_PROGRESS`, `DONE`
- `category` — filter by category name
- `sort` — sort field (default: `sortOrder`)
- `order` — `ASC` or `DESC`

### Audit Logs

| Method | Path             | Auth | Roles        | Description            |
| ------ | ---------------- | ---- | ------------ | ---------------------- |
| GET    | `/api/audit-log` | JWT  | ADMIN, OWNER | List audit log entries |

## Role-Based Access Control

### Role Hierarchy

```
OWNER (3) > ADMIN (2) > USER (1)
```

Higher roles inherit all permissions of lower roles.

### Data Scoping

| Role      | Task Visibility                                  | Edit / Delete     | Reorder |
| --------- | ------------------------------------------------ | ----------------- | ------- |
| **OWNER** | All tasks in own org + child orgs                | All visible tasks | Yes     |
| **ADMIN** | All tasks in their org                           | All visible tasks | Yes     |
| **USER**  | Only tasks they created or are assigned to       | Only own-created  | No      |

### Multi-Tenant Organization Hierarchy

Organizations support a parent-child hierarchy:

```
Headquarters (parent)
  └── Engineering (child)
```

- **OWNER** of a parent org can see and manage tasks across all child orgs
- **ADMIN** can only manage tasks within their own org
- **USER** can only see their own tasks

## Data Model

### User

| Field        | Type   | Notes                                  |
| ------------ | ------ | -------------------------------------- |
| id           | UUID   | Auto-generated primary key             |
| email        | string | Unique                                 |
| passwordHash | string | `select: false` — never sent to client |
| role         | enum   | `OWNER` / `ADMIN` / `USER`            |
| org          | FK     | Organization (cascade delete)          |

### Task

| Field       | Type    | Notes                          |
| ----------- | ------- | ------------------------------ |
| id          | UUID    | Auto-generated primary key     |
| title       | string  | Required                       |
| description | string  | Nullable                       |
| status      | enum    | `TODO` / `IN_PROGRESS` / `DONE` |
| category    | string  | Nullable                       |
| sortOrder   | integer | Default: 0 (for drag-and-drop) |
| createdBy   | FK      | User                           |
| assignedTo  | FK      | User (nullable)                |
| org         | FK      | Organization                   |

### Organization

| Field     | Type   | Notes                       |
| --------- | ------ | --------------------------- |
| id        | UUID   | Auto-generated primary key  |
| name      | string |                             |
| parentOrg | FK     | Self-referencing (nullable) |

### AuditLog

| Field     | Type   | Notes                                            |
| --------- | ------ | ------------------------------------------------ |
| id        | UUID   | Auto-generated primary key                       |
| action    | string | `TASK_CREATED`, `TASK_UPDATED`, `TASK_DELETED`   |
| user      | FK     | User who performed the action                    |
| task      | FK     | Task that was affected                           |
| timestamp | Date   | Auto-generated                                   |

## Frontend Features

- **Login / Register** — JWT-based authentication with form validation
- **Kanban Board** — Drag-and-drop task cards between TODO, In Progress, and Done columns
- **List View** — Tabular view with status/category filters and sorting
- **Task CRUD** — Create, edit, and delete tasks with real-time updates
- **Dark Mode** — Toggle between light and dark themes (persisted in localStorage)
- **Responsive Design** — Mobile-friendly layout with Tailwind CSS
- **Role-Aware UI** — Admin/Owner see reorder controls; Users see limited actions

### Frontend Routes

| Path              | Component         | Auth Required |
| ----------------- | ----------------- | ------------- |
| `/login`          | LoginComponent    | No            |
| `/register`       | RegisterComponent | No            |
| `/tasks`          | TaskListComponent | Yes           |
| `/tasks/new`      | TaskFormComponent | Yes           |
| `/tasks/:id/edit` | TaskFormComponent | Yes           |

## Testing

### Run Backend Unit Tests

```bash
bun run test:api
```

**27 tests** across 3 test suites:
- `auth.service.spec.ts` — Registration, login, profile retrieval (8 tests)
- `task.service.spec.ts` — CRUD operations, RBAC scoping, access control (11 tests)
- `roles.guard.spec.ts` — Role hierarchy, edge cases (8 tests)

### Run All Tests

```bash
bunx nx run-many -t test
```

## NPM Scripts

| Script                   | Description                                 |
| ------------------------ | ------------------------------------------- |
| `bun run start:api`       | Start the NestJS API server (port 3000)    |
| `bun run start:dashboard` | Start the Angular dashboard (port 4200)    |
| `bun run test:api`        | Run backend unit tests                     |
| `bun run seed`            | Seed the database with sample data         |

## Security Features

- **Password Hashing** — bcrypt with salt rounds
- **JWT Authentication** — Stateless tokens with 1-hour expiry
- **Password Hash Protection** — `select: false` on entity + `@Exclude()` decorator + `ClassSerializerInterceptor`
- **Input Validation** — `class-validator` with whitelist and `forbidNonWhitelisted`
- **CORS** — Configured for `localhost:4200` in development
- **Org-Scoped Data** — Users can only access data within their organizational boundary
- **Audit Trail** — All task mutations are logged with user, action, and timestamp