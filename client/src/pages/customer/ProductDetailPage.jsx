import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  ChevronRight,
  Info,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Truck,
  XCircle,
} from 'lucide-react';
import { fetchProductByIdOrSlug, fetchProducts } from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';
import { ProductVisual } from '../../components/CategoryVisual';
import ProductCard from '../../components/ProductCard';
import { ErrorState } from '../../components/StateFeedback';
import { useCart } from '../../context/CartContext';

const ProductDetailPage = () => {
  const { id } = useParams();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [cartNotice, setCartNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    setCartNotice(null);
    setQuantity(1);
    setSelectedImageIdx(0);
    try {
      const prod = await fetchProductByIdOrSlug(id);
      setProduct(prod);

      if (prod?.category?.slug) {
        const relRes = await fetchProducts({
          category: prod.category.slug,
          limit: 5,
        });
        setRelated(relRes.products.filter((p) => p._id !== prod._id).slice(0, 4));
      } else {
        setRelated([]);
      }
    } catch (err) {
      setProduct(null);
      setError(
        err?.response?.data?.message || err.message || 'Product could not be loaded.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid animate-pulse gap-8 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-2 lg:p-10">
          <div className="h-80 rounded-2xl bg-slate-200/70" />
          <div className="space-y-4">
            <div className="h-4 w-28 rounded bg-slate-200/70" />
            <div className="h-8 w-3/4 rounded bg-slate-200/70" />
            <div className="h-6 w-1/3 rounded bg-slate-200/70" />
            <div className="h-20 w-full rounded bg-slate-200/70" />
            <div className="h-12 w-full rounded-xl bg-slate-200/70" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <ErrorState message={error || 'Product not found.'} onRetry={loadProduct} />
        <div className="mt-5 text-center">
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-rk-green hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to All Products
          </Link>
        </div>
      </div>
    );
  }

  const effectivePrice =
    product.effectivePrice !== undefined
      ? product.effectivePrice
      : product.sellingPrice;
  const hasDiscount = effectivePrice < product.sellingPrice;
  const savings = product.sellingPrice - effectivePrice;
  const isOutOfStock = product.stockQuantity <= 0;
  const isLowStock =
    product.stockQuantity > 0 && product.stockQuantity <= (product.minStockLevel ?? 5);

  const images = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const activeProductForVisual =
    images.length > 0 ? { ...product, images: [images[selectedImageIdx]] } : product;

  const handleAddToCart = async () => {
    setAdding(true);
    setCartNotice(null);
    try {
      await addItem(product, quantity);
      setCartNotice({
        type: 'success',
        text: `Added ${quantity} × "${product.name}" (${formatPKR(
          effectivePrice * quantity
        )}) to your cart.`,
      });
    } catch (err) {
      setCartNotice({
        type: 'error',
        text:
          err?.response?.data?.message ||
          err.message ||
          'Could not add item to cart.',
      });
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
        <Link to="/" className="hover:text-rk-green">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/products" className="hover:text-rk-green">
          Products
        </Link>
        {product.category && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link
              to={`/products?category=${encodeURIComponent(product.category.slug)}`}
              className="hover:text-rk-green"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-semibold text-slate-800">{product.name}</span>
      </nav>

      {/* Main Card */}
      <div className="mt-5 grid gap-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:grid-cols-12 md:p-8">
        {/* Visual Gallery */}
        <div className="md:col-span-5">
          <ProductVisual product={activeProductForVisual} className="h-80 sm:h-96" />

          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 p-1 transition ${
                    selectedImageIdx === idx
                      ? 'border-rk-green'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <img src={src} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col md:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            {product.category && (
              <Link
                to={`/products?category=${encodeURIComponent(product.category.slug)}`}
                className="rounded-full bg-rk-green-light px-3 py-1 text-xs font-bold text-rk-green"
              >
                {product.category.name}
              </Link>
            )}
            {product.brand && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                {product.brand}
              </span>
            )}
            {hasDiscount && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rk-red px-3 py-1 text-xs font-bold text-white">
                <Tag className="h-3 w-3" />
                Save {formatPKR(savings)}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {product.name}
          </h1>

          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
            <span>
              SKU: <strong className="text-slate-700">{product.sku}</strong>
            </span>
            {product.packSize && (
              <span>
                Size: <strong className="text-slate-700">{product.packSize}</strong>
              </span>
            )}
            <span>
              Unit: <strong className="text-slate-700">{product.unit}</strong>
            </span>
          </div>

          {/* Pricing */}
          <div className="mt-5 flex flex-wrap items-baseline gap-3 border-y border-slate-100 py-4">
            <span className="text-3xl font-extrabold text-rk-green">
              {formatPKR(effectivePrice)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-lg font-medium text-slate-400 line-through">
                  {formatPKR(product.sellingPrice)}
                </span>
                <span className="text-xs font-bold text-rk-red">
                  You save {formatPKR(savings)}
                </span>
              </>
            )}
          </div>

          {/* Availability */}
          <div className="mt-4">
            {isOutOfStock ? (
              <p className="inline-flex items-center gap-1.5 text-sm font-bold text-rk-red">
                <XCircle className="h-4 w-4" />
                Currently Out of Stock
              </p>
            ) : isLowStock ? (
              <p className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-600">
                <Info className="h-4 w-4" />
                Low Stock — Only {product.stockQuantity} left
              </p>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-sm font-bold text-rk-green">
                <CheckCircle2 className="h-4 w-4" />
                In Stock ({product.stockQuantity} available)
              </p>
            )}
          </div>

          {/* Description */}
          {product.description && (
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>
          )}

          {/* Quantity + Add to Cart */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-rk-bg">
              <button
                type="button"
                disabled={isOutOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-11 w-11 items-center justify-center text-slate-700 hover:text-rk-green disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold text-slate-900">
                {quantity}
              </span>
              <button
                type="button"
                disabled={isOutOfStock || quantity >= product.stockQuantity}
                onClick={() =>
                  setQuantity((q) => Math.min(product.stockQuantity, q + 1))
                }
                className="flex h-11 w-11 items-center justify-center text-slate-700 hover:text-rk-green disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={isOutOfStock || adding}
              onClick={handleAddToCart}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rk-orange px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-rk-orange-dark disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <ShoppingCart className="h-4 w-4" />
              {isOutOfStock
                ? 'Out of Stock'
                : adding
                ? 'Adding...'
                : `Add to Cart • ${formatPKR(effectivePrice * quantity)}`}
            </button>
          </div>

          {cartNotice && (
            <div
              className={`mt-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-xs text-slate-800 ${
                cartNotice.type === 'error'
                  ? 'border-red-200 bg-red-50 text-rk-red'
                  : 'border-rk-green/25 bg-rk-green-light'
              }`}
            >
              {cartNotice.type === 'error' ? (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rk-red" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-rk-green" />
              )}
              <div>
                <p className="font-medium">{cartNotice.text}</p>
                {cartNotice.type === 'success' && (
                  <div className="mt-1.5 flex gap-4">
                    <Link
                      to="/cart"
                      className="font-bold text-rk-green hover:underline"
                    >
                      View Cart →
                    </Link>
                    <Link
                      to="/checkout"
                      className="font-bold text-rk-orange-dark hover:underline"
                    >
                      Proceed to Checkout →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Store Promises */}
          <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Banknote className="h-4 w-4 shrink-0 text-rk-green" />
              Cash on Delivery
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Truck className="h-4 w-4 shrink-0 text-rk-green" />
              Fast Local Delivery
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <ShieldCheck className="h-4 w-4 shrink-0 text-rk-green" />
              Verified Store Price
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            Related Products
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetailPage;
