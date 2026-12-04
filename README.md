# SmartOrder OMS

Order Management System for **PT QA'OS Kreasi Indonesia**, organized as a monorepo with a Node.js/Express backend (`backend/`) and a React + Vite frontend (`frontend/`).

---

## Prerequisites

Before setting up or running the project locally, ensure you have:

- **Node.js** (v20+ recommended) & **npm**
- **PostgreSQL** installed and running locally
- **Git**

---

## Upgrading from an Older Local Database (For Existing Team Members)

If you already set up the database **before** the ERD/catalog alignment migration and `seed:up` / `seed:down` workflow:

1. Pull the latest changes and install updated dependencies in both apps:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. Update your `backend/.env` with the new auth, CORS, and SMTP variables (see [Backend Environment & Local SMTP](#2-configure-backend-env--local-smtp) below).
3. Run the new migration — **do not** reset or drop your database; `1796350473648_align-catalog-and-erd-schema` upgrades existing tables/constraints and migrates legacy values (`SHORT`/`LONG`/`NA`, `SABLON`/`BORDIR`) safely in place:
   ```bash
   cd backend
   npm run migrate:up
   ```
4. Re-run the seeder to normalize legacy catalog codes (`CUSTOM` → `A.custom`, `1S 10X10` → `1S 10x10`, `Bahan Topi Baseball` → `Baseball`), add `Jersey`, kids sizes (`2`–`13`), `product_allowed_colors`, and seed both `ADMIN` and `OWNER` accounts:
   ```bash
   npm run seed:up
   ```

> **Note for brand-new databases:** [1796024460998_init-schema.js](backend/migrations/1796024460998_init-schema.js) only updates constraints on pre-existing base tables. If your PostgreSQL database is completely empty, load the base schema dump first before running `npm run migrate:up` and `npm run seed:up`.

---

## Full Local Setup

### 1. Clone & Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Backend `.env` & Local SMTP

Copy `backend/.env.example` to `backend/.env`:

```bash
cd backend
cp .env.example .env
```

Update your PostgreSQL credentials (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `MAINTENANCE_DATABASE_URL`, `DATABASE_URL`), `JWT_SECRET`, and frontend URLs:

```env
PORT=5000
JWT_SECRET=change_this_to_a_long_random_jwt_secret
JWT_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=10

FRONTEND_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173
```

#### Local SMTP Options (for Forgot / Reset Password)

- **Zero-config Ethereal dev inbox (recommended for local dev):**
  ```env
  SMTP_MODE=ethereal
  SMTP_HOST=127.0.0.1
  SMTP_PORT=1025
  SMTP_SECURE=false
  SMTP_USER=
  SMTP_PASS=
  MAIL_FROM="SmartOrder OMS <no-reply@qaoskreasi.id>"
  ```
  When you trigger **Lupa Password?**, the backend logs both `[SMTP] Ethereal Preview URL` (to view the rendered email in your browser) and `[SMTP] Reset URL` directly in the backend terminal.

- **Local Mailpit / MailHog (optional):**
  ```env
  SMTP_MODE=smtp
  SMTP_HOST=127.0.0.1
  SMTP_PORT=1025
  SMTP_SECURE=false
  SMTP_USER=
  SMTP_PASS=
  ```

- **Gmail SMTP (optional):**
  ```env
  SMTP_MODE=smtp
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=587
  SMTP_SECURE=false
  SMTP_USER=your_email@gmail.com
  SMTP_PASS=your_16_char_app_password
  ```

### 3. Database Migration & Seeding

From `backend/`:

```bash
npm run db:create     # Ensures the target database exists
npm run migrate:up    # Applies pending node-pg-migrate migrations
npm run seed:up       # Seeds catalog, colors, size surcharges, ADMIN + OWNER users, and sample order
```

#### Seeder Scripts (`seed:up` / `seed:down`)

- `npm run seed:up` (alias: `npm run db:seed`) is idempotent and records newly inserted IDs/keys in gitignored `backend/.seed-state.json`.
- `npm run seed:down` removes **only** the records tracked in `backend/.seed-state.json` in reverse foreign-key order while preserving manually created records (and skipping catalog/user rows referenced by manual orders).
- Set `SEED_SAMPLE_ORDERS=false` when running `npm run seed:up` if you only want master catalog data and users without the sample order.

#### Default Seeded Accounts

`ADMIN` and `OWNER` share equal operational permissions:

| Role | Email | Username | Default Password |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin@qaoskreasi.id` | `Admin QA'OS` | `QaosAdmin#2026` |
| `OWNER` | `owner@qaoskreasi.id` | `Owner QA'OS` | `QaosOwner#2026` |

*(You can override these via `SEED_ADMIN_*` and `SEED_OWNER_*` environment variables in `backend/.env`.)*

### 4. Configure & Run Frontend

```bash
cd frontend
cp .env.example .env
```

Verify `frontend/.env` points to your backend API:

```env
VITE_APP_NAME=SmartOrder OMS
VITE_API_BASE_URL=http://localhost:5000/api
```

### 5. Start Both Dev Servers

In terminal 1 (`backend/`):
```bash
npm run dev
```

In terminal 2 (`frontend/`):
```bash
npm run dev
```

- Backend API runs on `http://localhost:5000` (health check: `GET /health`).
- Frontend runs on `http://localhost:5173` (`/login`, `/forgot-password`, `/reset-password`, and protected `/`).

---

## Useful Checks

- **Frontend lint & build:**
  ```bash
  cd frontend
  npm run lint
  npm run build
  ```
- **Rollback last migration:**
  ```bash
  cd backend
  npm run migrate:down
  ```
