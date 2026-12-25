# RK MART — Production Deployment & MongoDB Atlas Guide

This guide covers configuring MongoDB Atlas, securing production environment variables, building the React frontend, and deploying RK MART using either **Split Hosting** (recommended) or **Unified Single-Server Hosting**.

---

## 1. MongoDB Atlas Setup (Recommended for Production)

MongoDB Atlas runs as a managed **replica set**, which automatically activates RK MART's multi-document ACID transactions in `server/utils/transactions.js` for checkout, POS sales, refunds, and stock receiving.

1. **Create a Cluster:**
   - Sign in at [cloud.mongodb.com](https://cloud.mongodb.com) and create an M0 (Free) or M10+ cluster in a nearby region (e.g. `ap-south-1` Mumbai / `me-south-1` Bahrain for low latency in Pakistan).
2. **Create a Database User:**
   - Go to **Database Access** → **Add New Database User**.
   - Use **Password** authentication, choose a strong random password (avoid unescaped special characters like `@` or `:` or URL-encode them), and grant **Read and write to any database** (or scoped to `rkmart`).
3. **Configure Network Access:**
   - Go to **Network Access** → **Add IP Address**.
   - Add your backend host's static outbound IP(s) (or `0.0.0.0/0` only if your PaaS uses dynamic IPs, combined with strong database credentials and TLS).
4. **Copy the Connection String:**
   - Click **Connect** → **Drivers** (Node.js) and copy the `mongodb+srv://...` URI:
     ```text
     mongodb+srv://<username>:<password>@<cluster-host>/rkmart?retryWrites=true&w=majority&appName=RKMART
     ```

---

## 2. Production Environment Variables

### Backend (`server/.env`)
Start from `server/.env.production.example`. Key variables:
- `NODE_ENV=production`
- `MONGODB_URI` — Your MongoDB Atlas connection string.
- `JWT_SECRET` — Generate a cryptographically random secret (the server refuses to start in production if weak or left as placeholder):
  ```powershell
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `CLIENT_URL` — Exact comma-separated frontend origins allowed by CORS (e.g. `https://rkmart.vercel.app,https://rkmart.pk`).
- `SERVE_CLIENT` — `false` for split hosting, or `true` if Express serves `client/dist`.
- `DEFAULT_CURRENCY=PKR`, `DEFAULT_DELIVERY_CHARGE=150`, `FREE_DELIVERY_THRESHOLD=3000`, `DEFAULT_TAX_RATE=0`, `POS_CASHIER_MAX_DISCOUNT_PERCENT=10`.

### Frontend (`client/.env.production`)
Start from `client/.env.production.example`:
- **Split hosting:** `VITE_API_BASE_URL=https://your-api-domain.com/api`
- **Unified single-server hosting:** `VITE_API_BASE_URL=/api`

---

## 3. Option A — Deploy on Vercel (Frontend + Backend)

RK MART includes `server/api/index.js` + `server/vercel.json` (serverless Express adapter) and `client/vercel.json` (SPA routing rewrite), so you can deploy both projects on Vercel from the same GitHub repository:

### Step 1: Deploy Backend Project (`server`)
1. On [vercel.com/new](https://vercel.com/new), import your GitHub repo (`R_K_kriyana-store`).
2. Set **Root Directory** to `server` (Framework Preset: **Other**).
3. Add **Environment Variables**:
   - `NODE_ENV` = `production`
   - `SERVE_CLIENT` = `false`
   - `MONGODB_URI` = your MongoDB Atlas `mongodb+srv://...` connection string *(ensure `0.0.0.0/0` is allowed in Atlas Network Access for Vercel)*
   - `JWT_SECRET` = strong random 64-char secret
   - `CLIENT_URL` = `https://your-frontend.vercel.app` *(update this after Step 2)*
   - `DEFAULT_CURRENCY` = `PKR`, `DEFAULT_DELIVERY_CHARGE` = `150`, `FREE_DELIVERY_THRESHOLD` = `3000`, `DEFAULT_TAX_RATE` = `0`, `POS_CASHIER_MAX_DISCOUNT_PERCENT` = `10`
4. Deploy and verify `https://your-backend.vercel.app/api/health` returns `status: "ok"`.

### Step 2: Deploy Frontend Project (`client`)
1. Click **Add New → Project** in Vercel and import the same repo again.
2. Set **Root Directory** to `client` (Framework Preset: **Vite**).
3. Add **Environment Variables**:
   - `VITE_API_BASE_URL` = `https://your-backend.vercel.app/api`
   - `VITE_STORE_NAME` = `RK MART`
   - `VITE_STORE_CURRENCY` = `PKR`
4. Deploy, copy your frontend URL (e.g. `https://rkmart.vercel.app`), set `CLIENT_URL` on the Backend Vercel project to that exact URL, and redeploy the Backend so CORS allows it.

---

## 4. Option B — Split Hosting (Vercel Frontend + Render/Railway Backend)

### Backend on Render / Railway / Fly.io / VPS
- **Root directory:** `server`
- **Install command:** `npm ci --omit=dev`
- **Start command:** `npm start`
- **Health check path:** `/api/health`
- Set all backend environment variables in your host's dashboard (`SERVE_CLIENT=false`).

### Frontend on Vercel / Netlify
- **Root directory:** `client`
- **Build command:** `npm ci && npm run build`
- **Output directory:** `dist`
- `client/vercel.json` is already included so direct links (`/products`, `/admin`, `/pos`) rewrite cleanly to `/index.html`.
- Set `VITE_API_BASE_URL=https://your-backend-url.com/api` before building.

---

## 5. Option C — Unified Single-Server Deployment (Node.js + Nginx)

1. Build the frontend:
   ```powershell
   cd client
   npm ci
   npm run build
   ```
2. Configure `server/.env` with `NODE_ENV=production`, `SERVE_CLIENT=true`, and your `CLIENT_URL` (e.g. `https://rkmart.pk`).
3. Start the backend (`cd server && npm ci --omit=dev && npm start`, or use PM2/systemd).
4. Express will serve `client/dist` static assets and handle React Router SPA fallbacks while routing `/api/*` to the REST API.
5. Terminate HTTPS with Nginx or Caddy in front of `http://127.0.0.1:5000` (with `X-Forwarded-For` enabled; `trust proxy` is already enabled in production).

---

## 6. Bootstrap Initial Production Admin Account

Never run `npm run seed` in production (it refuses when `NODE_ENV=production`). Instead, create your first store owner/admin account securely using `create-admin`:

```powershell
cd server
$env:ADMIN_NAME="Store Owner"
$env:ADMIN_EMAIL="owner@rkmart.pk"
$env:ADMIN_PHONE="03001234567"
$env:ADMIN_PASSWORD="Your-Strong-Admin-Password-Here"
npm run create-admin
```

Then sign in at `/login` and create additional `cashier` or `manager` accounts from `/admin/customers` (or register them and promote their role as Admin).

---

## 7. Post-Deploy Verification Checklist
- [ ] `GET /api/health` returns `status: "ok"` and `database.connected: true`.
- [ ] HTTPS is enforced on both frontend and API.
- [ ] Registration (`/register`), login (`/login`), product browsing (`/products`), and COD checkout (`/checkout`) succeed.
- [ ] Admin routes (`/admin`) and POS (`/pos`) reject customer accounts (`403`).
- [ ] JazzCash / Easypaisa remain disabled until real merchant credentials and verified callbacks are integrated.
