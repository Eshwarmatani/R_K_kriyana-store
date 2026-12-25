import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import CustomerLayout from './layouts/CustomerLayout';
import HomePage from './pages/customer/HomePage';
import PlaceholderPage from './pages/PlaceholderPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<CustomerLayout />}>
          {/* Customer Storefront */}
          <Route path="/" element={<HomePage />} />
          <Route
            path="/products"
            element={
              <PlaceholderPage
                title="All Products"
                phase="Phase 3"
                description="Product catalog browsing with live MongoDB search, category filters, price sorting, and stock availability will be implemented in Phase 3."
              />
            }
          />
          <Route
            path="/products/:id"
            element={
              <PlaceholderPage
                title="Product Details"
                phase="Phase 3"
                description="Full product details, images, regular vs. discounted PKR prices, and stock checks will be implemented in Phase 3."
              />
            }
          />
          <Route
            path="/cart"
            element={
              <PlaceholderPage
                title="Shopping Cart"
                phase="Phase 5"
                description="Live shopping cart with add/remove, quantity controls, server-validated stock, delivery charges, and PKR totals will be implemented in Phase 5."
              />
            }
          />
          <Route
            path="/checkout"
            element={
              <PlaceholderPage
                title="Checkout (Cash on Delivery)"
                phase="Phase 5"
                description="Delivery form with Pakistani phone validation, city/area selection, order summary, and Cash on Delivery checkout will be implemented in Phase 5."
              />
            }
          />
          <Route
            path="/login"
            element={
              <PlaceholderPage
                title="Sign In"
                phase="Phase 4"
                description="Secure JWT authentication with bcrypt password hashing and role-based access control will be implemented in Phase 4."
              />
            }
          />
          <Route
            path="/register"
            element={
              <PlaceholderPage
                title="Create Account"
                phase="Phase 4"
                description="Customer registration, profile management, and saved delivery addresses will be implemented in Phase 4."
              />
            }
          />
          <Route
            path="/my-account"
            element={
              <PlaceholderPage
                title="My Account"
                phase="Phase 4"
                description="Manage your RK MART profile and Pakistan delivery addresses starting in Phase 4."
              />
            }
          />
          <Route
            path="/my-orders"
            element={
              <PlaceholderPage
                title="My Orders"
                phase="Phase 5"
                description="Track your online Cash on Delivery orders and view invoices starting in Phase 5."
              />
            }
          />

          {/* Admin Routes (will use AdminLayout + RBAC guard in Phase 4 & 6) */}
          <Route
            path="/admin"
            element={
              <PlaceholderPage
                title="Admin Dashboard"
                phase="Phase 6"
                description="Store analytics, live sales KPIs, charts, and order management powered by real MongoDB records will be implemented in Phase 6."
              />
            }
          />
          <Route
            path="/admin/products"
            element={
              <PlaceholderPage
                title="Product Management"
                phase="Phase 6"
                description="Create, edit, archive, and upload images for RK MART products with SKU, barcode, pricing, and stock thresholds."
              />
            }
          />
          <Route
            path="/admin/categories"
            element={
              <PlaceholderPage
                title="Category Management"
                phase="Phase 6"
                description="Manage store categories, descriptions, images, and safe deletion rules."
              />
            }
          />
          <Route
            path="/admin/orders"
            element={
              <PlaceholderPage
                title="Online Order Management"
                phase="Phase 6"
                description="Confirm, process, dispatch, deliver, or cancel online orders with validated transitions and printable invoices."
              />
            }
          />
          <Route
            path="/admin/inventory"
            element={
              <PlaceholderPage
                title="Inventory Management"
                phase="Phase 7"
                description="Real-time stock levels, low-stock and expiry alerts, audited stock movements, and valuation."
              />
            }
          />
          <Route
            path="/admin/customers"
            element={
              <PlaceholderPage
                title="Customer Management"
                phase="Phase 6"
                description="View registered customers, order histories, and account status."
              />
            }
          />
          <Route
            path="/admin/reports"
            element={
              <PlaceholderPage
                title="Reports & Analytics"
                phase="Phase 10"
                description="Daily, weekly, monthly, profit, inventory, POS, and online order reports with date filters and CSV export."
              />
            }
          />
          <Route
            path="/admin/suppliers"
            element={
              <PlaceholderPage
                title="Supplier Management"
                phase="Phase 9"
                description="Manage suppliers, contact details, purchase histories, and balances."
              />
            }
          />
          <Route
            path="/admin/purchases"
            element={
              <PlaceholderPage
                title="Purchase Management"
                phase="Phase 9"
                description="Create supplier purchase orders, receive stock automatically, and record purchase costs."
              />
            }
          />

          {/* Physical Store POS (will use POSLayout + RBAC guard in Phase 4 & 8) */}
          <Route
            path="/pos"
            element={
              <PlaceholderPage
                title="Physical Store POS"
                phase="Phase 8"
                description="Fast keyboard- and barcode-scanner-friendly checkout terminal with cash change calculation, receipt printing, and transaction-safe inventory updates."
              />
            }
          />

          {/* 404 Fallback */}
          <Route
            path="*"
            element={
              <PlaceholderPage
                title="Page Not Found"
                phase="RK MART Router"
                description="The page you requested does not exist. Return to the RK MART homepage to continue."
              />
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
