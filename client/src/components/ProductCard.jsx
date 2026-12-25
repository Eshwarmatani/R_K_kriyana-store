import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Eye, Loader2, ShoppingCart, Tag } from 'lucide-react';
import { formatPKR } from '../utils/formatCurrency';
import { ProductVisual } from './CategoryVisual';
import { useCart } from '../context/CartContext';

const ProductCard = ({ product }) => {
  const { addItem } = useCart();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [addError, setAddError] = useState('');

  if (!product) return null;

  const effectivePrice =
    product.effectivePrice !== undefined
      ? product.effectivePrice
      : product.sellingPrice;
  const hasDiscount = effectivePrice < product.sellingPrice;
  const discountPercent = hasDiscount
    ? Math.round(((product.sellingPrice - effectivePrice) / product.sellingPrice) * 100)
    : 0;

  const isOutOfStock = product.stockQuantity <= 0;
  const isLowStock =
    product.stockQuantity > 0 && product.stockQuantity <= (product.minStockLevel ?? 5);

  const handleQuickAdd = async () => {
    if (isOutOfStock || adding) return;
    setAdding(true);
    setAddError('');
    try {
      await addItem(product, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 1600);
    } catch (err) {
      setAddError(err?.response?.data?.message || err.message || 'Could not add item.');
      setTimeout(() => setAddError(''), 3000);
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-rk-green/40 hover:shadow-md">
      <Link to={`/products/${product.slug || product._id}`} className="relative block">
        <ProductVisual product={product} className="h-44" />

        {/* Badges */}
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col gap-1.5">
          {hasDiscount && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rk-red px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
              <Tag className="h-3 w-3" />
              -{discountPercent}%
            </span>
          )}
          {!hasDiscount && product.isNewArrival && (
            <span className="inline-flex rounded-full bg-rk-orange px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
              New
            </span>
          )}
          {!hasDiscount && product.isBestSeller && (
            <span className="inline-flex rounded-full bg-rk-green px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
              Best Seller
            </span>
          )}
        </div>

        {/* Stock pill */}
        <div className="pointer-events-none absolute bottom-2 right-2">
          {isOutOfStock ? (
            <span className="rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[10px] font-bold text-white">
              Out of Stock
            </span>
          ) : isLowStock ? (
            <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold text-white">
              Only {product.stockQuantity} left
            </span>
          ) : null}
        </div>
      </Link>

      <div className="mt-3 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
          <span className="truncate">{product.category?.name || 'Grocery'}</span>
          {product.packSize && <span className="shrink-0">{product.packSize}</span>}
        </div>

        <Link
          to={`/products/${product.slug || product._id}`}
          className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-slate-900 transition group-hover:text-rk-green"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-rk-green">
              {formatPKR(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs font-medium text-slate-400 line-through">
                {formatPKR(product.sellingPrice)}
              </span>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2">
            {isOutOfStock ? (
              <Link
                to={`/products/${product.slug || product._id}`}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-500 transition hover:bg-slate-100"
              >
                <Eye className="h-3.5 w-3.5" />
                View Item
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleQuickAdd}
                disabled={adding}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  added
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rk-green text-white hover:bg-rk-green-dark'
                } disabled:opacity-60`}
              >
                {adding ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : added ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Added!
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-3.5 w-3.5" />
                    Add to Cart
                  </>
                )}
              </button>
            )}
          </div>
          {addError && (
            <p className="mt-1.5 text-[11px] font-medium text-rk-red">{addError}</p>
          )}
        </div>
      </div>
    </article>
  );
};

export const ProductCardSkeleton = () => (
  <div className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-3.5">
    <div className="h-44 rounded-xl bg-slate-200/70" />
    <div className="mt-3 h-3 w-20 rounded bg-slate-200/70" />
    <div className="mt-2 h-4 w-full rounded bg-slate-200/70" />
    <div className="mt-1.5 h-4 w-2/3 rounded bg-slate-200/70" />
    <div className="mt-4 h-5 w-24 rounded bg-slate-200/70" />
    <div className="mt-3 h-9 w-full rounded-xl bg-slate-200/70" />
  </div>
);

export default ProductCard;
