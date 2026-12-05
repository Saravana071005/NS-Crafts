# NS Craft Blooms — With Love 🐰

A full-stack MERN e-commerce platform for handmade crochet blooms, keychains, plushies, and customized gifts, featuring two independently deployable React + Vite applications (`customer-frontend` and `admin-dashboard`) backed by a secure Express + MongoDB Atlas + Cloudinary API (`backend-api`).

---

## Project Architecture

```text
NS-CRAFT-BLOOMS/
├── customer-frontend/   # Customer Storefront (React + Vite + Tailwind + Framer Motion)
├── admin-dashboard/     # Separate Admin Portal (React + Vite + Tailwind + Framer Motion)
└── backend-api/         # Express REST API, MongoDB Atlas Models, Cloudinary, Auth & UPI
```

---

## Quick Start (Local Development)

### 1. Configure `backend-api/.env`

Edit `backend-api/.env` (created from `backend-api/.env.example`) and add your credentials:

- **MongoDB Atlas**: Set `MONGODB_URI` to your Atlas SRV connection string.
- **JWT Secrets**: Rotate `CUSTOMER_JWT_SECRET` and `ADMIN_JWT_SECRET` to strong random secrets in production.
- **Cloudinary** (for product image storage & cleanup):
  - `CLOUDINARY_CLOUD_NAME`
  - `CLOUDINARY_API_KEY`
  - `CLOUDINARY_API_SECRET`
- **Google OAuth** (for Google Sign-In):
  - `GOOGLE_CLIENT_ID` (Web OAuth 2.0 Client ID from Google Cloud Console; add `http://localhost:5173` to Authorized JavaScript Origins).
- **Mobile OTP Provider** (supports `twilio`, `msg91`, or `fast2sms`):
  - Set `OTP_PROVIDER=twilio` (or `msg91` / `fast2sms`) and supply the matching provider credentials (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID`, etc.).
  - *Local development testing without SMS keys*: Set `ALLOW_DEV_OTP_LOG=true` in `backend-api/.env` (never enable in production) so generated codes print to the backend terminal only.
- **Manual UPI Payment Settings**:
  - `PAYMENT_PAYEE_NAME` and `PAYMENT_UPI_ID` are pre-populated from your provided QR details (`saravanakumar0701h-3@okhdfcbank`) and can also be edited live from **Admin Dashboard → UPI & Store Settings**.
  - Your QR image is staged exclusively at `backend-api/assets/payment/upi-qr.jpg` and served only for the customer Payment Screen (`/api/payments/qr-image`).

### 2. Seed Initial Admin Account & Starter Categories

```bash
cd backend-api
npm install
npm run seed:admin
```

*(Uses `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` from `backend-api/.env`.)*

### 3. Configure Frontend Environments

- `customer-frontend/.env`:
  - `VITE_API_BASE_URL=http://localhost:5000/api`
  - `VITE_GOOGLE_CLIENT_ID=<your-google-client-id>`
- `admin-dashboard/.env`:
  - `VITE_API_BASE_URL=http://localhost:5000/api`

### 4. Run All Three Apps

Open three terminals:

```bash
# Terminal 1 — Backend API (port 5000)
cd backend-api && npm run dev

# Terminal 2 — Customer Frontend (port 5173)
cd customer-frontend && npm run dev

# Terminal 3 — Admin Dashboard (port 5174)
cd admin-dashboard && npm run dev
```

---

## Automated Tests

`backend-api` includes an end-to-end integration test suite (covering Admin Login → Product Upload + Cloudinary lifecycle → Dynamic Storefront API → Mobile OTP & Google Linking → Cart Stock Limits → Order Checkout → Manual UPI Submission → Admin Payment Verification & Order Status → Product Deletion Cleanup) backed by `mongodb-memory-server`:

```bash
cd backend-api
npm test
```

---

## Independent Vercel Deployment Guide

Deploy the repository as **three separate Vercel projects** pointing to `Saravana071005/NS-Crafts`:

1. **Backend API (`Root Directory: backend-api`)**:
   - Framework Preset: Express (default-exported Express app in `backend-api/app.js` and `backend-api/server.js`)
   - Required Vercel Environment Variables:
     - `NODE_ENV=production`
     - `MONGODB_URI`
     - `CUSTOMER_JWT_SECRET`, `ADMIN_JWT_SECRET`
     - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
     - `GOOGLE_CLIENT_ID`
     - `ADMIN_EMAIL`, `ADMIN_PASSWORD` (used to securely bootstrap the initial `super_admin` in MongoDB with bcrypt hashing if none exists yet)
     - `CUSTOMER_FRONTEND_URL` (your deployed Customer Storefront URL)
     - `ADMIN_DASHBOARD_URL` (your deployed Admin Dashboard URL)
     - `PAYMENT_PAYEE_NAME`, `PAYMENT_UPI_ID`
     - `OTP_PROVIDER` + corresponding SMS provider credentials (`TWILIO_*`, `MSG91_*`, or `FAST2SMS_API_KEY`)
2. **Customer Storefront (`Root Directory: customer-frontend`)**:
   - Framework Preset: Vite (`npm run build`, output `dist/`, `vercel.json` included)
   - Required Vercel Environment Variables:
     - `VITE_API_URL=https://<your-backend-vercel-domain>` (or `VITE_API_BASE_URL=https://<your-backend-vercel-domain>/api`)
     - `VITE_GOOGLE_CLIENT_ID=<your-google-oauth-web-client-id>`
3. **Admin Dashboard (`Root Directory: admin-dashboard`)**:
   - Framework Preset: Vite (`npm run build`, output `dist/`, `vercel.json` included)
   - Required Vercel Environment Variables:
     - `VITE_API_URL=https://<your-backend-vercel-domain>` (or `VITE_API_BASE_URL=https://<your-backend-vercel-domain>/api`)
