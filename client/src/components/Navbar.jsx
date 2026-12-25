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
  LogOut,
  Package,
  ChevronDown,
} from 'lucide-react';
import Logo from './Logo';
import { formatPKR } from '../utils/formatCurrency';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ cartCount = 0, categories = [], deliveryThreshold = 3000 }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, isCashierOrAbove, logout } = useAuth();

  const navLinks = [
    { label: 'All Products', to: '/products' },
    ...categories.map((cat) => ({
      label: cat.name,
      to: `/products?category=${encodeURIComponent(cat.slug)}`,
    })),
  ];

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

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    navigate('/');
  };

  const firstName = user?.name?.split(' ')[0] || 'Account';

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      {/* Announcement Bar */}
      <div className="bg-rk-green text-white text-xs sm:text-[13px]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <span className="inline-flex items-center gap-1.5 truncate font-medium">
              <Truck className="h-3.5 w-3.5 shrink-0 text-rk-orange" />
              <span className="truncate">
                Free delivery above {formatPKR(deliveryThreshold)}
              </span>
            </span>
            <span className="hidden items-center gap-1.5 whitespace-nowrap text-white/90 sm:inline-flex">
              <Clock className="h-3.5 w-3.5 text-rk-orange" />
              Open Daily: 8:00 AM – 12:00 AM
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-white/90">
            <span className="hidden items-center gap-1 whitespace-nowrap md:inline-flex">
              <MapPin className="h-3.5 w-3.5 text-rk-orange" />
              Pakistan • Cash on Delivery
            </span>
            <span className="whitespace-nowrap rounded-full bg-rk-orange px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Online Store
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
          {isAdmin && (
            <Link
              to="/admin"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rk-green hover:text-rk-green xl:inline-flex"
            >
              <LayoutDashboard className="h-4 w-4" />
              Admin
            </Link>
          )}
          {isCashierOrAbove && (
            <Link
              to="/pos"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rk-orange hover:text-rk-orange xl:inline-flex"
            >
              <ScanBarcode className="h-4 w-4" />
              POS
            </Link>
          )}

          {isAuthenticated ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 transition hover:border-rk-green hover:text-rk-green"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rk-green text-xs font-bold text-white">
                  {firstName.charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-[90px] truncate sm:inline">{firstName}</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {accountMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAccountMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-lg">
                    <div className="border-b border-slate-100 px-4 py-2">
                      <p className="truncate text-xs font-bold text-slate-900">{user.name}</p>
                      <p className="truncate text-[11px] uppercase text-rk-green">{user.role}</p>
                    </div>
                    <Link
                      to="/my-account"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-rk-bg"
                    >
                      <User className="h-4 w-4 text-rk-green" /> My Account
                    </Link>
                    <Link
                      to="/my-orders"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-rk-bg"
                    >
                      <Package className="h-4 w-4 text-rk-green" /> My Orders
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-rk-bg"
                      >
                        <LayoutDashboard className="h-4 w-4 text-rk-green" /> Admin Dashboard
                      </Link>
                    )}
                    {isCashierOrAbove && (
                      <Link
                        to="/pos"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-rk-bg"
                      >
                        <ScanBarcode className="h-4 w-4 text-rk-orange" /> Store POS
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2 border-t border-slate-100 px-4 py-2 text-left text-sm font-semibold text-rk-red hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              <User className="h-5 w-5 text-rk-green" />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
          )}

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
          {navLinks.map((item) => (
            <Link
              key={item.to}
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
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg border border-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rk-green-light hover:text-rk-green"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700"
              >
                <LayoutDashboard className="h-4 w-4" /> Admin
              </Link>
            )}
            {isCashierOrAbove && (
              <Link
                to="/pos"
                onClick={() => setMobileMenuOpen(false)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rk-orange-light px-3 py-2 text-sm font-semibold text-rk-orange-dark"
              >
                <ScanBarcode className="h-4 w-4" /> POS
              </Link>
            )}
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleSignOut}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-rk-red"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
