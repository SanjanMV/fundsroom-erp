# Fundsroom Mini ERP + CRM

Production-style mini ERP + CRM operations portal built for the Fundsroom Full-Stack Developer case study.

## Stack
- Frontend: React + TypeScript + Vite + Tailwind CSS
- Backend: Node.js + TypeScript + Express
- Database: PostgreSQL + Prisma
- Auth: JWT + bcryptjs

## Core workflows
- Role-based login: Admin, Sales, Warehouse, Accounts
- Public signup collects a requested role (Admin, Sales, Warehouse, or Accounts) and creates a pending account
- Admin approval is required before a newly registered user can log in or use the portal
- Customer CRM and follow-up history
- Product master and stock ledger
- Sales challan draft/confirm/cancel workflow
- Draft challans never reduce stock
- Confirmed challans reduce stock inside a Prisma transaction
- Negative stock is rejected
- Challan items preserve product name/SKU/price snapshots
- Dashboard statistics
- Search and pagination APIs
- Responsive admin UI with customer/product editing and follow-up creation

## Local setup

### 1. Database
Create a PostgreSQL database named `fundsroom_erp`.

### 2. Backend
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```
Backend runs on `http://localhost:4000`.

### 3. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev:chrome
```
`npm run dev:chrome` starts Vite and opens `http://localhost:5173` in the external Google Chrome browser. Use `npm run dev` when you want to start Vite without opening a browser.

On Windows PowerShell, run the complete stack in two terminals from the repository root:
```powershell
# Terminal 1
Set-Location backend
npm install
npx prisma generate
npm run dev

# Terminal 2
Set-Location frontend
npm install
npm run dev:chrome
```

If Docker reports that port `5432` is already allocated, PostgreSQL is already running. Do not run `docker compose up -d` again; continue with the backend commands. If `npx prisma generate` reports a Windows `EPERM` rename error, stop the backend with `Ctrl+C`, run `npx prisma generate` once, and then start `npm run dev` again. If port `5173` is already occupied, `npm run dev:chrome` now starts Vite on the next available port and opens that exact URL in Chrome.

## Demo credentials
All seeded users use password `Password@123`.
- admin@fundsroom.local
- sales@fundsroom.local
- warehouse@fundsroom.local
- accounts@fundsroom.local

## API
Base URL: `/api/v1`
- POST `/auth/login`
- POST `/auth/register` (validates name, email, password, and requested role; creates `PENDING` account)
- GET `/users/pending` (Admin only)
- POST `/users/:id/approve` (Admin only; activates the requested role)
- POST `/users/:id/reject` (Admin only)
- GET/POST/PATCH `/customers`
- GET `/customers/:id`
- POST `/customers/:id/followups`
- GET/POST/PATCH `/products`
- GET `/products/:id`
- POST `/products/:id/stock-movements`
- GET/POST `/challans`
- GET `/challans/:id`
- POST `/challans/:id/confirm`
- POST `/challans/:id/cancel`
- GET `/dashboard/stats`

## Security
Never commit `.env`. Use `.env.example` for documentation only.

New accounts cannot authenticate until an Admin approves them. The Admin approval screen shows the requested role and allows approval or rejection. Approval activates the requested role; rejection keeps the account unable to access the portal.

## Important business rule
A draft challan does not change inventory. Confirmation validates stock, decrements products, creates OUT movements and changes the challan status in one database transaction. If any step fails, the transaction rolls back.

## Deployment
The application can be deployed on free tiers using Vercel (frontend), Render or Railway (backend), and Neon or Supabase (PostgreSQL).

1. Create a hosted PostgreSQL database and copy its connection string into the backend `DATABASE_URL`.
2. Deploy `backend` as a Node service with build command `npm install && npx prisma generate && npm run build` and start command `npm start`.
3. Run `npx prisma migrate deploy` and `npm run prisma:seed` once against the hosted database.
4. Set backend `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`, and `FRONTEND_URL` to the deployed frontend origin.
5. Deploy `frontend` as a Vite site with root directory `frontend`, build command `npm install && npm run build`, and output directory `dist`.
6. Set frontend `VITE_API_URL` to the deployed backend URL followed by `/api/v1`.

The backend exposes `GET /health` for service health checks. Configure the hosting provider to use it for readiness checks, and ensure the frontend origin exactly matches `FRONTEND_URL` so CORS permits browser requests.
