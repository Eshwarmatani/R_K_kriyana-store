import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Minus,
  Plus,
  ShoppingCart,
  Tag,
  Trash2,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { validateCouponApi } from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';
import { ProductVisual } from '../../components/CategoryVisual';

const CartPage = () => {
  const {
    items,
    itemCount,
    summary,
    appliedCoupon,
    saveCouponCode,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState(appliedCoupon || '');
  const [couponInfo, setCouponInfo] = useState(null);
  const [couponMsg, setCouponMsg] = useState({ type: '', text: '' });
  const [errorMsg, setErrorMsg] = useState('');

  const handleQty = async (productId, nextQty) => {
    setErrorMsg('');
    try {
      await updateQuantity(productId, nextQty);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message || err.message || 'Could not update quantity.'
      );
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponMsg({ type: '', text: '' });
    if (!couponInput.trim()) return;

    if (!isAuthenticated) {
      saveCouponCode(couponInput);
      setCouponMsg({
        type: 'info',
        text: 'Coupon saved! Sign in during checkout to verify it against the server.',
      });
      return;
    }

    try {
      const coupon = await validateCouponApi(couponInput.trim(), summary.subtotal);
      setCouponInfo(coupon);
      saveCouponCode(coupon.code);
      setCouponMsg({
        type: 'success',
        text: `Coupon "${coupon.code}" applied — saves ${formatPKR(coupon.discountAmount)}.`,
      });
    } catch (err) {
      setCouponInfo(null);
      saveCouponCode('');
      setCouponMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Invalid coupon code.',
      });
    }
  };

  const productSavings = items.reduce(
    (sum, item) => sum + (item.discountPerUnit || 0) * item.quantity,
    0
  );
  const couponDiscount = couponInfo?.discountAmount || 0;
  const effectiveSubtotal = Math.max(0, summary.subtotal - couponDiscount);
  const deliveryCharge =
    effectiveSubtotal === 0 || effectiveSubtotal >= 3000 ? 0 : 150;
  const finalTotal = effectiveSubtotal + deliveryCharge;
  const hasStockIssue = items.some((i) => !i.inStock);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rk-green-light text-rk-green">
            <ShoppingCart className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Your Cart is Empty
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Add fresh groceries, staples, dairy, snacks, or household essentials
            to start shopping with RK MART.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-rk-green px-6 py-3 text-sm font-bold text-white transition hover:bg-rk-green-dark"
          >
            Browse Products
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-rk-orange">
            Shopping Basket
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Your Cart ({itemCount} {itemCount === 1 ? 'item' : 'items'})
          </h1>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-rk-red hover:underline"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Cart
        </button>
      </div>

      {errorMsg && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-rk-red">
          {errorMsg}
        </div>
      )}

      {hasStockIssue && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Some items exceed available stock. Please adjust quantities before checkout.
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="space-y-3.5 lg:col-span-8">
          {items.map((item) => {
            const prod = item.product;
            return (
              <div
                key={prod._id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
              >
                <Link
                  to={`/products/${prod.slug || prod._id}`}
                  className="w-full shrink-0 sm:w-24"
                >
                  <ProductVisual product={prod} className="h-24" />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/products/${prod.slug || prod._id}`}
                    className="line-clamp-2 text-sm font-bold text-slate-900 hover:text-rk-green sm:text-base"
                  >
                    {prod.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {prod.packSize || prod.unit} • SKU: {prod.sku}
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-sm font-extrabold text-rk-green">
                      {formatPKR(item.unitPrice)}
                    </span>
                    {item.discountPerUnit > 0 && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatPKR(item.regularPrice)}
                      </span>
                    )}
                  </div>
                  {!item.inStock && (
                    <p className="mt-1 text-xs font-bold text-rk-red">
                      Only {item.availableStock} left in stock
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <span className="text-base font-extrabold text-slate-900">
                    {formatPKR(item.lineTotal)}
                  </span>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-rk-bg">
                      <button
                        type="button"
                        onClick={() => handleQty(prod._id, item.quantity - 1)}
                        className="flex h-8 w-8 items-center justify-center text-slate-700 hover:text-rk-green"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.availableStock}
                        onClick={() => handleQty(prod._id, item.quantity + 1)}
                        className="flex h-8 w-8 items-center justify-center text-slate-700 hover:text-rk-green disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(prod._id)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-rk-red"
                      aria-label={`Remove ${prod.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-lg font-extrabold text-slate-900">Order Summary</h2>

            {/* Coupon */}
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Coupon (e.g. WELCOME10)"
                  className="w-full rounded-xl border border-slate-200 bg-rk-bg py-2 pl-8 pr-3 text-xs font-semibold uppercase focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Apply
              </button>
            </form>

            {couponMsg.text && (
              <p
                className={`text-xs font-medium ${
                  couponMsg.type === 'error'
                    ? 'text-rk-red'
                    : couponMsg.type === 'success'
                    ? 'text-rk-green'
                    : 'text-slate-600'
                }`}
              >
                {couponMsg.text}
              </p>
            )}

            <div className="space-y-2.5 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">
                  {formatPKR(summary.subtotal)}
                </span>
              </div>
              {productSavings > 0 && (
                <div className="flex justify-between text-rk-green">
                  <span>Product Discounts</span>
                  <span className="font-semibold">Included (saved {formatPKR(productSavings)})</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between text-rk-green">
                  <span>Coupon ({couponInfo.code})</span>
                  <span className="font-semibold">-{formatPKR(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charges</span>
                <span className={`font-semibold ${deliveryCharge === 0 ? 'text-rk-green' : 'text-slate-900'}`}>
                  {deliveryCharge === 0 ? 'FREE' : formatPKR(deliveryCharge)}
                </span>
              </div>
              {deliveryCharge > 0 && (
                <p className="text-[11px] text-slate-500">
                  Add {formatPKR(3000 - effectiveSubtotal)} more for free delivery!
                </p>
              )}
            </div>

            <div className="flex items-baseline justify-between border-t border-slate-200 pt-4">
              <span className="text-base font-extrabold text-slate-900">Total</span>
              <span className="text-2xl font-extrabold text-rk-green">
                {formatPKR(finalTotal)}
              </span>
            </div>

            <button
              type="button"
              disabled={hasStockIssue}
              onClick={() => navigate('/checkout')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rk-orange px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-rk-orange-dark disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="text-center text-[11px] text-slate-500">
              Final prices, discounts &amp; stock are verified on the server during checkout.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CartPage;
