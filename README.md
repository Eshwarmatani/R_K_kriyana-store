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

## Development Roadmap Checklist

- [x] **Phase 1 — Project Setup** (Folders, React+Vite, Express, Tailwind v4, env config, MongoDB connection helper, health API, RK MART homepage)
- [ ] **Phase 2 — Backend Foundation** (Mongoose models, controllers, routes, validation, error handling)
- [ ] **Phase 3 — Customer Storefront** (Full homepage, categories, products, search/filters, product details)
- [ ] **Phase 4 — Authentication** (Register, login, logout, JWT, bcrypt, RBAC protected routes)
- [ ] **Phase 5 — Shopping Cart and Checkout** (Cart, stock checks, COD orders, order confirmation)
- [ ] **Phase 6 — Admin Dashboard** (Analytics, product/category/order/customer management)
- [ ] **Phase 7 — Inventory Management** (Stock levels, movements, low-stock & expiry alerts)
- [ ] **Phase 8 — Physical POS** (Barcode scanning, cart, billing, cash change, receipt printing)
- [ ] **Phase 9 — Suppliers and Purchases** (Suppliers, purchase orders, stock receiving)
- [ ] **Phase 10 — Reports and Analytics** (Sales/profit/inventory reports, charts, CSV export)
- [ ] **Phase 11 — Testing and Security** (Workflow QA, permissions, stock safety, responsive audit)
- [ ] **Phase 12 — Deployment Preparation** (Production env, builds, Atlas & deployment guide)

---

## Payment Integrations Note
- **Cash on Delivery (COD)** is supported initially for online orders.
- **Cash** is supported initially for Physical POS.
- **JazzCash** and **Easypaisa** are reserved for future verified merchant API integration (no fake payments).
