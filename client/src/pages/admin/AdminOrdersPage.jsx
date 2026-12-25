import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Loader2, Printer, X } from 'lucide-react';
import {
  fetchAllOrdersAdmin,
  fetchOrderById,
  updateOrderStatusApi,
} from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-indigo-100 text-indigo-800',
  dispatched: 'bg-orange-100 text-rk-orange-dark',
  delivered: 'bg-emerald-100 text-rk-green-dark',
  cancelled: 'bg-red-100 text-rk-red',
};

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAllOrdersAdmin({
        ...(statusFilter ? { status: statusFilter } : {}),
        limit: 50,
      });
      setOrders(res.orders || []);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to load orders.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openOrder = async (orderId) => {
    setDetailLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const detail = await fetchOrderById(orderId);
      setSelectedDetail(detail);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Could not load order details.',
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleTransition = async (orderId, nextStatus) => {
    let note = '';
    if (nextStatus === 'cancelled') {
      const reason = window.prompt('Enter cancellation reason (items will be restocked):');
      if (reason === null) return;
      note = reason || 'Cancelled by admin';
    }
    setUpdatingStatus(true);
    try {
      await updateOrderStatusApi(orderId, { status: nextStatus, note, cancelledReason: note });
      setMsg({ type: 'success', text: `Order moved to "${nextStatus}".` });
      await Promise.all([loadOrders(), openOrder(orderId)]);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to update status.',
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Online Order Management
          </h1>
          <p className="text-sm text-slate-500">
            Confirm, process, dispatch, deliver, cancel (auto-restocks), and print invoices.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700"
        >
          <option value="">All Statuses</option>
          {['pending', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled'].map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {msg.text && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium print:hidden ${
            msg.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-rk-green-dark'
              : 'border-red-200 bg-red-50 text-rk-red'
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs print:hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
          </div>
        ) : orders.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No orders found for the selected filter.
          </p>
        ) : (
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">City / Area</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((ord) => (
                <tr key={ord._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900">
                    {ord.orderNumber}
                    <span className="block font-sans text-[10px] font-normal text-slate-400">
                      {new Date(ord.createdAt).toLocaleString('en-PK')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold text-slate-900">{ord.customerName}</p>
                    <p className="text-slate-500">{ord.customerPhone}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {ord.deliveryAddress?.area}, {ord.deliveryAddress?.city}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        STATUS_BADGE[ord.status] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {ord.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs uppercase text-slate-600">
                    {ord.paymentMethod} • {ord.paymentStatus}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-extrabold text-rk-green">
                    {formatPKR(ord.totalAmount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openOrder(ord._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-rk-green hover:text-rk-green"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Order Details / Printable Invoice Modal */}
      {(selectedDetail || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:static print:bg-white print:p-0">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl print:max-h-none print:shadow-none">
            {detailLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
              </div>
            ) : (
              selectedDetail && (
                <div>
                  <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-rk-green">
                        RK MART — Order Invoice
                      </p>
                      <h2 className="mt-1 font-mono text-xl font-extrabold text-slate-900">
                        {selectedDetail.order.orderNumber}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {new Date(selectedDetail.order.createdAt).toLocaleString('en-PK')}
                      </p>
                    </div>
                    <div className="flex gap-2 print:hidden">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-3.5 w-3.5" /> Print Invoice
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedDetail(null)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 rounded-xl bg-rk-bg p-4 text-xs sm:grid-cols-2">
                    <div>
                      <p className="font-bold uppercase text-slate-500">Customer</p>
                      <p className="mt-1 font-bold text-slate-900">
                        {selectedDetail.order.customerName}
                      </p>
                      <p>{selectedDetail.order.customerPhone}</p>
                      <p className="mt-1 text-slate-600">
                        {selectedDetail.order.deliveryAddress?.streetAddress},{' '}
                        {selectedDetail.order.deliveryAddress?.area},{' '}
                        {selectedDetail.order.deliveryAddress?.city}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold uppercase text-slate-500">Order Status</p>
                      <span
                        className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          STATUS_BADGE[selectedDetail.order.status]
                        }`}
                      >
                        {selectedDetail.order.status}
                      </span>
                      <p className="mt-2 text-slate-600">
                        Payment: <strong className="uppercase">{selectedDetail.order.paymentMethod}</strong> ({selectedDetail.order.paymentStatus})
                      </p>
                    </div>
                  </div>

                  <table className="mt-5 w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 uppercase text-slate-500">
                        <th className="py-2">Item</th>
                        <th className="py-2 text-center">Qty</th>
                        <th className="py-2 text-right">Unit</th>
                        <th className="py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedDetail.items.map((item) => (
                        <tr key={item._id}>
                          <td className="py-2 font-medium text-slate-900">
                            {item.productName}
                            <span className="block text-[10px] text-slate-400">
                              SKU: {item.sku}
                            </span>
                          </td>
                          <td className="py-2 text-center">{item.quantity}</td>
                          <td className="py-2 text-right">{formatPKR(item.unitPrice)}</td>
                          <td className="py-2 text-right font-bold">
                            {formatPKR(item.lineTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="mt-4 space-y-1 border-t border-slate-200 pt-3 text-right text-xs">
                    <p>Subtotal: <strong>{formatPKR(selectedDetail.order.subtotal)}</strong></p>
                    {selectedDetail.order.discountAmount > 0 && (
                      <p className="text-rk-green">
                        Discount: <strong>-{formatPKR(selectedDetail.order.discountAmount)}</strong>
                      </p>
                    )}
                    <p>
                      Delivery:{' '}
                      <strong>
                        {selectedDetail.order.deliveryCharge === 0
                          ? 'FREE'
                          : formatPKR(selectedDetail.order.deliveryCharge)}
                      </strong>
                    </p>
                    <p className="pt-1 text-base font-extrabold text-rk-green">
                      Grand Total: {formatPKR(selectedDetail.order.totalAmount)}
                    </p>
                  </div>

                  {/* Status Actions */}
                  {selectedDetail.allowedNextStatuses?.length > 0 && (
                    <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4 print:hidden">
                      <span className="w-full text-[11px] font-bold uppercase text-slate-500">
                        Update Order Status:
                      </span>
                      {selectedDetail.allowedNextStatuses.map((next) => (
                        <button
                          key={next}
                          type="button"
                          disabled={updatingStatus}
                          onClick={() => handleTransition(selectedDetail.order._id, next)}
                          className={`rounded-xl px-4 py-2 text-xs font-bold uppercase text-white transition disabled:opacity-50 ${
                            next === 'cancelled'
                              ? 'bg-rk-red hover:bg-red-700'
                              : 'bg-rk-green hover:bg-rk-green-dark'
                          }`}
                        >
                          Mark as {next}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;
