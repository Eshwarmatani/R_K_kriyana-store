import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  CreditCard,
  History,
  Keyboard,
  LayoutDashboard,
  Loader2,
  LogOut,
  Minus,
  Plus,
  RefreshCw,
  ScanBarcode,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import Logo from '../../components/Logo';
import { ProductVisual } from '../../components/CategoryVisual';
import { useAuth } from '../../context/AuthContext';
import {
  createPOSSaleApi,
  fetchCategories,
  fetchPOSConfig,
  fetchPOSSalesApi,
  fetchProducts,
  lookupProductByBarcode,
} from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';
import POSReceiptModal from './POSReceiptModal';
import POSHistoryModal from './POSHistoryModal';
import POSConfigModal from './POSConfigModal';

const getEffectiveUnitPrice = (product) => {
  if (product.effectivePrice !== undefined) return Number(product.effectivePrice) || 0;
  const base = Number(product.sellingPrice) || 0;
  const val = Number(product.discountValue) || 0;
  if (product.discountType === 'percentage' && val > 0) {
    return Math.max(0, Math.round(base * (1 - Math.min(val, 100) / 100)));
  }
  if (product.discountType === 'fixed' && val > 0) {
    return Math.max(0, Math.round(base - val));
  }
  return Math.round(base);
};

const POSPage = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  // Refs for keyboard-first cashier flow
  const barcodeInputRef = useRef(null);
  const searchInputRef = useRef(null);
  const cashInputRef = useRef(null);

  // Catalog & Config
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [posConfig, setPosConfig] = useState({
    taxRate: 0,
    cashierMaxDiscountPercent: 10,
    currency: 'PKR',
    paymentMethods: [
      { id: 'cash', label: 'Cash (PKR)', enabled: true, configured: true },
      { id: 'jazzcash', label: 'JazzCash Merchant', enabled: false, configured: false },
      { id: 'easypaisa', label: 'Easypaisa Merchant', enabled: false, configured: false },
      { id: 'card', label: 'Bank Card / POS Terminal', enabled: false, configured: false },
    ],
  });
  const [todaySummary, setTodaySummary] = useState({ salesCount: 0, totalRevenue: 0 });
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Filters & Scanner
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scanningBarcode, setScanningBarcode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);

  // POS Cart & Billing
  const [cart, setCart] = useState([]);
  const [discountInput, setDiscountInput] = useState('0');
  const [managerEmail, setManagerEmail] = useState('');
  const [managerPassword, setManagerPassword] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountReceivedInput, setAmountReceivedInput] = useState('');
  const [notes, setNotes] = useState('');
  const [submittingSale, setSubmittingSale] = useState(false);

  // Feedback & Modals
  const [toast, setToast] = useState({ type: '', text: '' });
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast.text) return undefined;
    const t = setTimeout(() => setToast({ type: '', text: '' }), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const loadPOSData = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [prodRes, catList, cfg, salesRes] = await Promise.all([
        fetchProducts({ limit: 100, sort: 'popular' }),
        fetchCategories(),
        fetchPOSConfig(),
        fetchPOSSalesApi({ today: 'true', limit: 1 }),
      ]);
      setProducts(prodRes.products || []);
      setCategories(catList || []);
      if (cfg) setPosConfig(cfg);
      if (salesRes?.todaySummary) setTodaySummary(salesRes.todaySummary);
    } catch (err) {
      showToast(
        'error',
        err?.response?.data?.message || 'Failed to load POS catalog & settings.'
      );
    } finally {
      setLoadingCatalog(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadPOSData();
  }, [loadPOSData]);

  // Focus barcode input on mount when no modal is open
  useEffect(() => {
    if (!activeReceipt && !historyOpen && !configOpen) {
      barcodeInputRef.current?.focus();
    }
  }, [activeReceipt, historyOpen, configOpen]);

  // Filtered product grid
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory && p.category?._id !== selectedCategory && p.category?.slug !== selectedCategory) {
        return false;
      }
      if (inStockOnly && p.stockQuantity <= 0) return false;
      if (!q) return true;
      return (
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.barcode?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory, inStockOnly]);

  // Cart manipulation
  const addProductToCart = useCallback(
    (product) => {
      if (!product) return;
      if (product.stockQuantity <= 0) {
        showToast('error', `"${product.name}" is out of stock.`);
        return;
      }

      setCart((prev) => {
        const existing = prev.find((item) => item.product._id === product._id);
        if (existing) {
          if (existing.quantity >= product.stockQuantity) {
            showToast(
              'error',
              `Max stock reached for "${product.name}" (${product.stockQuantity} available).`
            );
            return prev;
          }
          showToast('success', `${product.name} × ${existing.quantity + 1}`);
          return prev.map((item) =>
            item.product._id === product._id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        }
        showToast('success', `Added "${product.name}" to POS cart.`);
        return [...prev, { product, quantity: 1 }];
      });
    },
    [showToast]
  );

  const updateCartQuantity = (productId, nextQty) => {
    const qty = Math.floor(Number(nextQty));
    if (!Number.isFinite(qty) || qty <= 0) {
      setCart((prev) => prev.filter((item) => item.product._id !== productId));
      return;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (item.product._id !== productId) return item;
        const max = item.product.stockQuantity;
        if (qty > max) {
          showToast('error', `Only ${max} unit(s) available for "${item.product.name}".`);
          return { ...item, quantity: max };
        }
        return { ...item, quantity: qty };
      })
    );
  };

  const removeCartItem = (productId) => {
    setCart((prev) => prev.filter((item) => item.product._id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountInput('0');
    setAmountReceivedInput('');
    setManagerEmail('');
    setManagerPassword('');
    setNotes('');
    barcodeInputRef.current?.focus();
  };

  // Barcode scan handler (USB barcode scanners emit characters + Enter)
  const handleBarcodeSubmit = async (e) => {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code || scanningBarcode) return;

    // Fast in-memory match first for instant POS response
    const localMatch = products.find(
      (p) => p.barcode === code || p.sku?.toUpperCase() === code.toUpperCase()
    );
    if (localMatch) {
      addProductToCart(localMatch);
      setBarcodeInput('');
      barcodeInputRef.current?.focus();
      return;
    }

    // Fallback to dedicated barcode lookup API
    setScanningBarcode(true);
    try {
      const product = await lookupProductByBarcode(code);
      // Merge into loaded catalog if not already listed
      setProducts((prev) =>
        prev.some((p) => p._id === product._id) ? prev : [product, ...prev]
      );
      addProductToCart(product);
      setBarcodeInput('');
    } catch (err) {
      showToast(
        'error',
        err?.response?.data?.message || `No active product found for barcode "${code}".`
      );
    } finally {
      setScanningBarcode(false);
      barcodeInputRef.current?.focus();
    }
  };

  // Pricing totals (mirrors server posController calculation)
  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const unitPrice = getEffectiveUnitPrice(item.product);
      return sum + unitPrice * item.quantity;
    }, 0);
  }, [cart]);

  const parsedDiscount = Math.min(
    subtotal,
    Math.max(0, Math.round(Number(discountInput) || 0))
  );
  const taxableBase = subtotal - parsedDiscount;
  const taxRate = Number(posConfig.taxRate) || 0;
  const taxAmount = Math.round((taxableBase * taxRate) / 100);
  const finalTotal = taxableBase + taxAmount;

  const maxCashierDiscount = Math.round(
    (subtotal * (Number(posConfig.cashierMaxDiscountPercent) || 0)) / 100
  );
  const needsManagerOverride =
    user?.role === 'cashier' &&
    parsedDiscount > 0 &&
    parsedDiscount > maxCashierDiscount;

  const parsedReceived = Number(amountReceivedInput);
  const hasValidReceived =
    amountReceivedInput !== '' &&
    Number.isFinite(parsedReceived) &&
    parsedReceived >= finalTotal;
  const changeAmount = hasValidReceived ? Math.round(parsedReceived) - finalTotal : 0;
  const shortfallAmount =
    amountReceivedInput !== '' && Number.isFinite(parsedReceived) && parsedReceived < finalTotal
      ? finalTotal - Math.round(parsedReceived)
      : 0;

  const canCompleteSale =
    cart.length > 0 &&
    !submittingSale &&
    paymentMethod === 'cash' &&
    hasValidReceived &&
    (!needsManagerOverride || (managerEmail.trim() && managerPassword));

  const handleCompleteSale = useCallback(
    async (e) => {
      if (e) e.preventDefault();
      if (cart.length === 0) {
        showToast('error', 'Add at least one item to the POS cart.');
        return;
      }
      if (paymentMethod !== 'cash') {
        showToast(
          'error',
          'Selected payment method requires merchant/terminal credentials. Use Cash (PKR).'
        );
        return;
      }
      if (!hasValidReceived) {
        showToast('error', `Amount received must be at least ${formatPKR(finalTotal)}.`);
        cashInputRef.current?.focus();
        return;
      }
      if (needsManagerOverride && (!managerEmail.trim() || !managerPassword)) {
        showToast(
          'error',
          'Discount exceeds cashier limit. Enter Manager or Admin approval credentials.'
        );
        return;
      }

      setSubmittingSale(true);
      try {
        const payload = {
          items: cart.map((item) => ({
            productId: item.product._id,
            quantity: item.quantity,
          })),
          discountAmount: parsedDiscount,
          paymentMethod,
          amountReceived: Math.round(parsedReceived),
          notes: notes.trim(),
        };
        if (needsManagerOverride) {
          payload.managerApproval = {
            email: managerEmail.trim(),
            password: managerPassword,
          };
        }

        const res = await createPOSSaleApi(payload);
        setActiveReceipt(res.sale);
        clearCart();
        await loadPOSData();
        showToast('success', res.message || 'POS sale completed!');
      } catch (err) {
        showToast(
          'error',
          err?.response?.data?.message || 'Failed to complete POS sale.'
        );
      } finally {
        setSubmittingSale(false);
      }
    },
    [
      cart,
      paymentMethod,
      hasValidReceived,
      finalTotal,
      needsManagerOverride,
      managerEmail,
      managerPassword,
      parsedDiscount,
      parsedReceived,
      notes,
      loadPOSData,
      showToast,
    ]
  );

  // Global keyboard shortcuts (F2, F4, F8, F9, Esc)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setHistoryOpen(false);
        setConfigOpen(false);
        setActiveReceipt(null);
        return;
      }
      if (activeReceipt || historyOpen || configOpen) return;

      if (e.key === 'F2') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
        barcodeInputRef.current?.select();
      } else if (e.key === 'F4') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === 'F8') {
        e.preventDefault();
        cashInputRef.current?.focus();
        cashInputRef.current?.select();
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (canCompleteSale) handleCompleteSale();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeReceipt, historyOpen, configOpen, canCompleteSale, handleCompleteSale]);

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  const totalCartUnits = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="flex min-h-screen flex-col bg-rk-bg">
      {/* Top POS Bar (hidden when printing receipt) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-[#0B2216] text-white shadow-sm print:hidden">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/pos">
              <Logo inverted size="sm" showTagline={false} />
            </Link>
            <span className="rounded-full bg-rk-orange px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
              Physical POS
            </span>
            <div className="hidden items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-slate-200 xl:flex">
              <Keyboard className="h-3.5 w-3.5 text-rk-orange" />
              <span>F2 Barcode • F4 Search • F8 Cash • F9 Pay</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Shift Summary */}
            <div className="hidden rounded-xl bg-white/10 px-3 py-1.5 text-xs sm:block">
              <span className="text-slate-300">Today: </span>
              <strong className="text-white">{todaySummary.salesCount} sales</strong>
              <span className="mx-1.5 text-slate-400">|</span>
              <strong className="text-rk-orange">{formatPKR(todaySummary.totalRevenue)}</strong>
            </div>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <History className="h-3.5 w-3.5 text-rk-orange" />
              Sales &amp; Returns
            </button>

            <button
              type="button"
              onClick={() => setConfigOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Settings className="h-3.5 w-3.5 text-rk-orange" />
              Tax ({taxRate}%)
            </button>

            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Admin</span>
              </Link>
            )}

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
            >
              <Store className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Storefront</span>
            </Link>

            <div className="hidden border-l border-white/15 pl-2.5 text-right sm:block">
              <p className="text-xs font-bold leading-tight text-white">{user?.name}</p>
              <p className="text-[10px] uppercase text-rk-orange">{user?.role}</p>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 rounded-xl bg-red-500/20 px-2.5 py-1.5 text-xs font-semibold text-red-200 transition hover:bg-rk-red hover:text-white"
              title="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Live Toast Feedback */}
      {toast.text && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 print:hidden">
          <div
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold shadow-lg ${
              toast.type === 'error'
                ? 'bg-rk-red text-white'
                : 'bg-rk-green text-white'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* Main Two-Column POS Terminal Workspace */}
      <main className="mx-auto grid w-full max-w-[1600px] flex-1 gap-4 p-3 sm:p-4 lg:grid-cols-[1.45fr_1fr] print:hidden">
        {/* LEFT: Barcode Scanner, Search & Product Grid */}
        <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4">
          {/* Barcode Scanner Bar */}
          <form
            onSubmit={handleBarcodeSubmit}
            className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-rk-green/30 bg-rk-green-light/40 p-2.5"
          >
            <div className="flex items-center gap-2 pl-1 text-rk-green-dark">
              <ScanBarcode className="h-5 w-5 shrink-0" />
              <span className="hidden text-xs font-extrabold uppercase tracking-wider sm:inline">
                Scan Barcode (F2)
              </span>
            </div>
            <input
              ref={barcodeInputRef}
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Scan USB barcode or type SKU / barcode and press Enter..."
              className="min-w-[180px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-rk-green focus:outline-none focus:ring-2 focus:ring-rk-green/20"
            />
            <button
              type="submit"
              disabled={scanningBarcode}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rk-green px-4 py-2 text-xs font-bold text-white transition hover:bg-rk-green-dark disabled:opacity-60"
            >
              {scanningBarcode && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Scan / Add
            </button>
          </form>

          {/* Search & Category Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by name, brand, SKU, barcode (F4)..."
                className="w-full rounded-xl border border-slate-200 bg-rk-bg py-2 pl-9 pr-8 text-sm text-slate-900 focus:border-rk-green focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-rk-green"
              />
              In Stock Only
            </label>

            <button
              type="button"
              onClick={loadPOSData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingCatalog ? 'animate-spin' : ''}`} />
              Sync Stock
            </button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('')}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold transition ${
                selectedCategory === ''
                  ? 'bg-rk-green text-white'
                  : 'bg-rk-bg text-slate-600 hover:bg-slate-200'
              }`}
            >
              All ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => setSelectedCategory(cat._id)}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold transition ${
                  selectedCategory === cat._id
                    ? 'bg-rk-green text-white'
                    : 'bg-rk-bg text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Product Grid */}
          <div className="flex-1 overflow-y-auto pr-1 lg:max-h-[calc(100vh-270px)]">
            {loadingCatalog ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-7 w-7 animate-spin text-rk-green" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-16 text-center">
                <ShoppingBag className="h-9 w-9 text-slate-300" />
                <p className="mt-2 text-sm font-bold text-slate-700">No matching products</p>
                <p className="text-xs text-slate-500">
                  Adjust your search query or category filter.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.map((product) => {
                  const unitPrice = getEffectiveUnitPrice(product);
                  const hasDiscount = unitPrice < product.sellingPrice;
                  const outOfStock = product.stockQuantity <= 0;
                  const lowStock =
                    product.stockQuantity > 0 &&
                    product.stockQuantity <= (product.minStockLevel ?? 5);
                  const inCartQty =
                    cart.find((c) => c.product._id === product._id)?.quantity || 0;

                  return (
                    <button
                      key={product._id}
                      type="button"
                      disabled={outOfStock}
                      onClick={() => addProductToCart(product)}
                      className={`group relative flex flex-col rounded-xl border p-2.5 text-left transition ${
                        outOfStock
                          ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-55'
                          : inCartQty > 0
                          ? 'border-rk-green bg-rk-green-light/25 shadow-xs hover:shadow-md'
                          : 'border-slate-200 bg-white hover:border-rk-green hover:shadow-sm'
                      }`}
                    >
                      <div className="relative">
                        <ProductVisual product={product} className="h-24" />
                        {inCartQty > 0 && (
                          <span className="absolute right-1.5 top-1.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-rk-orange px-1.5 text-xs font-extrabold text-white shadow">
                            {inCartQty}
                          </span>
                        )}
                        <span
                          className={`absolute bottom-1.5 left-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            outOfStock
                              ? 'bg-red-100 text-rk-red'
                              : lowStock
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-white/95 text-slate-700'
                          }`}
                        >
                          {outOfStock ? 'Out of stock' : `${product.stockQuantity} left`}
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 text-xs font-bold leading-snug text-slate-900">
                        {product.name}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                        {product.sku}
                        {product.barcode ? ` • ${product.barcode}` : ''}
                      </p>

                      <div className="mt-auto flex items-baseline justify-between gap-1 pt-2">
                        <div>
                          <span className="text-sm font-extrabold text-rk-green">
                            {formatPKR(unitPrice)}
                          </span>
                          {hasDiscount && (
                            <span className="ml-1 text-[10px] text-slate-400 line-through">
                              {formatPKR(product.sellingPrice)}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-semibold text-slate-400">
                          /{product.packSize || product.unit}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: Active POS Cart, Discount, Tax, Cash & Checkout */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs lg:max-h-[calc(100vh-92px)]">
          {/* Cart Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div>
              <h1 className="text-base font-extrabold text-slate-900">
                Current Bill ({totalCartUnits} {totalCartUnits === 1 ? 'item' : 'items'})
              </h1>
              <p className="text-[11px] text-slate-500">
                Cashier: <strong>{user?.name}</strong> • Currency: PKR
              </p>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-bold text-rk-red hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 px-4 py-2">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <ScanBarcode className="h-10 w-10 text-slate-300" />
                <p className="mt-2 text-sm font-bold text-slate-700">Cart is empty</p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Scan a product barcode or click any item on the left to start billing.
                </p>
              </div>
            ) : (
              cart.map(({ product, quantity }) => {
                const unitPrice = getEffectiveUnitPrice(product);
                const lineTotal = unitPrice * quantity;
                return (
                  <div key={product._id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatPKR(unitPrice)} × {quantity} •{' '}
                        <span className="font-mono">{product.sku}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product._id, quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        max={product.stockQuantity}
                        value={quantity}
                        onChange={(e) => updateCartQuantity(product._id, e.target.value)}
                        className="w-12 rounded-lg border border-slate-200 py-1 text-center text-xs font-bold text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product._id, quantity + 1)}
                        disabled={quantity >= product.stockQuantity}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="w-20 text-right">
                      <p className="text-xs font-extrabold text-rk-green">
                        {formatPKR(lineTotal)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeCartItem(product._id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-rk-red"
                      aria-label="Remove item"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Billing & Payment Footer */}
          <form
            onSubmit={handleCompleteSale}
            className="space-y-3 border-t border-slate-200 bg-slate-50/80 p-4"
          >
            {/* Subtotal, Discount, Tax, Total */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-bold text-slate-900">{formatPKR(subtotal)}</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-600">Discount (Rs.)</span>
                  {subtotal > 0 && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setDiscountInput(String(Math.round(subtotal * 0.05)))
                        }
                        className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-300"
                      >
                        5%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDiscountInput(String(Math.round(subtotal * 0.1)))
                        }
                        className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-300"
                      >
                        10%
                      </button>
                    </div>
                  )}
                </div>
                <input
                  type="number"
                  min="0"
                  max={subtotal}
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right text-xs font-bold text-rk-orange-dark focus:border-rk-green focus:outline-none"
                />
              </div>

              {/* Manager Override Prompt if Cashier exceeds limit */}
              {needsManagerOverride && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5">
                  <p className="flex items-center gap-1 text-[11px] font-bold text-amber-900">
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-700" />
                    Manager/Admin Approval Required (Cashier limit:{' '}
                    {posConfig.cashierMaxDiscountPercent}% / {formatPKR(maxCashierDiscount)})
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input
                      type="email"
                      value={managerEmail}
                      onChange={(e) => setManagerEmail(e.target.value)}
                      placeholder="Manager email"
                      className="rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="password"
                      value={managerPassword}
                      onChange={(e) => setManagerPassword(e.target.value)}
                      placeholder="Manager password"
                      className="rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-between text-slate-600">
                <span>Tax ({taxRate}%)</span>
                <span className="font-bold text-slate-900">{formatPKR(taxAmount)}</span>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                <span className="text-sm font-extrabold text-slate-900">Final Total</span>
                <span className="text-xl font-extrabold text-rk-green">
                  {formatPKR(finalTotal)}
                </span>
              </div>
            </div>

            {/* Payment Method Selection */}
            <div>
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Payment Method
              </p>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {(posConfig.paymentMethods || []).map((pm) => {
                  const selected = paymentMethod === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => {
                        if (!pm.configured) {
                          setConfigOpen(true);
                          return;
                        }
                        setPaymentMethod(pm.id);
                      }}
                      title={pm.description}
                      className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-bold transition ${
                        selected
                          ? 'border-rk-green bg-rk-green text-white shadow-xs'
                          : pm.configured
                          ? 'border-slate-200 bg-white text-slate-700 hover:border-rk-green'
                          : 'border-dashed border-slate-300 bg-slate-100 text-slate-400 hover:border-amber-400 hover:text-amber-700'
                      }`}
                    >
                      {pm.id === 'cash' ? (
                        <Banknote className="h-3.5 w-3.5" />
                      ) : (
                        <CreditCard className="h-3.5 w-3.5" />
                      )}
                      <span className="truncate">
                        {pm.id === 'cash'
                          ? 'Cash'
                          : pm.id === 'jazzcash'
                          ? 'JazzCash'
                          : pm.id === 'easypaisa'
                          ? 'Easypaisa'
                          : 'Card'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cash Received & Change */}
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700">
                  Amount Received (F8)
                </label>
                <input
                  ref={cashInputRef}
                  type="number"
                  min="0"
                  value={amountReceivedInput}
                  onChange={(e) => setAmountReceivedInput(e.target.value)}
                  placeholder="Rs. 0"
                  className="w-36 rounded-lg border border-slate-300 px-3 py-1.5 text-right text-sm font-extrabold text-slate-900 focus:border-rk-green focus:outline-none focus:ring-2 focus:ring-rk-green/20"
                />
              </div>

              {/* Quick PKR Denominations */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={finalTotal <= 0}
                  onClick={() => setAmountReceivedInput(String(finalTotal))}
                  className="rounded-lg bg-rk-green-light px-2.5 py-1 text-[11px] font-bold text-rk-green-dark hover:bg-rk-green hover:text-white disabled:opacity-40"
                >
                  Exact
                </button>
                {[500, 1000, 2000, 5000].map((note) => (
                  <button
                    key={note}
                    type="button"
                    onClick={() => setAmountReceivedInput(String(note))}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Rs. {note.toLocaleString('en-PK')}
                  </button>
                ))}
              </div>

              {/* Change / Shortfall Indicator */}
              <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                <span className="font-semibold text-slate-600">
                  {shortfallAmount > 0 ? 'Balance Short' : 'Change to Return'}
                </span>
                {shortfallAmount > 0 ? (
                  <span className="text-sm font-extrabold text-rk-red">
                    -{formatPKR(shortfallAmount)}
                  </span>
                ) : (
                  <span className="text-base font-extrabold text-rk-orange-dark">
                    {formatPKR(changeAmount)}
                  </span>
                )}
              </div>
            </div>

            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional receipt note..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-rk-green focus:outline-none"
            />

            <button
              type="submit"
              disabled={!canCompleteSale}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rk-green py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-rk-green-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submittingSale ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Banknote className="h-4 w-4" />
              )}
              Complete Cash Sale &amp; Print Receipt (F9)
            </button>
          </form>
        </section>
      </main>

      {/* Modals */}
      <POSReceiptModal
        sale={activeReceipt}
        onClose={() => {
          setActiveReceipt(null);
          barcodeInputRef.current?.focus();
        }}
      />

      <POSHistoryModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        userRole={user?.role}
        onViewReceipt={(sale) => {
          setHistoryOpen(false);
          setActiveReceipt(sale);
        }}
        onRefundCompleted={async (res) => {
          showToast('success', res.message || 'POS sale refunded.');
          await loadPOSData();
        }}
      />

      <POSConfigModal
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        config={posConfig}
        userRole={user?.role}
        onConfigUpdated={(nextConfig) => {
          if (nextConfig) setPosConfig(nextConfig);
        }}
      />
    </div>
  );
};

export default POSPage;
