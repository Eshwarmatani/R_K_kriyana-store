import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Boxes,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  Loader2,
  PackageX,
  RefreshCw,
  Search,
  SlidersHorizontal,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  adjustInventoryStock,
  fetchInventoryOverview,
  fetchStockMovements,
} from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';
import { ErrorState } from '../../components/StateFeedback';

const MOVEMENT_TYPES = [
  { value: 'stock_in', label: 'Stock In (+)', sign: 'positive' },
  { value: 'stock_out', label: 'Stock Out (-)', sign: 'negative' },
  { value: 'return_restock', label: 'Return Restock (+)', sign: 'positive' },
  { value: 'damage', label: 'Damage Write-Off (-)', sign: 'negative' },
  { value: 'expiry_writeoff', label: 'Expiry Write-Off (-)', sign: 'negative' },
  { value: 'adjustment', label: 'Manual Adjustment (+/-)', sign: 'any' },
];

const MOVEMENT_BADGE = {
  stock_in: 'bg-emerald-100 text-rk-green-dark',
  purchase_receive: 'bg-emerald-100 text-rk-green-dark',
  return_restock: 'bg-teal-100 text-teal-800',
  stock_out: 'bg-orange-100 text-rk-orange-dark',
  sale_online: 'bg-blue-100 text-blue-800',
  sale_pos: 'bg-indigo-100 text-indigo-800',
  damage: 'bg-red-100 text-rk-red',
  expiry_writeoff: 'bg-red-100 text-rk-red',
  adjustment: 'bg-slate-200 text-slate-800',
};

const getExpiryBadge = (expiryDate) => {
  if (!expiryDate) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDate);
  const diffDays = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { label: `Expired (${Math.abs(diffDays)}d ago)`, cls: 'bg-red-100 text-rk-red' };
  }
  if (diffDays <= 7) {
    return { label: `Expires in ${diffDays}d`, cls: 'bg-red-100 text-rk-red' };
  }
  if (diffDays <= 30) {
    return { label: `Expires in ${diffDays}d`, cls: 'bg-amber-100 text-amber-800' };
  }
  return { label: exp.toLocaleDateString('en-PK'), cls: 'bg-slate-100 text-slate-600' };
};

const AdminInventoryPage = () => {
  const [activeTab, setActiveTab] = useState('stock');
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Filters
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all'); // all | low | out | expiring
  const [expiringDays, setExpiringDays] = useState(30);

  // Movements
  const [movements, setMovements] = useState([]);
  const [movementType, setMovementType] = useState('');
  const [movementPage, setMovementPage] = useState(1);
  const [movementPagination, setMovementPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [movementsLoading, setMovementsLoading] = useState(false);

  // Adjust Modal
  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    type: 'stock_in',
    quantity: 1,
    reason: '',
    unitCost: '',
    batchNumber: '',
    expiryDate: '',
  });
  const [adjusting, setAdjusting] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (stockFilter === 'low') params.alert = 'low';
      if (stockFilter === 'out') params.alert = 'out';
      if (stockFilter === 'expiring' || activeTab === 'alerts') {
        if (stockFilter === 'expiring') params.expiringDays = expiringDays;
      }
      const data = await fetchInventoryOverview(params);
      setSummary(data.summary);
      setItems(data.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  }, [stockFilter, expiringDays, activeTab]);

  const loadMovements = useCallback(async () => {
    setMovementsLoading(true);
    try {
      const data = await fetchStockMovements({
        type: movementType,
        page: movementPage,
        limit: 20,
      });
      setMovements(data.movements || []);
      setMovementPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to load stock movement history.',
      });
    } finally {
      setMovementsLoading(false);
    }
  }, [movementType, movementPage]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (activeTab === 'movements') {
      loadMovements();
    }
  }, [activeTab, loadMovements]);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(({ product }) => {
      return (
        product.name?.toLowerCase().includes(q) ||
        product.sku?.toLowerCase().includes(q) ||
        product.barcode?.toLowerCase().includes(q)
      );
    });
  }, [items, search]);

  const alertItems = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + Number(expiringDays || 30));
    return items.filter(({ product }) => {
      const lowOrOut = product.stockQuantity <= product.minStockLevel;
      const expiring = product.expiryDate && new Date(product.expiryDate) <= cutoff;
      return lowOrOut || expiring;
    });
  }, [items, expiringDays]);

  const openAdjust = (product, defaultType = 'stock_in') => {
    setAdjustModal(product);
    setAdjustForm({
      type: defaultType,
      quantity: defaultType === 'adjustment' ? 0 : 1,
      reason: '',
      unitCost: product.purchasePrice ?? '',
      batchNumber: '',
      expiryDate: product.expiryDate ? product.expiryDate.slice(0, 10) : '',
    });
    setMsg({ type: '', text: '' });
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustModal) return;

    const rawQty = Number(adjustForm.quantity);
    if (!Number.isFinite(rawQty) || rawQty === 0) {
      setMsg({ type: 'error', text: 'Quantity must be a non-zero integer.' });
      return;
    }

    setAdjusting(true);
    setMsg({ type: '', text: '' });
    try {
      await adjustInventoryStock({
        productId: adjustModal._id,
        type: adjustForm.type,
        quantityDelta: Math.trunc(rawQty),
        reason: adjustForm.reason.trim(),
        unitCost: adjustForm.unitCost !== '' ? Number(adjustForm.unitCost) : undefined,
        batchNumber: adjustForm.batchNumber.trim() || undefined,
        expiryDate: adjustForm.expiryDate || undefined,
      });
      setMsg({
        type: 'success',
        text: `Stock updated for "${adjustModal.name}" and logged in movement history.`,
      });
      setAdjustModal(null);
      await loadOverview();
      if (activeTab === 'movements') {
        await loadMovements();
      }
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Stock adjustment failed.',
      });
    } finally {
      setAdjusting(false);
    }
  };

  const exportCsv = () => {
    const headers = [
      'Product',
      'SKU',
      'Category',
      'Stock Qty',
      'Min Stock Level',
      'Unit',
      'Cost Price (PKR)',
      'Selling Price (PKR)',
      'Cost Value (PKR)',
      'Expiry Date',
    ];
    const rows = visibleItems.map(({ product }) => [
      `"${String(product.name || '').replace(/"/g, '""')}"`,
      product.sku,
      `"${String(product.category?.name || '').replace(/"/g, '""')}"`,
      product.stockQuantity,
      product.minStockLevel,
      product.unit,
      product.purchasePrice || 0,
      product.sellingPrice || 0,
      (product.stockQuantity || 0) * (product.purchasePrice || 0),
      product.expiryDate ? product.expiryDate.slice(0, 10) : '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rkmart-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Inventory Management
          </h1>
          <p className="text-sm text-slate-500">
            Track live stock, low-stock &amp; expiry alerts, valuation, and audited movements.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-rk-green hover:text-rk-green"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              loadOverview();
              if (activeTab === 'movements') loadMovements();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rk-green px-3.5 py-2 text-xs font-bold text-white hover:bg-rk-green-dark"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {msg.text && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            msg.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-rk-green-dark'
              : 'border-red-200 bg-red-50 text-rk-red'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Summary KPIs */}
      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[
            { label: 'Total Units', value: summary.totalUnits.toLocaleString('en-PK'), icon: Boxes, cls: 'bg-rk-green-light text-rk-green' },
            { label: 'Low Stock', value: summary.lowStockCount, icon: AlertTriangle, cls: summary.lowStockCount > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-rk-green' },
            { label: 'Out of Stock', value: summary.outOfStockCount, icon: PackageX, cls: summary.outOfStockCount > 0 ? 'bg-red-100 text-rk-red' : 'bg-emerald-50 text-rk-green' },
            { label: 'Cost Valuation', value: formatPKR(summary.totalCostValuation), icon: TrendingUp, cls: 'bg-blue-50 text-blue-700' },
            { label: 'Retail Valuation', value: formatPKR(summary.totalRetailValuation), icon: TrendingUp, cls: 'bg-rk-orange-light text-rk-orange-dark' },
          ].map((card) => (
            <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-500">{card.label}</p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900">{card.value}</p>
                </div>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.cls}`}>
                  <card.icon className="h-4 w-4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'stock', label: 'Current Stock', icon: Boxes },
          { id: 'alerts', label: 'Low-Stock & Expiry Alerts', icon: CalendarClock },
          { id: 'movements', label: 'Movement History', icon: History },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === tab.id
                ? 'bg-rk-green text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:border-rk-green'
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadOverview} />
      ) : activeTab === 'stock' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product, SKU, or barcode..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-rk-green focus:outline-none"
              />
            </div>
            {[
              { id: 'all', label: 'All' },
              { id: 'low', label: 'Low Stock' },
              { id: 'out', label: 'Out of Stock' },
              { id: 'expiring', label: `Expiring (${expiringDays}d)` },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setStockFilter(chip.id)}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                  stockFilter === chip.id
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
              </div>
            ) : visibleItems.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No inventory records match this filter.
              </p>
            ) : (
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3 text-center">On Hand</th>
                    <th className="px-4 py-3 text-center">Min Level</th>
                    <th className="px-4 py-3">Expiry / Batch</th>
                    <th className="px-4 py-3 text-right">Cost Value</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleItems.map(({ product, inventory }) => {
                    const expBadge = getExpiryBadge(product.expiryDate || inventory?.expiryDate);
                    const isOut = product.stockQuantity === 0;
                    const isLow = product.stockQuantity > 0 && product.stockQuantity <= product.minStockLevel;
                    return (
                      <tr key={product._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{product.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {product.category?.name || 'General'} • {product.unit}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{product.sku}</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              isOut
                                ? 'bg-red-100 text-rk-red'
                                : isLow
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-rk-green-dark'
                            }`}
                          >
                            {product.stockQuantity}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center text-xs text-slate-600">
                          {product.minStockLevel}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {expBadge ? (
                            <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${expBadge.cls}`}>
                              {expBadge.label}
                            </span>
                          ) : (
                            <span className="text-slate-400">No expiry</span>
                          )}
                          {inventory?.batchNumber && (
                            <span className="block text-[10px] text-slate-400">
                              Batch: {inventory.batchNumber}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-xs font-bold text-slate-800">
                          {formatPKR((product.stockQuantity || 0) * (product.purchasePrice || 0))}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => openAdjust(product, 'stock_in')}
                              className="inline-flex items-center gap-1 rounded-lg bg-rk-green-light px-2.5 py-1.5 text-[11px] font-bold text-rk-green hover:bg-rk-green hover:text-white"
                            >
                              <ArrowUpCircle className="h-3.5 w-3.5" />
                              In
                            </button>
                            <button
                              type="button"
                              onClick={() => openAdjust(product, 'stock_out')}
                              className="inline-flex items-center gap-1 rounded-lg bg-rk-orange-light px-2.5 py-1.5 text-[11px] font-bold text-rk-orange-dark hover:bg-rk-orange hover:text-white"
                            >
                              <ArrowDownCircle className="h-3.5 w-3.5" />
                              Out
                            </button>
                            <button
                              type="button"
                              onClick={() => openAdjust(product, 'adjustment')}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rk-green hover:text-rk-green"
                              title="Full stock adjustment"
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : activeTab === 'alerts' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Expiry alert window:</span>
            {[7, 30, 60, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setExpiringDays(d)}
                className={`rounded-lg px-2.5 py-1 font-bold ${
                  expiringDays === d
                    ? 'bg-rk-orange text-white'
                    : 'border border-slate-200 bg-white text-slate-600'
                }`}
              >
                {d} days
              </button>
            ))}
          </div>

          {alertItems.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center text-sm font-medium text-rk-green-dark">
              All products are sufficiently stocked and outside the {expiringDays}-day expiry window.
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {alertItems.map(({ product }) => {
                const expBadge = getExpiryBadge(product.expiryDate);
                const isOut = product.stockQuantity === 0;
                const isLow = product.stockQuantity > 0 && product.stockQuantity <= product.minStockLevel;
                return (
                  <div
                    key={product._id}
                    className="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{product.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">{product.sku}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          isOut
                            ? 'bg-red-100 text-rk-red'
                            : isLow
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'Expiry Watch'}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-600">
                      On Hand: <strong>{product.stockQuantity}</strong> / Min:{' '}
                      <strong>{product.minStockLevel}</strong>
                    </p>
                    {expBadge && (
                      <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${expBadge.cls}`}>
                        {expBadge.label}
                      </span>
                    )}
                    <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => openAdjust(product, 'stock_in')}
                        className="flex-1 rounded-xl bg-rk-green py-1.5 text-xs font-bold text-white hover:bg-rk-green-dark"
                      >
                        Restock Now
                      </button>
                      {expBadge && (
                        <button
                          type="button"
                          onClick={() => openAdjust(product, 'expiry_writeoff')}
                          className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-bold text-rk-red hover:bg-red-50"
                        >
                          Write Off
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={movementType}
              onChange={(e) => {
                setMovementType(e.target.value);
                setMovementPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="">All Movement Types</option>
              {[
                'stock_in',
                'stock_out',
                'sale_online',
                'sale_pos',
                'purchase_receive',
                'return_restock',
                'damage',
                'expiry_writeoff',
                'adjustment',
              ].map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, ' ').toUpperCase()}
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-500">
              {movementPagination.total} total audit record(s)
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            {movementsLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
              </div>
            ) : movements.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No stock movements recorded yet.
              </p>
            ) : (
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-center">Delta</th>
                    <th className="px-4 py-3 text-center">Before → After</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">User</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movements.map((mv) => (
                    <tr key={mv._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                        {new Date(mv.createdAt).toLocaleString('en-PK')}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {mv.product?.name || 'Removed product'}
                        <span className="block font-mono text-[10px] font-normal text-slate-400">
                          {mv.product?.sku || ''}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            MOVEMENT_BADGE[mv.type] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {mv.type.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-3 text-center font-extrabold ${
                          mv.quantityDelta > 0 ? 'text-rk-green' : 'text-rk-red'
                        }`}
                      >
                        {mv.quantityDelta > 0 ? `+${mv.quantityDelta}` : mv.quantityDelta}
                      </td>
                      <td className="px-4 py-3 text-center text-slate-600">
                        {mv.previousQuantity} → <strong>{mv.newQuantity}</strong>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{mv.reason}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {mv.performedBy?.name || 'System'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {movementPagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={movementPage <= 1}
                onClick={() => setMovementPage((p) => p - 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <span className="text-xs font-semibold text-slate-600">
                Page {movementPagination.page} of {movementPagination.pages}
              </span>
              <button
                type="button"
                disabled={movementPage >= movementPagination.pages}
                onClick={() => setMovementPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Adjust Stock</h2>
                <p className="text-xs text-slate-500">
                  {adjustModal.name} (Current: <strong>{adjustModal.stockQuantity}</strong>)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-600">Movement Type *</label>
                <select
                  value={adjustForm.type}
                  onChange={(e) => setAdjustForm((f) => ({ ...f, type: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {MOVEMENT_TYPES.map((mt) => (
                    <option key={mt.value} value={mt.value}>
                      {mt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Quantity {adjustForm.type === 'adjustment' ? '(+/-)' : ''} *
                  </label>
                  <input
                    type="number"
                    required
                    value={adjustForm.quantity}
                    onChange={(e) => setAdjustForm((f) => ({ ...f, quantity: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Unit Cost (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    value={adjustForm.unitCost}
                    onChange={(e) => setAdjustForm((f) => ({ ...f, unitCost: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">Batch # (optional)</label>
                  <input
                    type="text"
                    value={adjustForm.batchNumber}
                    onChange={(e) => setAdjustForm((f) => ({ ...f, batchNumber: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Expiry Date</label>
                  <input
                    type="date"
                    value={adjustForm.expiryDate}
                    onChange={(e) => setAdjustForm((f) => ({ ...f, expiryDate: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Reason (Required for Audit) *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Received morning delivery, damaged packaging, physical count correction..."
                  value={adjustForm.reason}
                  onChange={(e) => setAdjustForm((f) => ({ ...f, reason: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rk-green px-5 py-2 text-xs font-bold text-white hover:bg-rk-green-dark disabled:opacity-60"
                >
                  {adjusting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Record Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminInventoryPage;
