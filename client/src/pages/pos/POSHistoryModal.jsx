import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { fetchPOSSalesApi, refundPOSSaleApi } from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';

const STOCK_CONDITIONS = [
  {
    value: 'good',
    label: 'Good / Resellable (Restock to Inventory)',
    desc: 'Returned items are unopened & undamaged. Quantities will be added back to stock.',
  },
  {
    value: 'damaged',
    label: 'Damaged / Opened (Do Not Restock)',
    desc: 'Refund is issued, but items are NOT returned to sellable stock.',
  },
  {
    value: 'expired',
    label: 'Expired / Spoiled (Do Not Restock)',
    desc: 'Refund is issued, and expired items are excluded from sellable stock.',
  },
];

const POSHistoryModal = ({
  open,
  onClose,
  userRole,
  onViewReceipt,
  onRefundCompleted,
}) => {
  const [sales, setSales] = useState([]);
  const [todaySummary, setTodaySummary] = useState({ salesCount: 0, totalRevenue: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [todayOnly, setTodayOnly] = useState(true);

  const [refundTarget, setRefundTarget] = useState(null);
  const [stockCondition, setStockCondition] = useState('good');
  const [refundReason, setRefundReason] = useState('');
  const [refunding, setRefunding] = useState(false);
  const [refundError, setRefundError] = useState('');

  const canRefund = ['admin', 'manager'].includes(userRole);

  const loadSales = useCallback(async () => {
    if (!open) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchPOSSalesApi({
        search: search.trim(),
        status: statusFilter,
        today: todayOnly ? 'true' : '',
        limit: 40,
      });
      setSales(data.sales || []);
      if (data.todaySummary) setTodaySummary(data.todaySummary);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load POS sales history.');
    } finally {
      setLoading(false);
    }
  }, [open, search, statusFilter, todayOnly]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  if (!open) return null;

  const handleSubmitRefund = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    if (!refundReason.trim()) {
      setRefundError('Please enter a refund reason.');
      return;
    }

    setRefunding(true);
    setRefundError('');
    try {
      const res = await refundPOSSaleApi(refundTarget._id, {
        reason: refundReason.trim(),
        stockCondition,
        restock: stockCondition === 'good',
      });
      setRefundTarget(null);
      setRefundReason('');
      setStockCondition('good');
      await loadSales();
      if (onRefundCompleted) onRefundCompleted(res);
    } catch (err) {
      setRefundError(err?.response?.data?.message || 'Could not process POS refund.');
    } finally {
      setRefunding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 print:hidden">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              POS Sales History &amp; Returns
            </h2>
            <p className="text-xs text-slate-500">
              Today&apos;s Completed Sales:{' '}
              <strong className="text-rk-green">{todaySummary.salesCount}</strong> • Revenue:{' '}
              <strong className="text-rk-green">{formatPKR(todaySummary.totalRevenue)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-100 bg-rk-bg px-5 py-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search receipt # or item name..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs focus:border-rk-green focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="refunded">Refunded</option>
          </select>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={todayOnly}
              onChange={(e) => setTodayOnly(e.target.checked)}
              className="accent-rk-green"
            />
            Today Only
          </label>
          <button
            type="button"
            onClick={loadSales}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {!canRefund && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
              Returns &amp; refunds require <strong>Manager</strong> or <strong>Admin</strong>{' '}
              authorization. Cashiers can view and reprint receipts.
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 p-3 text-xs font-semibold text-rk-red">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
            </div>
          ) : sales.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No POS receipts found for the selected filters.
            </p>
          ) : (
            <div className="space-y-2.5">
              {sales.map((sale) => {
                const isRefunded = sale.status === 'refunded';
                return (
                  <div
                    key={sale._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-rk-green/40"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-slate-900">
                          {sale.receiptNumber}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            isRefunded
                              ? 'bg-red-100 text-rk-red'
                              : 'bg-emerald-100 text-rk-green-dark'
                          }`}
                        >
                          {sale.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {new Date(sale.createdAt).toLocaleString('en-PK')} • Cashier:{' '}
                        {sale.cashier?.name || 'Staff'} • {sale.items?.length || 0} line(s)
                      </p>
                      {isRefunded && sale.refundReason && (
                        <p className="mt-1 text-[11px] text-rk-red">
                          Refund: {sale.refundReason}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-sm font-extrabold text-rk-green">
                          {formatPKR(sale.totalAmount)}
                        </p>
                        <p className="text-[11px] uppercase text-slate-500">
                          {sale.paymentMethod}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onViewReceipt(sale)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-rk-green hover:text-rk-green"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Receipt
                      </button>
                      {!isRefunded && canRefund && (
                        <button
                          type="button"
                          onClick={() => {
                            setRefundTarget(sale);
                            setRefundReason('');
                            setStockCondition('good');
                            setRefundError('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-rk-red hover:bg-rk-red hover:text-white"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Refund
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Refund Confirmation Dialog */}
        {refundTarget && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
            <form
              onSubmit={handleSubmitRefund}
              className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2 text-rk-red">
                  <AlertTriangle className="h-5 w-5" />
                  <h3 className="text-base font-extrabold text-slate-900">
                    Authorize POS Return &amp; Refund
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setRefundTarget(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2 text-xs text-slate-600">
                Receipt <strong className="font-mono">{refundTarget.receiptNumber}</strong> •
                Refund Total: <strong>{formatPKR(refundTarget.totalAmount)}</strong>
              </p>

              {refundError && (
                <div className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs font-semibold text-rk-red">
                  {refundError}
                </div>
              )}

              <div className="mt-4 space-y-2">
                <label className="text-xs font-bold text-slate-700">
                  Returned Stock Condition Check *
                </label>
                {STOCK_CONDITIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`block cursor-pointer rounded-xl border p-2.5 text-xs transition ${
                      stockCondition === opt.value
                        ? 'border-rk-green bg-rk-green-light/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-slate-900">
                      <input
                        type="radio"
                        name="stockCondition"
                        value={opt.value}
                        checked={stockCondition === opt.value}
                        onChange={(e) => setStockCondition(e.target.value)}
                        className="accent-rk-green"
                      />
                      {opt.label}
                    </div>
                    <p className="mt-0.5 pl-5 text-[11px] text-slate-500">{opt.desc}</p>
                  </label>
                ))}
              </div>

              <div className="mt-3">
                <label className="text-xs font-bold text-slate-700">Refund Reason *</label>
                <textarea
                  rows={2}
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g. Customer returned sealed pack, wrong item purchased..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-rk-green focus:outline-none"
                />
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRefundTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={refunding}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rk-red px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {refunding && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Confirm Refund
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default POSHistoryModal;
