# RK MART — Complete Grocery Store Management System

> **EVERYDAY NEEDS, JUST A CLICK AWAY**

RK MART is a full-stack MERN (MongoDB, Express.js, React, Node.js) grocery and convenience store management system built for Pakistan (`PKR` / `Rs.`). It connects three systems to one backend API and MongoDB database:

1. **Customer Online Storefront** (`/`)
2. **Admin Management Dashboard** (`/admin`)
3. **Physical Store POS System** (`/pos`)

---

## Project Structure

```text
RK Mart/
├── client/                  # React + Vite + Tailwind CSS v4
│   ├── src/
│   │   ├── assets/
│   │   ├── components/      # Logo, Navbar, Footer
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/         # CustomerLayout
│   │   ├── pages/
│   │   │   ├── customer/    # HomePage
│   │   │   ├── admin/
│   │   │   ├── pos/
│   │   │   └── PlaceholderPage.jsx
│   │   ├── services/        # Axios API client
│   │   ├── utils/           # PKR currency formatter
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                  # Node.js + Express.js + Mongoose
│   ├── config/              # env.js, db.js
│   ├── controllers/         # healthController.js
│   ├── middleware/          # errorMiddleware.js
│   ├── models/
│   ├── routes/              # healthRoutes.js
│   ├── services/
│   ├── utils/               # formatCurrency.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

---

## Quick Start (Development)

### Prerequisites
- Node.js 18+ (tested with Node.js v26)
- MongoDB Community Server (local) **or** a MongoDB Atlas connection string

### 1. Configure Environment Variables

Backend (`server/.env`):
```powershell
Copy-Item server/.env.example server/.env
```
Update `MONGODB_URI` and set a strong random `JWT_SECRET` in `server/.env`.  
*(Cloudinary credentials are optional.)*

Frontend (`client/.env`):
```powershell
Copy-Item client/.env.example client/.env
```

### 2. Install Dependencies

```powershell
cd server
npm install

cd ..\client
npm install
```

### 3. Run Backend & Frontend

Terminal 1 (Backend API — `http://localhost:5000`):
```powershell
cd server
npm run dev
```

Terminal 2 (Frontend — `http://localhost:5173`):
```powershell
cd client
npm run dev
```

### 4. Verify Phase 1
- Backend root: `http://localhost:5000/`
- Health-check API: `http://localhost:5000/api/health`
- Customer Homepage: `http://localhost:5173/`

The homepage displays live status from `/api/health` for both the Express API and MongoDB connection.

---

## Brand Colors
| Token | Hex |
| --- | --- |
| Primary Green | `#087C45` |
| Accent Orange | `#F58220` |
| Alert Red | `#E53935` |
| White | `#FFFFFF` |
| Background | `#F5F6F3` |

---

## Backend REST API Endpoints (Phase 2)

| Prefix | Purpose | Access |
| --- | --- | --- |
| `GET /api/health` | API, store defaults & MongoDB health check | Public |
| `/api/auth` | Register, login, profile (`GET`/`PUT /me`) | Public / Auth (rate-limited) |
| `/api/addresses` | Customer delivery addresses CRUD | Authenticated |
| `/api/categories` | Category listing & management (safe delete) | Public read / Admin & Manager write |
| `/api/products` | Catalog search, filters, sorting, barcode lookup, CRUD | Public read / Staff barcode / Admin write |
| `/api/cart` | Server-validated shopping cart & pricing | Authenticated |
| `/api/coupons` | Coupon validation & management | Auth validate / Admin CRUD |
| `/api/orders` | COD checkout, order history, validated status transitions | Auth create & own / Admin all & status |
| `/api/inventory` | Stock overview, low-stock/expiry alerts, movements, adjustments | Admin & Manager |
| `/api/suppliers` | Supplier CRUD, search & purchase history | Admin & Manager |
| `/api/purchases` | Purchase orders, partial/full stock receiving, payments & cancellation | Admin & Manager |
| `/api/pos` | Physical store POS config, sales, receipt lookup & authorized refunds | Cashier / Manager / Admin |
| `/api/users` | Customer/staff directory & role/status management | Admin & Manager (role edit: Admin) |
| `GET /api/admin/dashboard` | Real-time KPIs, 7-day sales chart, recent orders & top sellers | Admin & Manager |
| `/api/reports` | Sales (daily/weekly/monthly), profit, product-wise, inventory, low-stock, purchases, POS & online order reports | Admin & Manager |

### Development Seed Data (Optional)
Seeds 6 sample Pakistani kiryana categories, 8 sample products (with inventory records), 1 sample supplier, and a sample `WELCOME10` coupon. Refuses to run in production and contains no hardcoded admin passwords.

```powershell
cd server
npm run seed
```

To optionally create a dev admin account during seeding:
```powershell
$env:SEED_ADMIN_EMAIL="admin@rkmart.local"
$env:SEED_ADMIN_PASSWORD="your-strong-dev-password"
npm run seed
```

> **MongoDB Transactions Note:** `server/utils/transactions.js` automatically uses multi-document transactions on MongoDB replica sets / MongoDB Atlas, and safely falls back to atomic conditional stock updates (`stockQuantity: { $gte: qty }`) with compensating rollback on standalone local MongoDB instances.

### Automated QA & Security Test Suite
Runs against an isolated test database (`rkmart_qa_test`) and drops it on completion:
```powershell
cd server
npm test
```

---

## Development Roadmap Checklist

- [x] **Phase 1 — Project Setup** (Folders, React+Vite, Express, Tailwind v4, env config, MongoDB connection helper, health API, RK MART homepage)
- [x] **Phase 2 — Backend Foundation** (All 15 Mongoose models, services, validation/auth/RBAC middleware, centralized error handling, REST APIs, dev seed script, 17-step integration test suite)
- [x] **Phase 3 — Customer Storefront** (Live API-powered homepage with categories/featured/offers/best-sellers/new-arrivals, `/products` catalog with search/filters/sort/pagination, `/products/:id` details with stock & related items)
- [x] **Phase 4 — Authentication** (Register, login, logout, JWT, password change, AuthContext, ProtectedRoute RBAC guards, My Account & delivery address CRUD)
- [x] **Phase 5 — Shopping Cart and Checkout** (CartContext with guest-to-server merge, live Navbar badge, CartPage with stock checks & coupon validation, COD CheckoutPage with order confirmation, MyOrdersPage with status timeline)
- [x] **Phase 6 — Admin Dashboard** (AdminLayout sidebar, live MongoDB KPIs & Recharts sales chart, Products CRUD, Categories CRUD with safe delete, Orders management with transitions & printable invoice, Customers directory)
- [x] **Phase 7 — Inventory Management** (Stock overview, low-stock/out-of-stock & expiry alerts, stock movement audit log, manual stock adjustments)
- [x] **Phase 8 — Physical POS** (Dedicated `/pos` terminal with USB barcode scanner input, keyboard shortcuts F2/F4/F8/F9, live product grid, POS cart, authorized discounts with manager override, configurable tax & payment status, PKR cash change calculator, printable thermal receipt, and sales history with stock-condition-checked refunds)
- [x] **Phase 9 — Suppliers and Purchases** (Admin `/admin/suppliers` and `/admin/purchases` pages: supplier directory, balances & purchase history, PO creation, partial/full stock receiving with automatic inventory updates, supplier payments & PO cancellation)
- [x] **Phase 10 — Reports and Analytics** (Admin `/admin/reports` with 10 live reports: daily/weekly/monthly sales, profit & COGS, product-wise sales, inventory valuation, low-stock, purchases, POS sales & online orders, date filters, Recharts charts & CSV export)
- [x] **Phase 11 — Testing and Security** (Security & RBAC audit, NoSQL query-operator hardening, admin self-demotion guard, production JWT secret guard, duplicate-line merge & atomic coupon limit enforcement, UI cleanup, and `npm test` QA & security suite)
- [x] **Phase 12 — Deployment Preparation** (Production `.env` templates, Vite manual chunking, optional `SERVE_CLIENT=true` unified Express SPA hosting, `npm run create-admin` bootstrap script, and MongoDB Atlas & deployment guide in [DEPLOYMENT.md](./DEPLOYMENT.md))

---

## Payment Integrations Note
- **Cash on Delivery (COD)** is supported initially for online orders.
- **Cash** is supported initially for Physical POS.
- **JazzCash** and **Easypaisa** are reserved for future verified merchant API integration (no fake payments).
