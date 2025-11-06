# Office Ops — Operations Dashboard

A secure web application for monitoring and controlling office operations, including expenses, income, and project tracking.

## Tech Stack
- Backend: Node.js + Express (JWT auth, RBAC), JSON persistence
- Frontend (app): React + Vite + TailwindCSS, React Router, Zustand

## Quick Start

### Backend
1. Open a terminal in `backend` and install deps:
   - `npm install`
2. Start the API (default used in this repo is 3003):
   - PowerShell: `$env:PORT="3003"; cmd /c npm start`
   - or CMD: `cmd /c "set PORT=3003 && npm start"`
3. Health check: http://localhost:3003/api/health

Credentials (dev):
- Owner Admin (full permissions):
  - Email: `sirajaldhab@gmail.com`
  - Password: `siraj123`
- Built-in Admin (fallback):
  - Email: `admin@company.com`
  - Password: `admin123`

### Frontend (React)
1. Open a terminal in `frontend-react` and install deps:
   - `npm install`
2. Start the dev server:
   - `npm run dev`
3. App URL: http://localhost:5173

Auth flow: sign in with the credentials above (no auto-login). If you create a new account via Signup, it must be approved by an Admin before first login.

### Environment Variables

Backend (`backend/.env` — create from `.env.example`):

- `PORT=3003`
- `FRONTEND_ORIGIN=http://localhost:5173`
- `JWT_SECRET=change_me`
- `TOKEN_EXPIRES_IN=1d`
- `COOKIE_SECURE=false` (set `true` behind HTTPS)
- SMTP (optional for real emails; dev falls back to JSON log):
  - `SMTP_HOST=`
  - `SMTP_PORT=587`
  - `SMTP_SECURE=false`
  - `SMTP_USER=`
  - `SMTP_PASS=`
  - `SMTP_FROM=no-reply@example.com`

Frontend (`frontend-react/.env` — optional):

- `VITE_DEV_SA_EMAILS=` (comma separated, dev-only login bypass list)

### Data & Portability

- Persistent data file: `backend/src/data/db.json` (auto-created on first run).
- Backups: `backend/src/data/backups/YYYY-MM-DD/`
  - Daily workbook: `DailyBackup-YYYY-MM-DD.xls`
  - Redundant CSVs: `projects.csv`, `expenses.csv`, `incomes.csv`, `materials.csv`, etc.
- Move the entire `Office Dashboard` folder to another machine, run `npm install` in both `backend` and `frontend-react`, set `.env`s, then start as above.
- API base for frontend is configured in `frontend-react/index.html` via `window.API_BASE` and defaults to `http://localhost:3003/api` in this repo.

### Features preserved for portability

- Roles: Employee, Manager, Accountant, Admin, GM, Super Admin (RBAC enforced server-side).
- Pages: Projects, Expenses (incl. General Expense), Income, Materials Delivery, Documents, Super Admin controls.
- PWA: manifest + service worker registered.
- Activity audit log for all CRUD.
- Daily backup scheduler with email attachments (single Excel with multiple sheets).
- Super Admin App Control: role toggles, support contacts, server status, reset demo data, backup settings, manual backup.

### Backup & Reset

- Backup config endpoints (Super Admin only):
  - `GET /api/app-control/backup-config`
  - `POST /api/app-control/backup-config` `{ enabled, time:"HH:MM", emails:[] }`
  - `POST /api/app-control/backup-run` (manual)
- Reset demo data (Super Admin only):
  - `POST /api/app-control/reset-demo` — clears user-entered data, preserves users/config.

### General Expense Upload (Excel)

- Admin/Accountant can upload `.xlsx/.xls` with columns: Expense Date, Amount, Description.
- Preview and validation occur before insert; server validates again.
- Inserted with `projectId: 'GENERAL'` via `POST /api/expenses/bulk-general`.

## Scripts (frontend-react)
- `npm run dev` — Start Vite dev server
- `npm run build` — Production build
- `npm run preview` — Preview build locally
- `npm run lint` — Run ESLint
- `npm run format` — Run Prettier (write)

## Structure
- `backend/` — Express API, routes, middleware, data persistence (`src/data/db.json`)
- `frontend-react/` — React app with pages:
  - Dashboard (4+1 cards including Documents)
  - Income (filters, CRUD)
  - Expenses (filters, CRUD)
  - Projects (tabs, CRUD)
  - Documents (Company Profile, Trade License, VAT Certificate; role-based upload/download)

## RBAC overview
- Admin: Approve/remove users, assign roles, view all activity logs, and add/edit/delete all data. Can log in always; others require approval.
- GM: View all data and activity logs; can add and edit any data; can delete only own entries.
- Manager & Accountant: View all data; can edit/delete only their own entries within 24 hours of creation.
- Employee: Can add expenses; can see and edit only their own expenses; edit allowed within 1 hour; no access to Documents.

Time windows are enforced server-side and reflected in the UI. Activity is logged for every create/update/delete.

## Notes
- Tailwind classes compile at runtime (IDE may show @tailwind/@apply warnings).
- For production: replace JSON persistence with a real database (e.g., PostgreSQL/MongoDB).
 - Ensure `COOKIE_SECURE=true` and proper `FRONTEND_ORIGIN` under HTTPS.
 - Configure SMTP to send real OTP and backup emails.
