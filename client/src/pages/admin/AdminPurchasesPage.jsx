import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Eye,
  Loader2,
  PackageCheck,
  Plus,
  Trash2,
  Truck,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  cancelPurchaseApi,
  createPurchaseApi,
  fetchProducts,
  fetchPurchaseByIdAdmin,
  fetchPurchasesAdmin,
  fetchSuppliersAdmin,
  receivePurchaseApi,
  recordPurchasePaymentApi,
} from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';
import { ErrorState } from '../../components/StateFeedback';

const PO_STATUS_BADGE = {
  draft: 'bg-slate-100 text-slate-700',
  ordered: 'bg-blue-100 text-blue-800',
  partially_received: 'bg-amber-100 text-amber-800',
  received: 'bg-emerald-100 text-rk-green-dark',
  cancelled: 'bg-red-100 text-rk-red',
};

const PAYMENT_BADGE = {
  unpaid: 'bg-red-100 text-rk-red',
  partial: 'bg-amber-100 text-amber-800',
  paid: 'bg-emerald-100 text-rk-green-dark',
};

const AdminPurchasesPage = () => {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');

  // Create PO Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [poForm, setPoForm] = useState({
    supplierId: '',
    discountAmount: 0,
    paidAmount: 0,
    notes: '',
    items: [
      { productId: '', quantityOrdered: 1, unitCost: 0, batchNumber: '', expiryDate: '' },
    ],
  });
  const [creating, setCreating] = useState(false);

  // PO Detail & Receiving Modal
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [receiveQuantities, setReceiveQuantities] = useState({});
  const [receiving, setReceiving] = useState(false);
  const [paymentInput, setPaymentInput] = useState('');
  const [recordingPayment, setRecordingPayment] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [poList, supList, prodRes] = await Promise.all([
        fetchPurchasesAdmin({
          status: statusFilter,
          supplierId: supplierFilter,
        }),
        fetchSuppliersAdmin({ includeInactive: 'false' }),
        fetchProducts({ limit: 100, includeInactive: 'true', sort: 'name_asc' }),
      ]);
      setPurchases(poList);
      setSuppliers(supList);
      setProducts(prodRes.products || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load purchase orders.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, supplierFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const stats = useMemo(() => {
    const pendingReceive = purchases.filter((p) =>
      ['ordered', 'partially_received'].includes(p.status)
    ).length;
    const receivedCount = purchases.filter((p) => p.status === 'received').length;
    const totalSpend = purchases
      .filter((p) => p.status !== 'cancelled')
      .reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
    return {
      total: purchases.length,
      pendingReceive,
      receivedCount,
      totalSpend,
    };
  }, [purchases]);

  const openCreateModal = () => {
    const firstProd = products[0];
    setPoForm({
      supplierId: suppliers[0]?._id || '',
      discountAmount: 0,
      paidAmount: 0,
      notes: '',
      items: [
        {
          productId: firstProd?._id || '',
          quantityOrdered: 10,
          unitCost: firstProd?.purchasePrice ?? 0,
          batchNumber: '',
          expiryDate: '',
        },
      ],
    });
    setMsg({ type: '', text: '' });
    setCreateOpen(true);
  };

  const handleProductRowChange = (idx, productId) => {
    const prod = products.find((p) => p._id === productId);
    setPoForm((prev) => ({
      ...prev,
      items: prev.items.map((row, i) =>
        i === idx
          ? {
              ...row,
              productId,
              unitCost: prod ? Number(prod.purchasePrice) || 0 : row.unitCost,
            }
          : row
      ),
    }));
  };

  const updateRowField = (idx, field, value) => {
    setPoForm((prev) => ({
      ...prev,
      items: prev.items.map((row, i) => (i === idx ? { ...row, [field]: value } : row)),
    }));
  };

  const addItemRow = () => {
    const firstProd = products[0];
    setPoForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          productId: firstProd?._id || '',
          quantityOrdered: 1,
          unitCost: firstProd?.purchasePrice ?? 0,
          batchNumber: '',
          expiryDate: '',
        },
      ],
    }));
  };

  const removeItemRow = (idx) => {
    setPoForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  };

  const poSubtotal = useMemo(() => {
    return poForm.items.reduce((sum, row) => {
      const q = Math.max(0, Math.floor(Number(row.quantityOrdered) || 0));
      const c = Math.max(0, Number(row.unitCost) || 0);
      return sum + Math.round(q * c);
    }, 0);
  }, [poForm.items]);

  const poDiscount = Math.min(
    poSubtotal,
    Math.max(0, Math.round(Number(poForm.discountAmount) || 0))
  );
  const poTotal = poSubtotal - poDiscount;

  const openDetailModal = async (poId) => {
    setDetailLoading(true);
    setDetail(null);
    setPaymentInput('');
    try {
      const res = await fetchPurchaseByIdAdmin(poId);
      setDetail(res);
      const qtyMap = {};
      (res.items || []).forEach((item) => {
        const remaining = Math.max(0, item.quantityOrdered - item.quantityReceived);
        qtyMap[item._id] = remaining;
      });
      setReceiveQuantities(qtyMap);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Could not load purchase order details.',
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreatePO = async (e) => {
    e.preventDefault();
    if (!poForm.supplierId) {
      setMsg({ type: 'error', text: 'Please select a supplier.' });
      return;
    }
    const validItems = poForm.items.filter((i) => i.productId && Number(i.quantityOrdered) >= 1);
    if (validItems.length === 0) {
      setMsg({ type: 'error', text: 'Add at least one valid product line.' });
      return;
    }

    setCreating(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await createPurchaseApi({
        supplierId: poForm.supplierId,
        discountAmount: poDiscount,
        paidAmount: Math.min(poTotal, Math.max(0, Math.round(Number(poForm.paidAmount) || 0))),
        notes: poForm.notes.trim(),
        items: validItems.map((i) => ({
          productId: i.productId,
          quantityOrdered: Math.floor(Number(i.quantityOrdered)),
          unitCost: Number(i.unitCost) || 0,
          batchNumber: i.batchNumber?.trim() || '',
          expiryDate: i.expiryDate || undefined,
        })),
      });
      setCreateOpen(false);
      setMsg({ type: 'success', text: res.message || 'Purchase order created.' });
      await loadAll();
      if (res.purchase?._id) {
        await openDetailModal(res.purchase._id);
      }
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to create purchase order.',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleReceiveStock = async (receiveAll = false) => {
    if (!detail?.purchase) return;
    setReceiving(true);
    setMsg({ type: '', text: '' });
    try {
      let payload = {};
      if (!receiveAll) {
        const itemsPayload = (detail.items || [])
          .map((item) => ({
            purchaseItemId: item._id,
            quantity: Math.max(0, Math.floor(Number(receiveQuantities[item._id]) || 0)),
          }))
          .filter((entry) => entry.quantity > 0);

        if (itemsPayload.length === 0) {
          setMsg({ type: 'error', text: 'Enter a quantity > 0 to receive.' });
          setReceiving(false);
          return;
        }
        payload = { items: itemsPayload };
      }

      const res = await receivePurchaseApi(detail.purchase._id, payload);
      setMsg({ type: 'success', text: res.message || 'Stock received into inventory.' });
      await Promise.all([loadAll(), openDetailModal(detail.purchase._id)]);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to receive stock.',
      });
    } finally {
      setReceiving(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!detail?.purchase) return;
    const amt = Math.round(Number(paymentInput) || 0);
    if (amt <= 0) {
      setMsg({ type: 'error', text: 'Enter a payment amount greater than Rs. 0.' });
      return;
    }

    setRecordingPayment(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await recordPurchasePaymentApi(detail.purchase._id, { amount: amt });
      setMsg({ type: 'success', text: res.message || 'Supplier payment recorded.' });
      setPaymentInput('');
      await Promise.all([loadAll(), openDetailModal(detail.purchase._id)]);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to record payment.',
      });
    } finally {
      setRecordingPayment(false);
    }
  };

  const handleCancelPO = async () => {
    if (!detail?.purchase) return;
    if (!window.confirm(`Cancel purchase order ${detail.purchase.purchaseNumber}?`)) return;
    setCancelling(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await cancelPurchaseApi(detail.purchase._id);
      setMsg({ type: 'success', text: res.message || 'Purchase order cancelled.' });
      await Promise.all([loadAll(), openDetailModal(detail.purchase._id)]);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Could not cancel purchase order.',
      });
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Purchase Management</h1>
          <p className="text-sm text-slate-500">
            Create supplier purchase orders, receive stock into inventory, and track supplier payments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/admin/suppliers"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-rk-green hover:text-rk-green"
          >
            <Truck className="h-4 w-4" />
            Suppliers
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            disabled={suppliers.length === 0 || products.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rk-green px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rk-green-dark disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            New Purchase Order
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Total POs</span>
            <ClipboardList className="h-4 w-4 text-rk-green" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Awaiting Receiving</span>
            <PackageCheck className="h-4 w-4 text-rk-orange" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-rk-orange-dark">
            {stats.pendingReceive}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Fully Received</span>
            <CheckCircle2 className="h-4 w-4 text-rk-green" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-rk-green">{stats.receivedCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Total Purchase Value</span>
            <Wallet className="h-4 w-4 text-rk-green" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatPKR(stats.totalSpend)}
          </p>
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

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-rk-bg px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="">All Order Statuses</option>
          <option value="ordered">Ordered</option>
          <option value="partially_received">Partially Received</option>
          <option value="received">Received</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={supplierFilter}
          onChange={(e) => setSupplierFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-rk-bg px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="">All Suppliers</option>
          {suppliers.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Purchase Orders Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        {error ? (
          <div className="p-6">
            <ErrorState message={error} onRetry={loadAll} />
          </div>
        ) : loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
          </div>
        ) : purchases.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            No purchase orders found. Click &ldquo;New Purchase Order&rdquo; to create one.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">PO Number</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3 text-right">Paid / Total</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchases.map((po) => (
                <tr key={po._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-extrabold text-slate-900">
                    {po.purchaseNumber}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs font-bold text-slate-900">
                      {po.supplier?.name || 'Supplier'}
                    </p>
                    <p className="text-[11px] text-slate-500">{po.supplier?.phone}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {new Date(po.createdAt).toLocaleDateString('en-PK')}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        PO_STATUS_BADGE[po.status] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {po.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        PAYMENT_BADGE[po.paymentStatus] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {po.paymentStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-xs">
                    <span className="font-bold text-slate-700">
                      {formatPKR(po.paidAmount)}
                    </span>
                    <span className="text-slate-400"> / </span>
                    <span className="font-extrabold text-rk-green">
                      {formatPKR(po.totalAmount)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openDetailModal(po._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-rk-green hover:text-rk-green"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {['ordered', 'partially_received'].includes(po.status)
                        ? 'Receive / Manage'
                        : 'View'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create Purchase Order Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                Create Purchase Order
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePO} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Select Supplier *</label>
                  <select
                    required
                    value={poForm.supplierId}
                    onChange={(e) => setPoForm((f) => ({ ...f, supplierId: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="">-- Choose Supplier --</option>
                    {suppliers.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} ({s.phone})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Order Notes</label>
                  <input
                    type="text"
                    value={poForm.notes}
                    onChange={(e) => setPoForm((f) => ({ ...f, notes: e.target.value }))}
                    placeholder="Invoice ref, delivery instructions..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Product Lines */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase text-slate-600">
                    Purchase Items
                  </p>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="inline-flex items-center gap-1 rounded-lg bg-rk-green-light px-3 py-1 text-xs font-bold text-rk-green-dark hover:bg-rk-green hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Product Line
                  </button>
                </div>

                <div className="space-y-2">
                  {poForm.items.map((row, idx) => {
                    const lineTotal = Math.round(
                      (Number(row.quantityOrdered) || 0) * (Number(row.unitCost) || 0)
                    );
                    return (
                      <div
                        key={idx}
                        className="grid items-end gap-2 rounded-xl border border-slate-200 bg-rk-bg p-3 sm:grid-cols-12"
                      >
                        <div className="sm:col-span-4">
                          <label className="text-[11px] font-bold text-slate-600">Product *</label>
                          <select
                            required
                            value={row.productId}
                            onChange={(e) => handleProductRowChange(idx, e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          >
                            {products.map((p) => (
                              <option key={p._id} value={p._id}>
                                {p.name} (Stock: {p.stockQuantity})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[11px] font-bold text-slate-600">Qty *</label>
                          <input
                            type="number"
                            min="1"
                            required
                            value={row.quantityOrdered}
                            onChange={(e) => updateRowField(idx, 'quantityOrdered', e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[11px] font-bold text-slate-600">
                            Unit Cost (Rs.) *
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            required
                            value={row.unitCost}
                            onChange={(e) => updateRowField(idx, 'unitCost', e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[11px] font-bold text-slate-600">
                            Expiry (opt)
                          </label>
                          <input
                            type="date"
                            value={row.expiryDate}
                            onChange={(e) => updateRowField(idx, 'expiryDate', e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2 sm:col-span-2">
                          <div className="text-right">
                            <p className="text-[10px] text-slate-500">Line Total</p>
                            <p className="text-xs font-extrabold text-rk-green">
                              {formatPKR(lineTotal)}
                            </p>
                          </div>
                          {poForm.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeItemRow(idx)}
                              className="rounded-lg p-1.5 text-rk-red hover:bg-red-50"
                              title="Remove line"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Costs & Payment Summary */}
              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4">
                <div>
                  <label className="text-xs font-bold text-slate-600">Subtotal</label>
                  <p className="mt-1 text-base font-extrabold text-slate-900">
                    {formatPKR(poSubtotal)}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Discount (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    max={poSubtotal}
                    value={poForm.discountAmount}
                    onChange={(e) =>
                      setPoForm((f) => ({ ...f, discountAmount: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Initial Paid (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    max={poTotal}
                    value={poForm.paidAmount}
                    onChange={(e) => setPoForm((f) => ({ ...f, paidAmount: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold"
                  />
                </div>
                <div className="text-right">
                  <label className="text-xs font-bold text-slate-600">Final PO Total</label>
                  <p className="mt-1 text-lg font-extrabold text-rk-green">
                    {formatPKR(poTotal)}
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rk-green px-5 py-2 text-xs font-bold text-white hover:bg-rk-green-dark disabled:opacity-60"
                >
                  {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Create Purchase Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PO Detail & Stock Receiving Modal */}
      {(detail || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            {detailLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
              </div>
            ) : (
              detail && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-rk-green">
                        Purchase Order Details
                      </p>
                      <div className="mt-0.5 flex items-center gap-2.5">
                        <h2 className="font-mono text-xl font-extrabold text-slate-900">
                          {detail.purchase.purchaseNumber}
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            PO_STATUS_BADGE[detail.purchase.status] || 'bg-slate-100'
                          }`}
                        >
                          {detail.purchase.status.replace('_', ' ')}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            PAYMENT_BADGE[detail.purchase.paymentStatus] || 'bg-slate-100'
                          }`}
                        >
                          {detail.purchase.paymentStatus}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Created {new Date(detail.purchase.createdAt).toLocaleString('en-PK')} by{' '}
                        {detail.purchase.createdBy?.name || 'Admin'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetail(null)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Supplier & Financial Summary */}
                  <div className="grid gap-3 rounded-xl bg-rk-bg p-4 text-xs sm:grid-cols-2">
                    <div className="space-y-1">
                      <p className="font-bold uppercase text-slate-500">Supplier</p>
                      <p className="text-sm font-extrabold text-slate-900">
                        {detail.purchase.supplier?.name}
                      </p>
                      <p className="text-slate-600">{detail.purchase.supplier?.phone}</p>
                      {detail.purchase.notes && (
                        <p className="text-slate-500">Notes: {detail.purchase.notes}</p>
                      )}
                    </div>
                    <div className="space-y-1 sm:text-right">
                      <p className="font-bold uppercase text-slate-500">Cost Summary</p>
                      <p>Subtotal: {formatPKR(detail.purchase.subtotal)}</p>
                      {Number(detail.purchase.discountAmount) > 0 && (
                        <p>Discount: -{formatPKR(detail.purchase.discountAmount)}</p>
                      )}
                      <p className="text-sm font-extrabold text-rk-green">
                        Total: {formatPKR(detail.purchase.totalAmount)}
                      </p>
                      <p>
                        Paid: <strong>{formatPKR(detail.purchase.paidAmount)}</strong> • Balance Due:{' '}
                        <strong className="text-rk-orange-dark">
                          {formatPKR(
                            Math.max(0, detail.purchase.totalAmount - detail.purchase.paidAmount)
                          )}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* Items & Receiving Table */}
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2.5">Product</th>
                          <th className="px-3 py-2.5 text-right">Unit Cost</th>
                          <th className="px-3 py-2.5 text-center">Ordered</th>
                          <th className="px-3 py-2.5 text-center">Received</th>
                          {['ordered', 'partially_received'].includes(detail.purchase.status) && (
                            <th className="px-3 py-2.5 text-center">Receive Now</th>
                          )}
                          <th className="px-3 py-2.5 text-right">Line Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(detail.items || []).map((item) => {
                          const remaining = Math.max(
                            0,
                            item.quantityOrdered - item.quantityReceived
                          );
                          return (
                            <tr key={item._id}>
                              <td className="px-3 py-2.5">
                                <p className="font-bold text-slate-900">{item.productName}</p>
                                <p className="font-mono text-[10px] text-slate-500">
                                  {item.sku}
                                  {item.expiryDate
                                    ? ` • Exp: ${new Date(item.expiryDate).toLocaleDateString('en-PK')}`
                                    : ''}
                                </p>
                              </td>
                              <td className="px-3 py-2.5 text-right">
                                {formatPKR(item.unitCost)}
                              </td>
                              <td className="px-3 py-2.5 text-center font-bold">
                                {item.quantityOrdered}
                              </td>
                              <td className="px-3 py-2.5 text-center font-bold text-rk-green">
                                {item.quantityReceived}
                              </td>
                              {['ordered', 'partially_received'].includes(
                                detail.purchase.status
                              ) && (
                                <td className="px-3 py-2.5 text-center">
                                  {remaining === 0 ? (
                                    <span className="text-[11px] font-bold text-rk-green">
                                      Complete
                                    </span>
                                  ) : (
                                    <input
                                      type="number"
                                      min="0"
                                      max={remaining}
                                      value={receiveQuantities[item._id] ?? 0}
                                      onChange={(e) =>
                                        setReceiveQuantities((prev) => ({
                                          ...prev,
                                          [item._id]: e.target.value,
                                        }))
                                      }
                                      className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center font-bold"
                                    />
                                  )}
                                </td>
                              )}
                              <td className="px-3 py-2.5 text-right font-extrabold text-slate-900">
                                {formatPKR(item.lineTotal)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Receive Stock Controls */}
                  {['ordered', 'partially_received'].includes(detail.purchase.status) && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-rk-green-light/40 p-3.5">
                      <p className="text-xs text-slate-700">
                        Receiving stock automatically increments product inventory, updates unit
                        purchase cost, and logs a <code className="font-mono">purchase_receive</code>{' '}
                        movement.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={receiving}
                          onClick={() => handleReceiveStock(false)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rk-green bg-white px-4 py-2 text-xs font-bold text-rk-green hover:bg-rk-green-light disabled:opacity-60"
                        >
                          {receiving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Receive Entered Quantities
                        </button>
                        <button
                          type="button"
                          disabled={receiving}
                          onClick={() => handleReceiveStock(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-rk-green px-4 py-2 text-xs font-bold text-white hover:bg-rk-green-dark disabled:opacity-60"
                        >
                          {receiving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          <PackageCheck className="h-4 w-4" />
                          Receive All Remaining
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Record Payment & Cancel Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
                    {detail.purchase.status !== 'cancelled' &&
                    detail.purchase.totalAmount > detail.purchase.paidAmount ? (
                      <form onSubmit={handleRecordPayment} className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          max={detail.purchase.totalAmount - detail.purchase.paidAmount}
                          value={paymentInput}
                          onChange={(e) => setPaymentInput(e.target.value)}
                          placeholder="Payment (Rs.)"
                          className="w-36 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPaymentInput(
                              String(detail.purchase.totalAmount - detail.purchase.paidAmount)
                            )
                          }
                          className="rounded-xl border border-slate-200 px-2.5 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                        >
                          Full Due
                        </button>
                        <button
                          type="submit"
                          disabled={recordingPayment}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-rk-orange px-4 py-2 text-xs font-bold text-white hover:bg-rk-orange-dark disabled:opacity-60"
                        >
                          {recordingPayment && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Record Payment
                        </button>
                      </form>
                    ) : (
                      <div className="text-xs font-semibold text-slate-500">
                        {detail.purchase.status === 'cancelled'
                          ? 'Order cancelled.'
                          : 'Purchase order is fully paid.'}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {['draft', 'ordered'].includes(detail.purchase.status) && (
                        <button
                          type="button"
                          disabled={cancelling}
                          onClick={handleCancelPO}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-bold text-rk-red hover:bg-red-50 disabled:opacity-60"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel PO
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDetail(null)}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPurchasesPage;
