import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Banknote, ShieldCheck } from 'lucide-react';
import Logo from './Logo';

const Footer = ({ health }) => {
  const apiOnline = health?.status === 'ok';
  const dbConnected = Boolean(health?.database?.connected);

  return (
    <footer className="mt-16 bg-[#0B2216] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <Logo inverted showTagline size="md" />
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Your neighborhood kiryana and modern convenience store in Pakistan.
              Everyday essentials, groceries, dairy, snacks, and household items
              delivered right to your doorstep.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs">
              <span
                className={`h-2 w-2 rounded-full ${
                  apiOnline && dbConnected
                    ? 'bg-emerald-400'
                    : apiOnline
                    ? 'bg-amber-400'
                    : 'bg-rk-red'
                }`}
              />
              <span>
                API: {apiOnline ? 'Online' : 'Offline'} • DB:{' '}
                {dbConnected ? 'Connected' : apiOnline ? 'Disconnected' : 'Pending'}
              </span>
            </div>
          </div>

          {/* Shop Links */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Online Store
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/products" className="hover:text-rk-orange transition">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-rk-orange transition">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/checkout" className="hover:text-rk-orange transition">
                  Checkout (COD)
                </Link>
              </li>
              <li>
                <Link to="/my-account" className="hover:text-rk-orange transition">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/my-orders" className="hover:text-rk-orange transition">
                  Order History
                </Link>
              </li>
            </ul>
          </div>

          {/* Store Systems */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Store Management
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/admin" className="hover:text-rk-orange transition">
                  Admin Dashboard
                </Link>
              </li>
              <li>
                <Link to="/admin/products" className="hover:text-rk-orange transition">
                  Product Management
                </Link>
              </li>
              <li>
                <Link to="/admin/inventory" className="hover:text-rk-orange transition">
                  Inventory &amp; Alerts
                </Link>
              </li>
              <li>
                <Link to="/pos" className="hover:text-rk-orange transition">
                  Physical Store POS
                </Link>
              </li>
              <li>
                <Link to="/admin/reports" className="hover:text-rk-orange transition">
                  Sales Reports
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Payment */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Store Info &amp; Payments
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-rk-orange" />
                <span>Main Commercial Market, Pakistan</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-rk-orange" />
                <span>+92 300 0000000</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-rk-orange" />
                <span>support@rkmart.pk</span>
              </li>
            </ul>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-rk-green px-2.5 py-1 text-xs font-semibold text-white">
                <Banknote className="h-3.5 w-3.5" />
                Cash on Delivery
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-xs text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                JazzCash / Easypaisa (Soon)
              </span>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} RK MART. All rights reserved.</p>
          <p>Original branding • Built for Pakistan (PKR / Rs.)</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
