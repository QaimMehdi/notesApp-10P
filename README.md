# Notes Platform (10Pearls)

A full-stack notes platform built as a production-minded reference implementation.

- **Frontend**: React + Vite single-page app (SPA) using **Supabase Auth**
- **Backend**: Node.js + Express API that validates **Supabase access tokens** and accesses Postgres through **Row Level Security (RLS)**
- **Database**: Supabase Postgres (schema + policies included)

## Contents

- [Key capabilities](#key-capabilities)
- [Architecture](#architecture)
- [Repository layout](#repository-layout)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [API reference](#api-reference)
- [Database & RLS](#database--rls)
- [Observability](#observability)
- [Security & production hardening](#security--production-hardening)
- [Quality (tests, coverage, SonarQube)](#quality-tests-coverage-sonarqube)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License & support](#license--support)

## Key capabilities

- **Authentication**: Email/password via Supabase Auth (email confirmation supported by Supabase)
- **Notes CRUD**: Create, list, read, update, delete notes scoped to the authenticated user
- **Rich text content**: Notes store HTML content authored via an in-app editor
- **Pin + archive workflows**: Notes support `pinned` and `archived` flags
- **Search**: Client-side search over title and content
- **Pagination + sorting** (API): `limit`, `offset`, `sortBy`, `sortOrder` query parameters
- **Operational hygiene**: Structured request logs (Pino) + centralized error handling
- **Quality tooling**: Unit tests, coverage output, and SonarQube project configuration

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React + Vite SPA]
    SJ[@supabase/supabase-js]
  end

  subgraph Backend
    API[Express API]
  end

  subgraph Supabase
    AUTH[Supabase Auth]
    DB[(Postgres + RLS)]
  end

  UI -->|sign up / sign in| SJ --> AUTH
  UI -->|Authorization: Bearer <access_token>| API
  API -->|supabase.auth.getUser(token)| AUTH
  API -->|per-user Supabase client + RLS| DB
```

**Auth model (important):** protected backend routes expect a **Supabase session access token** in the `Authorization: Bearer ...` header.

## Repository layout

```
.
├── backend/                 # Express API
│   ├── src/
│   │   ├── config/          # logger + Supabase client
│   │   ├── controllers/     # route handlers
│   │   ├── middleware/      # auth, request logging, error handler
│   │   ├── routes/          # auth + notes routes
│   │   ├── services/        # business logic (Supabase queries)
│   │   └── utils/           # helpers
│   ├── db/schema.sql        # tables, indexes, RLS policies, auth trigger
│   └── test/                # Mocha/Chai tests
│
├── frontend/                # React + Vite app
│   ├── src/
│   │   ├── services/        # auth + notes services
│   │   ├── utils/           # api + Supabase client
│   │   ├── data/            # app data
│   │   └── tests/           # Jest tests
│   └── vite.config.js
│
├── sonar-project.properties # SonarQube configuration (sources + coverage paths)
└── package.json             # root scripts (Sonar)
```

## Getting started

### Prerequisites

- Node.js **18+**
- A Supabase project (free tier is fine)

### 1) Create a Supabase project

1. Create a project in the Supabase dashboard.
2. Get the project **URL** and **anon/public key** from **Project Settings → API**.

### 2) Initialize the database schema

Run the SQL in `backend/db/schema.sql` using the Supabase **SQL editor**. This sets up:

- `users` and `notes` tables
- indexes for common queries
- RLS policies restricting access to “current user only”
- a trigger that links new Supabase Auth users to rows in `public.users`

### 3) Configure environment variables

Copy examples and fill in values:

```bash
# Backend
cd backend
copy .env.example .env

# Frontend
cd ..\frontend
copy .env.example .env
```

Then update values in `backend/.env` and `frontend/.env` (details below).

### 4) Install dependencies

```bash
# Backend
cd backend
npm ci

# Frontend
cd ..\frontend
npm ci
```

### 5) Run locally

Terminal 1 (backend):

```bash
cd backend
npm run dev
```

Terminal 2 (frontend):

```bash
cd frontend
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001/api/health`

> The backend will automatically retry on the next port in development if `PORT` is already in use.

## Configuration

### Backend environment variables (`backend/.env`)

| Variable | Required | Example | Notes |
|---|---:|---|---|
| `PORT` | No | `3001` | API port. Defaults to `3001`. |
| `NODE_ENV` | No | `development` | Enables dev-friendly logs and stack traces. |
| `SUPABASE_URL` | Yes | `https://xyzcompany.supabase.co` | Supabase project URL. |
| `SUPABASE_ANON_KEY` | Yes | `eyJ...` | Supabase anon/public API key. |
| `LOG_LEVEL` | No | `info` | Pino log level. |

**Present in `.env.example` but not required for the default UI flow:**

- `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_PASSWORD` (not used by the current backend runtime)
- `JWT_SECRET`, `JWT_EXPIRE` (used only by legacy backend auth endpoints; the UI uses Supabase Auth)

### Frontend environment variables (`frontend/.env`)

| Variable | Required | Example | Notes |
|---|---:|---|---|
| `VITE_SUPABASE_URL` | Yes | `https://xyzcompany.supabase.co` | Supabase project URL. |
| `VITE_SUPABASE_KEY` | Yes | `eyJ...` | Use the **anon/public** key only. |
| `VITE_API_BASE_URL` | No | `http://localhost:3001/api` | Defaults to `http://localhost:3001/api`. |

## Scripts

### Backend (`backend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start API with file watching (`node --watch`). |
| `npm start` | Start API without watch. |
| `npm test` | Run Mocha tests. |
| `npm run test:watch` | Run Mocha in watch mode. |
| `npm run coverage` | Generate coverage (`nyc`) + `backend/coverage/lcov.info`. |
| `npm run lint` | Run ESLint over `src`. |

### Frontend (`frontend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server. |
| `npm run build` | Production build into `dist/`. |
| `npm run preview` | Preview the production build. |
| `npm test` | Run Jest tests. |
| `npm run test:watch` | Run Jest in watch mode. |
| `npm run lint` | Run ESLint over `src`. |

### Root (`./`)

| Command | Description |
|---|---|
| `npm run sonar` | Run Sonar scanner (requires SonarQube + env vars). |

## API reference

Base URL (local): `http://localhost:3001/api`

### Health

```http
GET /health
```

Response:

```json
{ "message": "server is running" }
```

### Authentication

#### Get current user

```http
GET /auth/me
Authorization: Bearer <SUPABASE_ACCESS_TOKEN>
```

Response:

```json
{
  "success": true,
  "data": {
    "id": "...",
    "email": "user@example.com",
    "fullName": "Jane Doe"
  }
}
```

> The frontend obtains `<SUPABASE_ACCESS_TOKEN>` from Supabase Auth and stores it in `localStorage` as `authToken`.

### Notes (all require `Authorization: Bearer <SUPABASE_ACCESS_TOKEN>`)

#### List notes

```http
GET /notes?limit=50&offset=0&sortBy=created_at&sortOrder=desc
```

- `limit`: max `100`
- `offset`: `0+`
- `sortBy`: `created_at`, `updated_at`, `title` (or any indexed column supported by the table)
- `sortOrder`: `asc` or `desc`

#### Create note

```http
POST /notes
Content-Type: application/json

{ "title": "My Note", "content": "<p>Hello</p>" }
```

#### Get note

```http
GET /notes/:id
```

#### Update note

```http
PUT /notes/:id
Content-Type: application/json

{
  "title": "Updated title",
  "content": "<p>Updated</p>",
  "pinned": true,
  "archived": false
}
```

#### Delete note

```http
DELETE /notes/:id
```

### Error model

Errors are returned as JSON:

```json
{ "success": false, "message": "..." }
```

In development, stack traces are included.

## Database & RLS

The database is managed by Supabase Postgres.

- Schema + RLS policies live in `backend/db/schema.sql`
- RLS policies enforce “each user can only read/write their own rows”

## Observability

### Request logging

The backend logs structured request/response metadata (method, path, status code, duration) using Pino.

### Error logging

Unhandled errors are captured by a global error handler and logged with stack trace and request context.

## Security & production hardening

This repository is a solid baseline, but a production deployment typically requires additional hardening.

- **Token storage**: the SPA currently stores the Supabase access token in `localStorage`.
  - For higher-security environments, consider HttpOnly cookies, strict CSP, and hardened XSS posture.
- **Rich text HTML**: note content is stored and rendered as HTML.
  - If you ever introduce sharing/collaboration, add HTML sanitization and/or a safer rich text format.
- **CORS**: CORS is permissive in development.
  - In production, restrict allowed origins to your frontend domain(s).
- **Rate limiting**: not implemented by default.
  - Add rate limits for auth-adjacent routes and write-heavy endpoints.
- **Secrets**: never commit `.env` files; use secret managers in CI/CD.

## Quality (tests, coverage, SonarQube)

### Tests

```bash
# Backend
cd backend
npm test

# Frontend
cd ..\frontend
npm test
```

### Coverage

```bash
# Backend
cd backend
npm run coverage

# Frontend (Jest)
cd ..\frontend
npm test -- --coverage
```

Coverage outputs used by SonarQube:

- `backend/coverage/lcov.info`
- `frontend/coverage/lcov.info`

### SonarQube

This repo includes `sonar-project.properties` configured to scan `backend/src` and `frontend/src` and ingest the LCOV reports.

1. Start SonarQube (local, optional):

```bash
docker run -d --name sonarqube -p 9000:9000 sonarqube:latest
```

2. Generate coverage (see above).
3. Run the scanner from the repo root:

```bash
# install root dev deps
npm ci

# set env vars (PowerShell)
$env:SONAR_HOST_URL = "http://localhost:9000"
$env:SONAR_TOKEN = "<your_token>"

npm run sonar
```

## Troubleshooting

### 401 / 403 on API calls

- Ensure you are sending a **Supabase access token** (not a custom JWT).
- Clear browser storage and sign in again.
- Confirm `SUPABASE_URL` and `SUPABASE_ANON_KEY` match the frontend’s Supabase project.

### Notes missing after login

- Confirm you ran `backend/db/schema.sql` and that RLS policies were applied.
- In Supabase logs, look for RLS denials.

### Email confirmation never arrives

- Verify email provider settings in Supabase Auth.
- Check spam/junk folders.

### Port already in use

```bash
npx kill-port 3001
npx kill-port 5173
```

## Contributing

- Keep changes scoped and consistent with the existing style.
- Run `npm run lint` and tests for the package you modified.
- Prefer small PRs and include screenshots for UI-affecting changes.

## License & support

- This repository does not include a `LICENSE` file. If you plan to distribute it, add an explicit license.
- For issues and feature requests, use the project’s issue tracker (or your internal ticketing system if this is a private fork).
