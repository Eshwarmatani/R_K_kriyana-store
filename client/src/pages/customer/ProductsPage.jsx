import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { fetchProducts } from '../../services/api';
import ProductCard, { ProductCardSkeleton } from '../../components/ProductCard';
import { EmptyState, ErrorState } from '../../components/StateFeedback';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc', label: 'Name: A to Z' },
];

const ProductsPage = () => {
  const { categories = [] } = useOutletContext() || {};
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQ = searchParams.get('q') || '';
  const urlCategory = searchParams.get('category') || '';
  const urlSort = searchParams.get('sort') || 'newest';
  const urlMinPrice = searchParams.get('minPrice') || '';
  const urlMaxPrice = searchParams.get('maxPrice') || '';
  const urlInStock = searchParams.get('inStock') === 'true';
  const urlFeatured = searchParams.get('featured') === 'true';
  const urlPage = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(urlQ);
  const [minPriceInput, setMinPriceInput] = useState(urlMinPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(urlMaxPrice);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setSearchInput(urlQ);
    setMinPriceInput(urlMinPrice);
    setMaxPriceInput(urlMaxPrice);
  }, [urlQ, urlMinPrice, urlMaxPrice]);

  const updateParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined || value === false) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    if (resetPage) next.delete('page');
    setSearchParams(next);
  };

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchProducts({
        q: urlQ,
        category: urlCategory,
        sort: urlSort,
        minPrice: urlMinPrice,
        maxPrice: urlMaxPrice,
        inStock: urlInStock ? 'true' : '',
        featured: urlFeatured ? 'true' : '',
        page: urlPage,
        limit: 12,
      });
      setProducts(result.products);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        err?.response?.data?.message || err.message || 'Failed to load products.'
      );
    } finally {
      setLoading(false);
    }
  }, [urlQ, urlCategory, urlSort, urlMinPrice, urlMaxPrice, urlInStock, urlFeatured, urlPage]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParams({ q: searchInput.trim() });
  };

  const handlePriceApply = (e) => {
    e.preventDefault();
    updateParams({
      minPrice: minPriceInput.trim(),
      maxPrice: maxPriceInput.trim(),
    });
    setMobileFiltersOpen(false);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchParams({});
  };

  const activeCategoryObj = categories.find((c) => c.slug === urlCategory);
  const hasFilters = Boolean(
    urlQ || urlCategory || urlMinPrice || urlMaxPrice || urlInStock || urlFeatured
  );

  const FilterPanel = (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
          Filters
        </h2>
        {hasFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-bold text-rk-red hover:underline"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Category
        </h3>
        <div className="mt-2.5 space-y-1">
          <button
            type="button"
            onClick={() => {
              updateParams({ category: '' });
              setMobileFiltersOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
              !urlCategory
                ? 'bg-rk-green text-white'
                : 'text-slate-700 hover:bg-rk-green-light hover:text-rk-green'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => {
                updateParams({ category: cat.slug });
                setMobileFiltersOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                urlCategory === cat.slug
                  ? 'bg-rk-green text-white'
                  : 'text-slate-700 hover:bg-rk-green-light hover:text-rk-green'
              }`}
            >
              <span className="truncate">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range Filter */}
      <form onSubmit={handlePriceApply} className="border-t border-slate-100 pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Price Range (PKR)
        </h3>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min Rs."
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-rk-bg px-3 py-2 text-xs focus:border-rk-green focus:bg-white focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Max Rs."
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-rk-bg px-3 py-2 text-xs focus:border-rk-green focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="mt-2.5 w-full rounded-xl bg-rk-green-light py-2 text-xs font-bold text-rk-green transition hover:bg-rk-green hover:text-white"
        >
          Apply Price Filter
        </button>
      </form>

      {/* Availability Toggle */}
      <div className="space-y-2.5 border-t border-slate-100 pt-5">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={urlInStock}
            onChange={(e) => updateParams({ inStock: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-rk-green focus:ring-rk-green"
          />
          In stock only
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={urlFeatured}
            onChange={(e) => updateParams({ featured: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-rk-green focus:ring-rk-green"
          />
          Featured items only
        </label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-rk-orange">
            RK MART Catalog
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {activeCategoryObj ? activeCategoryObj.name : urlQ ? `Search: "${urlQ}"` : 'All Products'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {loading
              ? 'Loading products...'
              : `${pagination.total} product${pagination.total === 1 ? '' : 's'} available`}
          </p>
        </div>

        {/* Search + Sort Bar */}
        <div className="flex w-full flex-wrap items-center gap-2.5 md:w-auto">
          <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Filter by name, brand, SKU..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-rk-green focus:outline-none"
            />
          </form>

          <select
            value={urlSort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            aria-label="Sort products"
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-rk-green focus:outline-none sm:flex-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>
      </div>

      {/* Active Filter Chips */}
      {hasFilters && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {urlQ && (
            <button
              type="button"
              onClick={() => updateParams({ q: '' })}
              className="inline-flex items-center gap-1 rounded-full bg-rk-green-light px-3 py-1 text-xs font-semibold text-rk-green"
            >
              Query: {urlQ} <X className="h-3 w-3" />
            </button>
          )}
          {activeCategoryObj && (
            <button
              type="button"
              onClick={() => updateParams({ category: '' })}
              className="inline-flex items-center gap-1 rounded-full bg-rk-green-light px-3 py-1 text-xs font-semibold text-rk-green"
            >
              {activeCategoryObj.name} <X className="h-3 w-3" />
            </button>
          )}
          {(urlMinPrice || urlMaxPrice) && (
            <button
              type="button"
              onClick={() => updateParams({ minPrice: '', maxPrice: '' })}
              className="inline-flex items-center gap-1 rounded-full bg-rk-orange-light px-3 py-1 text-xs font-semibold text-rk-orange-dark"
            >
              Rs. {urlMinPrice || '0'} – {urlMaxPrice || 'Any'} <X className="h-3 w-3" />
            </button>
          )}
          {urlInStock && (
            <button
              type="button"
              onClick={() => updateParams({ inStock: false })}
              className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
            >
              In Stock Only <X className="h-3 w-3" />
            </button>
          )}
          {urlFeatured && (
            <button
              type="button"
              onClick={() => updateParams({ featured: false })}
              className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
            >
              Featured <X className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {/* Main Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:col-span-3 lg:block">{FilterPanel}</aside>

        {/* Mobile Filters */}
        {mobileFiltersOpen && (
          <div className="lg:hidden">{FilterPanel}</div>
        )}

        {/* Product Results */}
        <div className="lg:col-span-9">
          {error ? (
            <ErrorState message={error} onRetry={loadProducts} />
          ) : loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try clearing your filters or searching for a different product name."
              actionLabel={hasFilters ? 'Reset All Filters' : undefined}
              onAction={hasFilters ? clearAllFilters : undefined}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={urlPage <= 1}
                    onClick={() => updateParams({ page: urlPage - 1 }, false)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-rk-green disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>
                  <span className="px-3 text-xs font-semibold text-slate-600">
                    Page {pagination.page} of {pagination.pages}
                  </span>
                  <button
                    type="button"
                    disabled={urlPage >= pagination.pages}
                    onClick={() => updateParams({ page: urlPage + 1 }, false)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-rk-green disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
