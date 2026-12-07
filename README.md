# SmartOrder OMS

Order Management System for PT QA'OS Kreasi Indonesia. The repository contains a React + Vite frontend in `frontend/` and a Node.js + Express API in `backend/`, backed by PostgreSQL.

## Current features

- Login, logout, forgot-password, and password-reset pages.
- Order list, order detail, manual order entry, order updates, and status updates.
- WhatsApp order-text extraction through the QA'OS AI engine. Extraction fills the form for review; it does not save the order.
- Order documents and PDF downloads.
- Tracked PostgreSQL schema and catalog migrations.

Production duration prediction is not connected to the application yet.

## Requirements

- Node.js **20.19+** or **22.12+** and npm.
- PostgreSQL.
- Git.

## Local setup

### 1. Install dependencies

Run in separate terminals or return to the repository root between folders:

```powershell
cd backend
npm ci
cd ..\frontend
npm ci
```

### 2. Configure the backend

Copy the example file and edit `backend/.env`:

```powershell
cd backend
Copy-Item .env.example .env
```

Set at least:

- `DATABASE_URL` for the application database connection.
- `DB_SSL=false` for a local PostgreSQL server. Set it according to your database provider for hosted PostgreSQL.
- `DB_NAME` and `MAINTENANCE_DATABASE_URL` for `npm run db:create`.
- A strong `JWT_SECRET` and the frontend origin in `CORS_ORIGIN`.

`AI_ENGINE_BASE_URL` defaults to `https://qaos-oms-ai-engine.onrender.com`; `AI_ENGINE_TIMEOUT_MS` defaults to `90000`. You can override both in `backend/.env`.

Password-reset email uses SMTP. For local development, set `SMTP_MODE=ethereal` to use a preview inbox, or configure Mailpit/MailHog/Gmail as shown in `backend/.env.example`.

### 3. Create and migrate the database

From `backend/`:

```powershell
npm run db:create
npm run migrate:up
npm run seed:up
```

The migration chain creates the schema on a new database and upgrades an existing database using `node-pg-migrate`. Keep migration history intact: apply changes with `npm run migrate:up`; do not execute `context/*.sql` directly or reset an existing database to install updates.

The seeder creates or updates users and catalog/pricing reference data. It **does not insert Pesanan workbook records or sample orders**. The Jersey wholesale prices are provisional defaults based on historical selling prices and should be reviewed before production use. Orders below the wholesale minimum may need a manual selling price.

### 4. Configure the frontend

Copy `frontend/.env.example` to `frontend/.env` and set the API URL if needed:

```powershell
cd ..\frontend
Copy-Item .env.example .env
```

```env
VITE_API_URL=http://localhost:5000/api
```

### 5. Run the applications

In one terminal, from `backend/`:

```powershell
npm run dev
```

In another terminal, from `frontend/`:

```powershell
npm run dev
```

The API runs at `http://localhost:5000` and its database health check is `GET /health`. Vite runs at `http://localhost:5173`; sign in at `/login`.

## AI order extraction

The **Ekstrak & Isi Form** action sends pasted chat text to `POST /api/ai/extract-orders`. The backend forwards it to the AI engine's `POST /api/v1/extract-orders` endpoint. The frontend maps returned names and sizes to the active catalog and flags values that need manual review. Review the filled form before saving.

The pasted chat is sent to the external AI engine only when extraction is requested. Do not put credentials or API keys in the frontend environment.

## Seeding and rollback

- `npm run seed:up` (alias: `npm run db:seed`) seeds users and catalog/pricing reference data. It records newly created rows in the gitignored `backend/.seed-state.json` file.
- `npm run seed:down` removes only tracked seed records that are not referenced by orders or other data. It does nothing if no seed-state file exists.
- `npm run migrate:down` rolls back the latest migration. Use it only when intentionally reverting a schema change.

### Development accounts

The default seeded accounts are for local development. Override them with `SEED_ADMIN_*` and `SEED_OWNER_*` in `backend/.env` before seeding, and change any default credentials before using a shared or deployed environment.

| Role | Email | Default password |
| :--- | :--- | :--- |
| `ADMIN` | `admin@qaoskreasi.id` | `QaosAdmin#2026` |
| `OWNER` | `owner@qaoskreasi.id` | `QaosOwner#2026` |

## Useful commands

Frontend commands, from `frontend/`:

```powershell
npm run lint
npm run build
```

Backend commands, from `backend/`:

```powershell
npm run start
npm run migrate:up
npm run migrate:down
npm run seed:up
npm run seed:down
```
