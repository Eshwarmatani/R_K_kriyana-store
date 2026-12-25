import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  CheckCircle2,
  Loader2,
  MapPin,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import {
  createOrderApi,
  fetchAddresses,
  validateCouponApi,
} from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';

const CheckoutPage = () => {
  const { user } = useAuth();
  const { items, summary, appliedCoupon, saveCouponCode, refreshCart } = useCart();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [form, setForm] = useState({
    customerName: user?.name || '',
    customerPhone: user?.phone || '',
    streetAddress: '',
    area: '',
    city: 'Karachi',
    landmark: '',
    postalCode: '',
    orderNotes: '',
    paymentMethod: 'cod',
  });

  const [couponInput, setCouponInput] = useState(appliedCoupon || '');
  const [couponInfo, setCouponInfo] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    const loadAddresses = async () => {
      try {
        const list = await fetchAddresses();
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setForm((prev) => ({
            ...prev,
            customerName: def.recipientName || prev.customerName,
            customerPhone: def.phone || prev.customerPhone,
            streetAddress: def.streetAddress || '',
            area: def.area || '',
            city: def.city || 'Karachi',
            landmark: def.landmark || '',
            postalCode: def.postalCode || '',
          }));
        }
      } catch {
        // Ignore if user has no addresses yet
      }
    };
    loadAddresses();
  }, []);

  useEffect(() => {
    if (appliedCoupon && summary.subtotal > 0) {
      validateCouponApi(appliedCoupon, summary.subtotal)
        .then((c) => {
          setCouponInfo(c);
          setCouponError('');
        })
        .catch((err) => {
          setCouponInfo(null);
          setCouponError(err?.response?.data?.message || '');
        });
    }
  }, [appliedCoupon, summary.subtotal]);

  const selectSavedAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      customerName: addr.recipientName,
      customerPhone: addr.phone,
      streetAddress: addr.streetAddress,
      area: addr.area,
      city: addr.city,
      landmark: addr.landmark || '',
      postalCode: addr.postalCode || '',
    }));
  };

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponInput.trim()) {
      setCouponInfo(null);
      saveCouponCode('');
      return;
    }
    try {
      const c = await validateCouponApi(couponInput.trim(), summary.subtotal);
      setCouponInfo(c);
      saveCouponCode(c.code);
    } catch (err) {
      setCouponInfo(null);
      saveCouponCode('');
      setCouponError(err?.response?.data?.message || 'Invalid coupon.');
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await createOrderApi({
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        deliveryAddress: {
          streetAddress: form.streetAddress.trim(),
          area: form.area.trim(),
          city: form.city.trim(),
          landmark: form.landmark.trim(),
          postalCode: form.postalCode.trim(),
        },
        orderNotes: form.orderNotes.trim(),
        paymentMethod: 'cod',
        couponCode: couponInfo?.code || null,
      });
      setConfirmedOrder({ order: res.order, items: res.items });
      saveCouponCode('');
      await refreshCart();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err.message ||
          'Could not place your order. Please verify details.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const { order, items: orderedItems } = confirmedOrder;
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm sm:p-10">
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rk-green-light text-rk-green">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <span className="mt-4 inline-block rounded-full bg-rk-green px-3.5 py-1 text-xs font-bold uppercase text-white">
              Order Confirmed
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Thank You for Shopping at RK MART!
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Order Number:{' '}
              <strong className="font-mono text-rk-green">
                {order.orderNumber}
              </strong>
            </p>
          </div>

          <div className="mt-6 grid gap-4 rounded-2xl bg-rk-bg p-5 text-xs sm:grid-cols-2">
            <div>
              <p className="font-bold uppercase tracking-wider text-slate-500">
                Delivery Address
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {order.customerName} ({order.customerPhone})
              </p>
              <p className="text-slate-600">
                {order.deliveryAddress.streetAddress}, {order.deliveryAddress.area},{' '}
                {order.deliveryAddress.city}
              </p>
            </div>
            <div>
              <p className="font-bold uppercase tracking-wider text-slate-500">
                Payment
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                Cash on Delivery (COD)
              </p>
              <p className="text-slate-600">
                Amount Due: <strong className="text-rk-green">{formatPKR(order.totalAmount)}</strong>
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-sm">
            {orderedItems.map((it) => (
              <div key={it._id} className="flex justify-between">
                <span className="text-slate-700">
                  {it.quantity} × {it.productName}
                </span>
                <span className="font-semibold text-slate-900">
                  {formatPKR(it.lineTotal)}
                </span>
              </div>
            ))}
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-rk-green">
              <span>Final Total (PKR)</span>
              <span>{formatPKR(order.totalAmount)}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/my-orders"
              className="rounded-xl bg-rk-green px-6 py-3 text-sm font-bold text-white hover:bg-rk-green-dark"
            >
              Track My Orders
            </Link>
            <Link
              to="/products"
              className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-10">
          <h1 className="text-xl font-extrabold text-slate-900">
            Your Cart is Empty
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Add products to your cart before proceeding to checkout.
          </p>
          <Link
            to="/products"
            className="mt-5 inline-flex rounded-xl bg-rk-green px-5 py-2.5 text-sm font-bold text-white"
          >
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const couponDiscount = couponInfo?.discountAmount || 0;
  const discountedSub = Math.max(0, summary.subtotal - couponDiscount);
  const deliveryCharge = discountedSub >= 3000 || discountedSub === 0 ? 0 : 150;
  const grandTotal = discountedSub + deliveryCharge;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
        Checkout
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Complete your delivery details to place a Cash on Delivery order.
      </p>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-rk-red">
          {error}
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Saved Addresses */}
          {savedAddresses.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-800">
                <MapPin className="h-4 w-4 text-rk-green" />
                Saved Addresses
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr._id}
                    type="button"
                    onClick={() => selectSavedAddress(addr)}
                    className="rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2 text-left text-xs transition hover:border-rk-green hover:bg-rk-green-light"
                  >
                    <span className="font-bold text-slate-900">{addr.label}</span>
                    <span className="block text-slate-600">
                      {addr.area}, {addr.city}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Delivery Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-lg font-extrabold text-slate-900">
              Delivery Information
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-600">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.customerName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, customerName: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">
                  Mobile Number (Pakistan) *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="03001234567"
                  value={form.customerPhone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, customerPhone: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-600">
                  Delivery Address (House / Flat / Street) *
                </label>
                <input
                  type="text"
                  required
                  value={form.streetAddress}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, streetAddress: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, city: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">
                  Area / Block / Sector *
                </label>
                <input
                  type="text"
                  required
                  value={form.area}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, area: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">
                  Landmark (optional)
                </label>
                <input
                  type="text"
                  value={form.landmark}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, landmark: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">
                  Postal Code (optional)
                </label>
                <input
                  type="text"
                  value={form.postalCode}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, postalCode: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-600">
                  Order Notes (optional)
                </label>
                <textarea
                  rows={2}
                  value={form.orderNotes}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, orderNotes: e.target.value }))
                  }
                  placeholder="Delivery timing preference, call on arrival, etc."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-lg font-extrabold text-slate-900">
              Payment Method
            </h2>
            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-rk-green bg-rk-green-light/50 p-4">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked
                  readOnly
                  className="h-4 w-4 text-rk-green"
                />
                <Banknote className="h-5 w-5 text-rk-green" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Cash on Delivery (COD)
                  </p>
                  <p className="text-xs text-slate-600">
                    Pay in Pakistani Rupees (Rs.) when your order arrives.
                  </p>
                </div>
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 opacity-70">
                <ShieldCheck className="h-5 w-5 text-slate-400" />
                <div>
                  <p className="text-sm font-semibold text-slate-600">
                    JazzCash &amp; Easypaisa (Coming Soon)
                  </p>
                  <p className="text-xs text-slate-500">
                    Digital wallets are disabled until verified merchant API
                    credentials are configured.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-28 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-extrabold text-slate-900">
              Order Summary ({items.length} items)
            </h2>

            <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1 text-sm">
              {items.map((item) => (
                <div key={item.product._id} className="flex justify-between gap-3">
                  <span className="truncate text-slate-700">
                    {item.quantity} × {item.product.name}
                  </span>
                  <span className="shrink-0 font-semibold text-slate-900">
                    {formatPKR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 border-t border-slate-100 pt-4">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  className="w-full rounded-xl border border-slate-200 bg-rk-bg py-2 pl-8 pr-3 text-xs font-semibold uppercase"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white"
              >
                Apply
              </button>
            </div>
            {couponError && (
              <p className="text-xs font-medium text-rk-red">{couponError}</p>
            )}

            <div className="space-y-2 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatPKR(summary.subtotal)}</span>
              </div>
              {couponInfo && (
                <div className="flex justify-between text-rk-green">
                  <span>Coupon ({couponInfo.code})</span>
                  <span>-{formatPKR(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charges</span>
                <span className={deliveryCharge === 0 ? 'font-bold text-rk-green' : ''}>
                  {deliveryCharge === 0 ? 'FREE' : formatPKR(deliveryCharge)}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
                <span className="text-base font-extrabold text-slate-900">
                  Final Total
                </span>
                <span className="text-2xl font-extrabold text-rk-green">
                  {formatPKR(grandTotal)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rk-green px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-rk-green-dark disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Placing Order...
                </>
              ) : (
                `Place COD Order • ${formatPKR(grandTotal)}`
              )}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
};

export default CheckoutPage;
