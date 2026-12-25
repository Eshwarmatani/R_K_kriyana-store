import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Package,
} from 'lucide-react';
import { fetchMyOrders, fetchOrderById } from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';
import { EmptyState, ErrorState } from '../../components/StateFeedback';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-indigo-100 text-indigo-800',
  dispatched: 'bg-orange-100 text-rk-orange-dark',
  delivered: 'bg-emerald-100 text-rk-green-dark',
  cancelled: 'bg-red-100 text-rk-red',
};

const MyOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [orderDetails, setOrderDetails] = useState({});
  const [detailLoading, setDetailLoading] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchMyOrders();
      setOrders(list);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const toggleOrder = async (orderId) => {
    if (expandedId === orderId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(orderId);
    if (!orderDetails[orderId]) {
      setDetailLoading(orderId);
      try {
        const detail = await fetchOrderById(orderId);
        setOrderDetails((prev) => ({ ...prev, [orderId]: detail }));
      } catch {
        // Keep drawer open cleanly
      } finally {
        setDetailLoading(null);
      }
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-rk-orange">
            Order History
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            My Orders
          </h1>
        </div>
        <Link
          to="/products"
          className="rounded-xl bg-rk-green px-4 py-2 text-xs font-bold text-white hover:bg-rk-green-dark"
        >
          Shop More
        </Link>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex justify-center py-14">
            <Loader2 className="h-8 w-8 animate-spin text-rk-green" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={loadOrders} />
        ) : orders.length === 0 ? (
          <EmptyState
            title="You haven't placed any orders yet"
            description="Browse RK MART groceries and place your first Cash on Delivery order."
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const isOpen = expandedId === order._id;
              const detail = orderDetails[order._id];

              return (
                <div
                  key={order._id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleOrder(order._id)}
                    className="flex w-full flex-wrap items-center justify-between gap-4 p-5 text-left transition hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rk-green-light text-rk-green">
                        <Package className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-mono text-sm font-extrabold text-slate-900">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(order.createdAt).toLocaleString('en-PK')} •{' '}
                          {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                          STATUS_BADGE[order.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="text-base font-extrabold text-rk-green">
                        {formatPKR(order.totalAmount)}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-slate-100 bg-rk-bg/60 p-5">
                      {detailLoading === order._id ? (
                        <div className="flex justify-center py-4">
                          <Loader2 className="h-5 w-5 animate-spin text-rk-green" />
                        </div>
                      ) : detail ? (
                        <div className="grid gap-6 md:grid-cols-2">
                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                              Items Ordered
                            </h3>
                            <ul className="mt-2.5 space-y-2 text-sm">
                              {detail.items.map((item) => (
                                <li key={item._id} className="flex justify-between">
                                  <span className="text-slate-700">
                                    {item.quantity} × {item.productName}
                                  </span>
                                  <span className="font-semibold text-slate-900">
                                    {formatPKR(item.lineTotal)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            <div className="mt-3 space-y-1 border-t border-slate-200 pt-2.5 text-xs text-slate-600">
                              <div className="flex justify-between">
                                <span>Subtotal</span>
                                <span>{formatPKR(order.subtotal)}</span>
                              </div>
                              {order.discountAmount > 0 && (
                                <div className="flex justify-between text-rk-green">
                                  <span>Discount</span>
                                  <span>-{formatPKR(order.discountAmount)}</span>
                                </div>
                              )}
                              <div className="flex justify-between">
                                <span>Delivery</span>
                                <span>
                                  {order.deliveryCharge === 0
                                    ? 'FREE'
                                    : formatPKR(order.deliveryCharge)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                              Tracking Timeline
                            </h3>
                            <ol className="mt-2.5 space-y-2.5 border-l-2 border-rk-green/30 pl-4">
                              {(detail.order.statusHistory || []).map((step, i) => (
                                <li key={i} className="text-xs">
                                  <span className="font-bold uppercase text-slate-900">
                                    {step.status}
                                  </span>
                                  <span className="ml-2 text-slate-500">
                                    {new Date(step.changedAt).toLocaleString('en-PK')}
                                  </span>
                                  {step.note && (
                                    <p className="mt-0.5 text-slate-600">{step.note}</p>
                                  )}
                                </li>
                              ))}
                            </ol>

                            <p className="mt-4 text-xs text-slate-600">
                              <strong>Deliver to:</strong> {order.deliveryAddress?.streetAddress},{' '}
                              {order.deliveryAddress?.area}, {order.deliveryAddress?.city}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          Unable to load order details.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyOrdersPage;
