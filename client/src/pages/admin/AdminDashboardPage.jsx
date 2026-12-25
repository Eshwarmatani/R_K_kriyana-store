import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  Calendar,
  Clock,
  Loader2,
  Package,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchAdminDashboard } from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';
import { ErrorState } from '../../components/StateFeedback';

const STATUS_STYLE = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-indigo-100 text-indigo-800',
  dispatched: 'bg-orange-100 text-rk-orange-dark',
  delivered: 'bg-emerald-100 text-rk-green-dark',
  cancelled: 'bg-red-100 text-rk-red',
};

const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminDashboard();
      setData(res);
    } catch (err) {
      setError(
        err?.response?.data?.message || 'Failed to load dashboard analytics.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-rk-green" />
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error} onRetry={loadDashboard} />;
  }

  const { stats, salesChart, recentOrders, topSellingProducts } = data;

  const kpis = [
    {
      label: 'Total Sales (Online + POS)',
      value: formatPKR(stats.totalSales),
      sub: `Online ${formatPKR(stats.totalOnlineSales)} • POS ${formatPKR(stats.totalPosSales)}`,
      icon: Banknote,
      accent: 'bg-rk-green-light text-rk-green',
    },
    {
      label: "Today's Sales",
      value: formatPKR(stats.todaysSales),
      sub: 'Live from database',
      icon: TrendingUp,
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Monthly Sales',
      value: formatPKR(stats.monthlySales),
      sub: 'Current calendar month',
      icon: Calendar,
      accent: 'bg-rk-orange-light text-rk-orange-dark',
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders,
      sub: `${stats.pendingOrders} pending confirmation`,
      icon: ShoppingCart,
      accent: 'bg-blue-50 text-blue-700',
    },
    {
      label: 'Pending Orders',
      value: stats.pendingOrders,
      sub: 'Action required',
      icon: Clock,
      accent: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Total Customers',
      value: stats.totalCustomers,
      sub: 'Registered customer accounts',
      icon: Users,
      accent: 'bg-teal-50 text-teal-700',
    },
    {
      label: 'Active Products',
      value: stats.totalProducts,
      sub: `${stats.outOfStockProducts} out of stock`,
      icon: Package,
      accent: 'bg-slate-100 text-slate-700',
    },
    {
      label: 'Low-Stock Alerts',
      value: stats.lowStockProducts,
      sub: 'At or below minimum level',
      icon: AlertTriangle,
      accent: stats.lowStockProducts > 0 ? 'bg-red-50 text-rk-red' : 'bg-emerald-50 text-rk-green',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Dashboard Overview
          </h1>
          <p className="text-sm text-slate-500">
            Real-time store metrics calculated directly from MongoDB.
          </p>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-rk-green hover:text-rk-green"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                  {kpi.value}
                </p>
              </div>
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${kpi.accent}`}>
                <kpi.icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Chart + Top Sellers */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
          <h2 className="text-base font-extrabold text-slate-900">
            Last 7 Days Sales (Online vs. POS)
          </h2>
          <p className="text-xs text-slate-500">Values in PKR (Rs.)</p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => formatPKR(val)} />
                <Legend />
                <Bar dataKey="online" name="Online Orders" fill="#087C45" radius={[6, 6, 0, 0]} />
                <Bar dataKey="pos" name="POS Sales" fill="#F58220" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              Top-Selling Products
            </h2>
            <Link to="/admin/products" className="text-xs font-bold text-rk-green hover:underline">
              Manage
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {topSellingProducts.length === 0 ? (
              <p className="text-sm text-slate-500">No products yet.</p>
            ) : (
              topSellingProducts.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-rk-bg px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">{p.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {p.category?.name || 'General'} • Stock: {p.stockQuantity}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-extrabold text-rk-green">
                      {formatPKR(p.sellingPrice)}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500">
                      {p.totalSold} sold
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900">Recent Online Orders</h2>
          <Link to="/admin/orders" className="text-xs font-bold text-rk-green hover:underline">
            View All Orders
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          {recentOrders.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No online orders have been placed yet.
            </p>
          ) : (
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Order #</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Payment</th>
                  <th className="py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-slate-900">
                      {ord.orderNumber}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-700">{ord.customerName}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          STATUS_STYLE[ord.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs uppercase text-slate-600">
                      {ord.paymentStatus}
                    </td>
                    <td className="py-3 text-right text-xs font-extrabold text-rk-green">
                      {formatPKR(ord.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
