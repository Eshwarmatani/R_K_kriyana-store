import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  Clock,
  Flame,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import { fetchProducts } from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';
import ProductCard, { ProductCardSkeleton } from '../../components/ProductCard';
import { CategoryAvatar } from '../../components/CategoryVisual';
import { EmptyState, ErrorState } from '../../components/StateFeedback';

const ProductShelf = ({
  id,
  eyebrow,
  title,
  viewAllTo,
  products,
  loading,
  error,
  onRetry,
  badgeIcon: BadgeIcon,
  badgeClass = 'text-rk-green',
}) => {
  if (!loading && !error && products.length === 0) return null;

  return (
    <section id={id} className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${badgeClass}`}>
            {BadgeIcon && <BadgeIcon className="h-3.5 w-3.5" />}
            {eyebrow}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {title}
          </h2>
        </div>
        {viewAllTo && (
          <Link
            to={viewAllTo}
            className="inline-flex items-center gap-1 text-sm font-bold text-rk-green transition hover:text-rk-green-dark"
          >
            View All
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      <div className="mt-6">
        {error ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <ProductCardSkeleton key={idx} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

const HomePage = () => {
  const {
    health,
    categories = [],
    categoriesLoading,
    categoriesError,
    refreshCategories,
  } = useOutletContext() || {};
  const [featured, setFeatured] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [specialOffers, setSpecialOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const freeDeliveryAt = health?.store?.freeDeliveryThreshold ?? 3000;
  const deliveryFee = health?.store?.deliveryCharge ?? 150;

  const loadStorefront = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [featRes, bestRes, newRes, allRes] = await Promise.all([
        fetchProducts({ featured: 'true', limit: 8 }),
        fetchProducts({ bestSeller: 'true', sort: 'popular', limit: 4 }),
        fetchProducts({ newArrival: 'true', sort: 'newest', limit: 4 }),
        fetchProducts({ limit: 24, sort: 'newest' }),
      ]);

      setFeatured(featRes.products);
      setBestSellers(bestRes.products);
      setNewArrivals(newRes.products);
      setSpecialOffers(
        allRes.products.filter(
          (p) => (p.effectivePrice ?? p.sellingPrice) < p.sellingPrice
        ).slice(0, 4)
      );
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err.message ||
          'Could not connect to the RK MART catalog API.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStorefront();
  }, [loadStorefront]);

  const allEmpty =
    !loading &&
    !error &&
    featured.length === 0 &&
    bestSellers.length === 0 &&
    newArrivals.length === 0 &&
    specialOffers.length === 0;

  return (
    <div>
      {/* Hero Promotional Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-rk-green via-[#076E3D] to-[#054F2C] text-white">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-rk-orange/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-white/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-rk-orange" />
              EVERYDAY NEEDS, JUST A CLICK AWAY
            </span>

            <h1 className="mt-4 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-[52px]">
              Fresh Groceries &amp;{' '}
              <span className="text-rk-orange">Daily Essentials</span> Delivered
              Fast.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-emerald-50 sm:text-lg">
              Shop Pakistani staples, dairy, snacks, bakery, and household goods
              at honest PKR prices — synced directly with our in-store POS
              inventory.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-rk-orange px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-black/15 transition hover:bg-rk-orange-dark"
              >
                Shop All Products
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#offers"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <Tag className="h-4 w-4 text-rk-orange" />
                Special Offers
              </a>
            </div>
          </div>

          {/* Right Promo Highlight Grid */}
          <div className="grid grid-cols-2 gap-3.5 lg:col-span-5">
            <div className="rounded-2xl border border-white/20 bg-white/12 p-5 backdrop-blur-md">
              <Truck className="h-7 w-7 text-rk-orange" />
              <p className="mt-3 text-lg font-extrabold">
                {formatPKR(freeDeliveryAt)}+
              </p>
              <p className="mt-1 text-xs text-emerald-100">
                Free doorstep delivery threshold ({formatPKR(deliveryFee)} standard)
              </p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/12 p-5 backdrop-blur-md">
              <Banknote className="h-7 w-7 text-rk-orange" />
              <p className="mt-3 text-lg font-extrabold">Cash on Delivery</p>
              <p className="mt-1 text-xs text-emerald-100">
                Pay safely at delivery in PKR across Pakistan
              </p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/12 p-5 backdrop-blur-md">
              <Clock className="h-7 w-7 text-rk-orange" />
              <p className="mt-3 text-lg font-extrabold">8 AM – 12 AM</p>
              <p className="mt-1 text-xs text-emerald-100">
                Open daily for online orders &amp; walk-in store
              </p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/12 p-5 backdrop-blur-md">
              <Package className="h-7 w-7 text-rk-orange" />
              <p className="mt-3 text-lg font-extrabold">Live Stock</p>
              <p className="mt-1 text-xs text-emerald-100">
                Real-time counts powered by MongoDB
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category (Live from API) */}
      <section id="categories" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-rk-orange">
              Departments
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-bold text-rk-green hover:text-rk-green-dark"
          >
            Browse Full Catalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {categoriesLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))
          ) : categoriesError && !error ? (
            <div className="col-span-full">
              <ErrorState message={categoriesError} onRetry={refreshCategories} />
            </div>
          ) : categories.length === 0 && !error ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
              Categories will appear here once added in the Admin panel.
            </div>
          ) : (
            categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/products?category=${encodeURIComponent(cat.slug)}`}
                className="group flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-4 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-rk-green hover:shadow-md"
              >
                <CategoryAvatar slug={cat.slug} size="md" />
                <h3 className="mt-3 text-xs font-bold text-slate-900 group-hover:text-rk-green sm:text-sm">
                  {cat.name}
                </h3>
              </Link>
            ))
          )}
        </div>
      </section>

      {error ? (
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
          <ErrorState
            title="Store Catalog Temporarily Unavailable"
            message={error}
            onRetry={() => {
              loadStorefront();
              if (refreshCategories) refreshCategories();
            }}
          />
        </section>
      ) : (
        <>
          {allEmpty && (
            <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
              <EmptyState
                title="No products in the catalog yet"
                description="Run the development seed script (`npm run seed` in server/) or add products from the Admin Dashboard to populate the storefront."
              />
            </div>
          )}

          {/* Featured Products */}
          <ProductShelf
            id="featured"
            eyebrow="Handpicked Essentials"
            title="Featured Products"
            viewAllTo="/products?featured=true"
            products={featured}
            loading={loading}
            error={null}
            onRetry={loadStorefront}
            badgeIcon={Sparkles}
            badgeClass="text-rk-green"
          />

          {/* Special Offers */}
          <ProductShelf
            id="offers"
            eyebrow="Save More Today"
            title="Special Offers"
            viewAllTo="/products"
            products={specialOffers}
            loading={loading}
            error={null}
            onRetry={loadStorefront}
            badgeIcon={Tag}
            badgeClass="text-rk-red"
          />
        </>
      )}

      {/* Mid Promotional Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-r from-rk-orange to-[#E66D12] p-7 text-white shadow-sm">
            <div>
              <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                Everyday Savings
              </span>
              <h3 className="mt-3 text-2xl font-extrabold">
                Monthly Kiryana Ration Packs
              </h3>
              <p className="mt-1.5 text-sm text-orange-50">
                Stock up on rice, cooking oil, tea, and detergents with free delivery
                above {formatPKR(freeDeliveryAt)}.
              </p>
            </div>
            <Link
              to="/products?category=grocery-staples"
              className="mt-5 inline-flex w-fit items-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-rk-orange-dark transition hover:bg-orange-50"
            >
              Shop Grocery &amp; Staples
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-r from-[#0B3B24] to-rk-green p-7 text-white shadow-sm">
            <div>
              <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                Safe &amp; Transparent
              </span>
              <h3 className="mt-3 text-2xl font-extrabold">
                Cash on Delivery Available
              </h3>
              <p className="mt-1.5 text-sm text-emerald-100">
                Order confidently with server-verified PKR totals. JazzCash and
                Easypaisa integrations are ready for future merchant setup.
              </p>
            </div>
            <Link
              to="/products"
              className="mt-5 inline-flex w-fit items-center gap-1.5 rounded-xl bg-rk-orange px-5 py-2.5 text-xs font-bold text-white transition hover:bg-rk-orange-dark"
            >
              Start Browsing
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Best Sellers & New Arrivals */}
      {!error && (
        <>
          <ProductShelf
            id="best-sellers"
            eyebrow="Customer Favorites"
            title="Best-Selling Products"
            viewAllTo="/products?sort=popular"
            products={bestSellers}
            loading={loading}
            error={null}
            onRetry={loadStorefront}
            badgeIcon={Flame}
            badgeClass="text-rk-orange-dark"
          />

          <ProductShelf
            id="new-arrivals"
            eyebrow="Fresh on the Shelves"
            title="New Arrivals"
            viewAllTo="/products?sort=newest"
            products={newArrivals}
            loading={loading}
            error={null}
            onRetry={loadStorefront}
            badgeIcon={Package}
            badgeClass="text-rk-green"
          />
        </>
      )}

      {/* Store Information Section */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-2 lg:grid-cols-4 sm:p-8">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rk-green-light text-rk-green">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Neighborhood Store</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Main Commercial Market, Pakistan
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rk-green-light text-rk-green">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Store Hours</h3>
              <p className="mt-0.5 text-xs text-slate-500">Daily 8:00 AM – 12:00 AM</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rk-green-light text-rk-green">
              <Phone className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Customer Helpline</h3>
              <p className="mt-0.5 text-xs text-slate-500">+92 300 0000000</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rk-green-light text-rk-green">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Verified Inventory</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Synced online store &amp; counter POS
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
