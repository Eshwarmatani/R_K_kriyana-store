import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  Database,
  LayoutDashboard,
  Package,
  RefreshCw,
  ScanBarcode,
  Server,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';
import { formatPKR } from '../../utils/formatCurrency';

const PLANNED_CATEGORIES = [
  { name: 'Grocery & Staples', slug: 'grocery-staples', note: 'Flour, Rice, Pulses, Oil', accent: 'bg-emerald-50 text-rk-green' },
  { name: 'Dairy & Eggs', slug: 'dairy-eggs', note: 'Milk, Yogurt, Butter, Eggs', accent: 'bg-amber-50 text-amber-700' },
  { name: 'Snacks & Beverages', slug: 'snacks-beverages', note: 'Chips, Biscuits, Tea, Drinks', accent: 'bg-orange-50 text-rk-orange-dark' },
  { name: 'Fresh Bakery', slug: 'bakery', note: 'Bread, Buns, Rusk, Cakes', accent: 'bg-rose-50 text-rk-red' },
  { name: 'Household Care', slug: 'household', note: 'Detergents, Cleaners, Tissue', accent: 'bg-sky-50 text-sky-700' },
  { name: 'Personal Care', slug: 'personal-care', note: 'Soap, Shampoo, Hygiene', accent: 'bg-teal-50 text-teal-700' },
];

const SYSTEMS = [
  {
    title: 'Customer Online Store',
    description:
      'Browse groceries, filter by category, manage your cart, and place Cash on Delivery orders across Pakistan.',
    to: '/products',
    cta: 'Open Storefront',
    phase: 'Phases 3–5',
    icon: ShoppingBag,
    color: 'border-rk-green/25 hover:border-rk-green',
    badge: 'bg-rk-green-light text-rk-green',
  },
  {
    title: 'Admin Dashboard',
    description:
      'Manage products, categories, online orders, inventory movements, suppliers, purchases, and PKR reports.',
    to: '/admin',
    cta: 'Open Admin Panel',
    phase: 'Phases 6–10',
    icon: LayoutDashboard,
    color: 'border-slate-200 hover:border-slate-400',
    badge: 'bg-slate-100 text-slate-700',
  },
  {
    title: 'Physical Store POS',
    description:
      'Keyboard-friendly barcode billing, cash change calculation, receipt printing, and synced inventory deduction.',
    to: '/pos',
    cta: 'Open Store POS',
    phase: 'Phase 8',
    icon: ScanBarcode,
    color: 'border-rk-orange/30 hover:border-rk-orange',
    badge: 'bg-rk-orange-light text-rk-orange-dark',
  },
];

const HomePage = () => {
  const { health, healthError, healthLoading, refreshHealth } = useOutletContext() || {};
  const apiOnline = health?.status === 'ok';
  const dbConnected = Boolean(health?.database?.connected);

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-rk-green via-[#076E3D] to-[#054F2C] text-white">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-rk-orange/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-white/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-rk-orange" />
              EVERYDAY NEEDS, JUST A CLICK AWAY
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-[54px]">
              Your Neighborhood{' '}
              <span className="text-rk-orange">Kiryana &amp; Convenience</span>{' '}
              Store, Online.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-emerald-50 sm:text-lg">
              Welcome to <strong>RK MART</strong> — a connected online shopping
              website, store admin dashboard, and physical counter POS built for
              Pakistan with live PKR inventory.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-rk-orange px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-black/15 transition hover:bg-rk-orange-dark"
              >
                Explore Storefront
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#categories"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                Browse Categories
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-emerald-100 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Banknote className="h-4 w-4 text-rk-orange" />
                Cash on Delivery (PKR)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-rk-orange" />
                Free delivery over {formatPKR(3000)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-rk-orange" />
                Shared Real-Time Inventory
              </span>
            </div>
          </div>

          {/* Right Panel: Live Backend & Database Health */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                    Phase 1 Live Status
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-white">
                    System Connectivity
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={refreshHealth}
                  disabled={healthLoading}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-60"
                  title="Refresh API health status"
                  aria-label="Refresh API health status"
                >
                  <RefreshCw className={`h-4 w-4 ${healthLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-slate-800">
                  <div className="flex items-center gap-3">
                    <Server className="h-5 w-5 text-rk-green" />
                    <div>
                      <p className="text-xs font-medium text-slate-500">Backend REST API</p>
                      <p className="text-sm font-bold">
                        {healthLoading
                          ? 'Checking /api/health...'
                          : apiOnline
                          ? 'Connected & Healthy'
                          : 'Offline / Unreachable'}
                      </p>
                    </div>
                  </div>
                  {apiOnline ? (
                    <CheckCircle2 className="h-5 w-5 text-rk-green" />
                  ) : (
                    <XCircle className="h-5 w-5 text-rk-red" />
                  )}
                </div>

                <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-slate-800">
                  <div className="flex items-center gap-3">
                    <Database className="h-5 w-5 text-rk-green" />
                    <div>
                      <p className="text-xs font-medium text-slate-500">MongoDB Database</p>
                      <p className="text-sm font-bold">
                        {healthLoading
                          ? 'Checking connection...'
                          : dbConnected
                          ? `Connected (${health.database.name})`
                          : health?.database?.status
                          ? `Status: ${health.database.status}`
                          : 'Not connected yet'}
                      </p>
                    </div>
                  </div>
                  {dbConnected ? (
                    <CheckCircle2 className="h-5 w-5 text-rk-green" />
                  ) : (
                    <Clock className="h-5 w-5 text-rk-orange" />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/15 px-3.5 py-3">
                    <p className="text-[11px] uppercase tracking-wider text-emerald-100">
                      Currency
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-white">
                      {health?.store?.currency || 'PKR'} (Rs.)
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/15 px-3.5 py-3">
                    <p className="text-[11px] uppercase tracking-wider text-emerald-100">
                      Delivery Fee
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-white">
                      {formatPKR(health?.store?.deliveryCharge ?? 150)}
                    </p>
                  </div>
                </div>

                {healthError && (
                  <p className="rounded-xl border border-red-300/40 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-100">
                    {healthError}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights Bar */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Truck, title: 'Quick Local Delivery', text: 'Same-day delivery slots for nearby areas' },
            { icon: Banknote, title: 'Cash on Delivery', text: 'Pay at your doorstep in Pakistani Rupees' },
            { icon: Package, title: 'Synced Inventory', text: 'One stock count for online store & POS' },
            { icon: ShieldCheck, title: 'Secure Architecture', text: 'JWT auth, Helmet, CORS & validation' },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rk-green-light text-rk-green">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  {item.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Shop by Category Preview */}
      <section id="categories" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-rk-orange">
              Department Preview
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Shop by Category
            </h2>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-medium text-slate-600">
            Live database catalog connects in Phase 2–3
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLANNED_CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              to={`/products?category=${category.slug}`}
              className="group flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:border-rk-green hover:shadow-md"
            >
              <div>
                <span
                  className={`inline-block rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${category.accent}`}
                >
                  Planned Dept
                </span>
                <h3 className="mt-2.5 text-lg font-bold text-slate-900 group-hover:text-rk-green">
                  {category.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{category.note}</p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rk-bg text-slate-500 transition group-hover:bg-rk-green group-hover:text-white">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Three Connected Systems */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-rk-green">
            Unified Architecture
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Three Connected Systems, One Database
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Every route is wired cleanly in Phase 1. Clicking any module opens its
            dedicated view with its scheduled implementation phase — no dead links.
          </p>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {SYSTEMS.map((sys) => (
            <div
              key={sys.title}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-xs transition hover:shadow-md ${sys.color}`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rk-bg text-slate-800">
                    <sys.icon className="h-5 w-5 text-rk-green" />
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${sys.badge}`}>
                    {sys.phase}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{sys.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {sys.description}
                </p>
              </div>
              <Link
                to={sys.to}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-rk-green hover:text-rk-green-dark"
              >
                {sys.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Promotional COD Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-gradient-to-r from-rk-orange to-[#E66D12] p-8 text-white shadow-md sm:flex-row sm:items-center">
          <div>
            <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              Built for Pakistan
            </span>
            <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
              Honest PKR Pricing &amp; Cash on Delivery
            </h2>
            <p className="mt-2 max-w-xl text-sm text-orange-50">
              All product totals, discounts, delivery charges, and stock levels are
              validated server-side. JazzCash and Easypaisa adapters will be ready
              for real merchant credentials without faking payments.
            </p>
          </div>
          <Link
            to="/register"
            className="shrink-0 rounded-xl bg-white px-6 py-3 text-sm font-bold text-rk-orange-dark shadow-sm transition hover:bg-orange-50"
          >
            Create Customer Account
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
