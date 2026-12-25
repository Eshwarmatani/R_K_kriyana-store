import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  User,
  Menu,
  X,
  Truck,
  Clock,
  MapPin,
  LayoutDashboard,
  ScanBarcode,
} from 'lucide-react';
import Logo from './Logo';
import { formatPKR } from '../utils/formatCurrency';

const QUICK_CATEGORIES = [
  { label: 'All Products', to: '/products' },
  { label: 'Grocery & Staples', to: '/products?category=grocery-staples' },
  { label: 'Dairy & Eggs', to: '/products?category=dairy-eggs' },
  { label: 'Snacks & Drinks', to: '/products?category=snacks-beverages' },
  { label: 'Bakery', to: '/products?category=bakery' },
  { label: 'Household', to: '/products?category=household' },
  { label: 'Personal Care', to: '/products?category=personal-care' },
];

const Navbar = ({ cartCount = 0 }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/products');
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      {/* Announcement Bar */}
      <div className="bg-rk-green text-white text-xs sm:text-[13px]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Truck className="h-3.5 w-3.5 text-rk-orange" />
              Free delivery on orders above {formatPKR(3000)}
            </span>
            <span className="hidden items-center gap-1.5 text-white/90 sm:inline-flex">
              <Clock className="h-3.5 w-3.5 text-rk-orange" />
              Open Daily: 8:00 AM – 12:00 AM
            </span>
          </div>
          <div className="flex items-center gap-3 text-white/90">
            <span className="hidden items-center gap-1 md:inline-flex">
              <MapPin className="h-3.5 w-3.5 text-rk-orange" />
              Pakistan • Cash on Delivery
            </span>
            <span className="rounded-full bg-rk-orange px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Phase 1 Setup
            </span>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link to="/" className="shrink-0 focus:outline-none">
            <Logo showTagline={false} />
          </Link>
        </div>

        {/* Search Bar (Desktop) */}
        <form
          onSubmit={handleSearch}
          className="hidden flex-1 max-w-xl items-center md:flex"
          role="search"
        >
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search rice, milk, cooking oil, tea, snacks..."
              className="w-full rounded-full border border-slate-200 bg-rk-bg py-2.5 pl-10 pr-24 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-rk-green focus:bg-white focus:outline-none focus:ring-2 focus:ring-rk-green/15"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-rk-green px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-rk-green-dark"
            >
              Search
            </button>
          </div>
        </form>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <Link
            to="/admin"
            className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rk-green hover:text-rk-green xl:inline-flex"
          >
            <LayoutDashboard className="h-4 w-4" />
            Admin
          </Link>
          <Link
            to="/pos"
            className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rk-orange hover:text-rk-orange xl:inline-flex"
          >
            <ScanBarcode className="h-4 w-4" />
            POS
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <User className="h-5 w-5 text-rk-green" />
            <span className="hidden sm:inline">Account</span>
          </Link>
          <Link
            to="/cart"
            className="relative inline-flex items-center gap-2 rounded-xl bg-rk-orange px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rk-orange-dark"
          >
            <ShoppingCart className="h-5 w-5" />
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-rk-orange">
              {cartCount}
            </span>
          </Link>
        </div>
      </div>

      {/* Category Navigation Strip (Desktop) */}
      <nav
        className="hidden border-t border-slate-100 bg-white lg:block"
        aria-label="Store categories"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6">
          {QUICK_CATEGORIES.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-rk-green-light hover:text-rk-green"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Mobile Search & Menu Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-100 bg-white px-4 pb-4 pt-3 lg:hidden">
          <form onSubmit={handleSearch} className="mb-3 flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search groceries..."
              className="flex-1 rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2 text-sm focus:border-rk-green focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-rk-green px-4 py-2 text-sm font-semibold text-white"
            >
              Go
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2">
            {QUICK_CATEGORIES.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg border border-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rk-green-light hover:text-rk-green"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700"
            >
              <LayoutDashboard className="h-4 w-4" />
              Admin
            </Link>
            <Link
              to="/pos"
              onClick={() => setMobileMenuOpen(false)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rk-orange-light px-3 py-2 text-sm font-semibold text-rk-orange-dark"
            >
              <ScanBarcode className="h-4 w-4" />
              POS
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
