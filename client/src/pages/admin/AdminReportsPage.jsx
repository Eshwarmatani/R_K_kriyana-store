import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Calendar,
  ClipboardList,
  Download,
  Loader2,
  Package,
  RefreshCw,
  ScanBarcode,
  ShoppingCart,
  TrendingUp,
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
import {
  fetchInventoryReport,
  fetchOnlineOrdersReport,
  fetchPOSReport,
  fetchProductSalesReport,
  fetchPurchasesReport,
  fetchSalesAndProfitReport,
} from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';
import { exportToCsv } from '../../utils/csvExport';
import { ErrorState } from '../../components/StateFeedback';

const REPORT_TABS = [
  { id: 'daily', label: 'Daily Sales', icon: BarChart3, usesDates: true },
  { id: 'weekly', label: 'Weekly Sales', icon: BarChart3, usesDates: true },
  { id: 'monthly', label: 'Monthly Sales', icon: BarChart3, usesDates: true },
  { id: 'profit', label: 'Profit Report', icon: TrendingUp, usesDates: true },
  { id: 'products', label: 'Product Sales', icon: Package, usesDates: true },
  { id: 'inventory', label: 'Inventory Valuation', icon: Boxes, usesDates: false },
  { id: 'low_stock', label: 'Low-Stock Report', icon: AlertTriangle, usesDates: false },
  { id: 'purchases', label: 'Purchase Report', icon: ClipboardList, usesDates: true },
  { id: 'pos', label: 'POS Sales', icon: ScanBarcode, usesDates: true },
  { id: 'orders', label: 'Online Orders', icon: ShoppingCart, usesDates: true },
];

const toDateInput = (d) => d.toISOString().slice(0, 10);

const AdminReportsPage = () => {
  const [activeReport, setActiveReport] = useState('daily');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return toDateInput(d);
  });
  const [endDate, setEndDate] = useState(() => toDateInput(new Date()));

  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const applyPreset = (preset) => {
    const now = new Date();
    const end = toDateInput(now);
    if (preset === 'today') {
      setStartDate(end);
      setEndDate(end);
    } else if (preset === '7d') {
      const s = new Date(now);
      s.setDate(s.getDate() - 6);
      setStartDate(toDateInput(s));
      setEndDate(end);
    } else if (preset === '30d') {
      const s = new Date(now);
      s.setDate(s.getDate() - 29);
      setStartDate(toDateInput(s));
      setEndDate(end);
    } else if (preset === 'month') {
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(toDateInput(s));
      setEndDate(end);
    } else if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    }
  };

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const dateParams = { startDate, endDate };
      let res = null;
      if (['daily', 'weekly', 'monthly', 'profit'].includes(activeReport)) {
        const granularity =
          activeReport === 'weekly'
            ? 'weekly'
            : activeReport === 'monthly'
            ? 'monthly'
            : 'daily';
        res = await fetchSalesAndProfitReport({ ...dateParams, granularity });
      } else if (activeReport === 'products') {
        res = await fetchProductSalesReport(dateParams);
      } else if (activeReport === 'inventory') {
        res = await fetchInventoryReport({ lowStockOnly: 'false' });
      } else if (activeReport === 'low_stock') {
        res = await fetchInventoryReport({ lowStockOnly: 'true' });
      } else if (activeReport === 'purchases') {
        res = await fetchPurchasesReport(dateParams);
      } else if (activeReport === 'pos') {
        res = await fetchPOSReport(dateParams);
      } else if (activeReport === 'orders') {
        res = await fetchOnlineOrdersReport(dateParams);
      }
      setReportData(res);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to generate report.');
    } finally {
      setLoading(false);
    }
  }, [activeReport, startDate, endDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const currentTabMeta = useMemo(
    () => REPORT_TABS.find((t) => t.id === activeReport) || REPORT_TABS[0],
    [activeReport]
  );

  const handleExportCsv = () => {
    if (!reportData) return;
    const stamp = `${startDate || 'all'}_to_${endDate || 'now'}`;

    if (['daily', 'weekly', 'monthly', 'profit'].includes(activeReport)) {
      exportToCsv(
        `rkmart_${activeReport}_report_${stamp}.csv`,
        [
          { label: 'Period', getValue: (r) => r.period },
          { label: 'Online Orders', getValue: (r) => r.onlineCount },
          { label: 'Online Sales (PKR)', getValue: (r) => r.onlineSales },
          { label: 'POS Receipts', getValue: (r) => r.posCount },
          { label: 'POS Sales (PKR)', getValue: (r) => r.posSales },
          { label: 'Total Sales (PKR)', getValue: (r) => r.totalSales },
          { label: 'Net Product Sales (PKR)', getValue: (r) => r.netProductSales },
          { label: 'COGS (PKR)', getValue: (r) => r.cogs },
          { label: 'Gross Profit (PKR)', getValue: (r) => r.grossProfit },
        ],
        reportData.breakdown || []
      );
      return;
    }

    if (activeReport === 'products') {
      exportToCsv(
        `rkmart_product_sales_${stamp}.csv`,
        [
          { label: 'SKU', getValue: (r) => r.sku },
          { label: 'Product Name', getValue: (r) => r.productName },
          { label: 'Category', getValue: (r) => r.categoryName },
          { label: 'Online Qty', getValue: (r) => r.onlineQty },
          { label: 'POS Qty', getValue: (r) => r.posQty },
          { label: 'Total Qty Sold', getValue: (r) => r.totalQty },
          { label: 'Revenue (PKR)', getValue: (r) => r.revenue },
          { label: 'Cost (PKR)', getValue: (r) => r.cost },
          { label: 'Gross Profit (PKR)', getValue: (r) => r.grossProfit },
          { label: 'Margin (%)', getValue: (r) => r.marginPercent },
          { label: 'Current Stock', getValue: (r) => r.currentStock },
        ],
        reportData.items || []
      );
      return;
    }

    if (['inventory', 'low_stock'].includes(activeReport)) {
      exportToCsv(
        `rkmart_${activeReport}_report.csv`,
        [
          { label: 'SKU', getValue: (r) => r.sku },
          { label: 'Product Name', getValue: (r) => r.name },
          { label: 'Category', getValue: (r) => r.categoryName },
          { label: 'Stock Qty', getValue: (r) => r.stockQuantity },
          { label: 'Min Stock Level', getValue: (r) => r.minStockLevel },
          { label: 'Deficit', getValue: (r) => r.deficit },
          { label: 'Purchase Price (PKR)', getValue: (r) => r.purchasePrice },
          { label: 'Selling Price (PKR)', getValue: (r) => r.sellingPrice },
          { label: 'Cost Value (PKR)', getValue: (r) => r.costValue },
          { label: 'Retail Value (PKR)', getValue: (r) => r.retailValue },
          { label: 'Status', getValue: (r) => r.stockStatus },
          {
            label: 'Expiry Date',
            getValue: (r) => (r.expiryDate ? new Date(r.expiryDate).toLocaleDateString('en-PK') : ''),
          },
        ],
        reportData.items || []
      );
      return;
    }

    if (activeReport === 'purchases') {
      exportToCsv(
        `rkmart_purchase_report_${stamp}.csv`,
        [
          { label: 'PO Number', getValue: (r) => r.purchaseNumber },
          { label: 'Supplier', getValue: (r) => r.supplier?.name || '' },
          { label: 'Phone', getValue: (r) => r.supplier?.phone || '' },
          { label: 'Created Date', getValue: (r) => new Date(r.createdAt).toLocaleDateString('en-PK') },
          { label: 'Status', getValue: (r) => r.status },
          { label: 'Payment Status', getValue: (r) => r.paymentStatus },
          { label: 'Subtotal (PKR)', getValue: (r) => r.subtotal },
          { label: 'Discount (PKR)', getValue: (r) => r.discountAmount },
          { label: 'Total Amount (PKR)', getValue: (r) => r.totalAmount },
          { label: 'Paid Amount (PKR)', getValue: (r) => r.paidAmount },
        ],
        reportData.purchases || []
      );
      return;
    }

    if (activeReport === 'pos') {
      exportToCsv(
        `rkmart_pos_sales_report_${stamp}.csv`,
        [
          { label: 'Receipt Number', getValue: (r) => r.receiptNumber },
          { label: 'Date', getValue: (r) => new Date(r.createdAt).toLocaleString('en-PK') },
          { label: 'Cashier', getValue: (r) => r.cashier?.name || '' },
          { label: 'Items Count', getValue: (r) => r.items?.length || 0 },
          { label: 'Payment Method', getValue: (r) => r.paymentMethod },
          { label: 'Subtotal (PKR)', getValue: (r) => r.subtotal },
          { label: 'Discount (PKR)', getValue: (r) => r.discountAmount },
          { label: 'Tax (PKR)', getValue: (r) => r.taxAmount },
          { label: 'Total (PKR)', getValue: (r) => r.totalAmount },
          { label: 'Status', getValue: (r) => r.status },
        ],
        reportData.sales || []
      );
      return;
    }

    if (activeReport === 'orders') {
      exportToCsv(
        `rkmart_online_orders_report_${stamp}.csv`,
        [
          { label: 'Order Number', getValue: (r) => r.orderNumber },
          { label: 'Date', getValue: (r) => new Date(r.createdAt).toLocaleString('en-PK') },
          { label: 'Customer', getValue: (r) => r.customerName },
          { label: 'Phone', getValue: (r) => r.customerPhone },
          { label: 'City', getValue: (r) => r.deliveryAddress?.city || '' },
          { label: 'Status', getValue: (r) => r.status },
          { label: 'Payment Method', getValue: (r) => r.paymentMethod },
          { label: 'Payment Status', getValue: (r) => r.paymentStatus },
          { label: 'Subtotal (PKR)', getValue: (r) => r.subtotal },
          { label: 'Discount (PKR)', getValue: (r) => r.discountAmount },
          { label: 'Delivery Charge (PKR)', getValue: (r) => r.deliveryCharge },
          { label: 'Total (PKR)', getValue: (r) => r.totalAmount },
        ],
        reportData.orders || []
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Reports &amp; Analytics</h1>
          <p className="text-sm text-slate-500">
            Sales, profit, inventory, low-stock, purchase, POS, and online order reports with CSV
            export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadReport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-rk-green hover:text-rk-green"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            disabled={loading || !reportData}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rk-green px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rk-green-dark disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Report Selector Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
        {REPORT_TABS.map((tab) => {
          const active = activeReport === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveReport(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-rk-green text-white shadow-xs'
                  : 'text-slate-600 hover:bg-rk-bg hover:text-slate-900'
              }`}
            >
              <tab.icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Date Range Filter Bar */}
      {currentTabMeta.usesDates && (
        <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="flex items-center gap-1 text-[11px] font-bold uppercase text-slate-500">
                <Calendar className="h-3 w-3" /> Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 rounded-xl border border-slate-200 bg-rk-bg px-3 py-1.5 text-xs font-semibold text-slate-800"
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-[11px] font-bold uppercase text-slate-500">
                <Calendar className="h-3 w-3" /> End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 rounded-xl border border-slate-200 bg-rk-bg px-3 py-1.5 text-xs font-semibold text-slate-800"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' },
              { id: 'month', label: 'This Month' },
              { id: 'all', label: 'All Time' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className="rounded-lg border border-slate-200 bg-rk-bg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-rk-green hover:text-rk-green"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Report Content */}
      {error ? (
        <ErrorState message={error} onRetry={loadReport} />
      ) : loading ? (
        <div className="flex justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <Loader2 className="h-8 w-8 animate-spin text-rk-green" />
        </div>
      ) : (
        reportData && (
          <div className="space-y-6">
            {/* 1. DAILY / WEEKLY / MONTHLY SALES & PROFIT REPORTS */}
            {['daily', 'weekly', 'monthly', 'profit'].includes(activeReport) && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Total Sales</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-rk-green">
                      {formatPKR(reportData.summary?.totalSales || 0)}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {reportData.summary?.totalTransactions || 0} completed transactions
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Online vs POS</p>
                    <p className="mt-1.5 text-sm font-extrabold text-slate-900">
                      Online: {formatPKR(reportData.summary?.onlineRevenue || 0)}
                    </p>
                    <p className="text-sm font-extrabold text-rk-orange-dark">
                      POS: {formatPKR(reportData.summary?.posRevenue || 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Cost of Goods (COGS)</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                      {formatPKR(reportData.summary?.totalCost || 0)}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Net Product Revenue: {formatPKR(reportData.summary?.netProductRevenue || 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Gross Profit</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-rk-green">
                      {formatPKR(reportData.summary?.grossProfit || 0)}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-slate-600">
                      Gross Margin: {reportData.summary?.grossMarginPercent || 0}%
                    </p>
                  </div>
                </div>

                {/* Chart */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h2 className="text-base font-extrabold text-slate-900">
                    {activeReport === 'profit'
                      ? 'Revenue, COGS & Gross Profit Trend'
                      : `${currentTabMeta.label} Trend (Online vs POS)`}
                  </h2>
                  <p className="text-xs text-slate-500">All amounts in PKR (Rs.)</p>
                  {(reportData.breakdown || []).length === 0 ? (
                    <p className="py-12 text-center text-sm text-slate-500">
                      No sales recorded in the selected date range.
                    </p>
                  ) : (
                    <div className="mt-4 h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={reportData.breakdown}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(val) => formatPKR(val)} />
                          <Legend />
                          {activeReport === 'profit' ? (
                            <>
                              <Bar
                                dataKey="netProductSales"
                                name="Net Product Sales"
                                fill="#087C45"
                                radius={[5, 5, 0, 0]}
                              />
                              <Bar dataKey="cogs" name="COGS" fill="#94a3b8" radius={[5, 5, 0, 0]} />
                              <Bar
                                dataKey="grossProfit"
                                name="Gross Profit"
                                fill="#F58220"
                                radius={[5, 5, 0, 0]}
                              />
                            </>
                          ) : (
                            <>
                              <Bar
                                dataKey="onlineSales"
                                name="Online Sales"
                                fill="#087C45"
                                radius={[5, 5, 0, 0]}
                              />
                              <Bar
                                dataKey="posSales"
                                name="POS Sales"
                                fill="#F58220"
                                radius={[5, 5, 0, 0]}
                              />
                            </>
                          )}
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Breakdown Table */}
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Period</th>
                        <th className="px-4 py-3 text-right">Online (#)</th>
                        <th className="px-4 py-3 text-right">Online Sales</th>
                        <th className="px-4 py-3 text-right">POS (#)</th>
                        <th className="px-4 py-3 text-right">POS Sales</th>
                        <th className="px-4 py-3 text-right">Total Sales</th>
                        <th className="px-4 py-3 text-right">COGS</th>
                        <th className="px-4 py-3 text-right">Gross Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(reportData.breakdown || []).length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-500">
                            No breakdown data for this range.
                          </td>
                        </tr>
                      ) : (
                        reportData.breakdown.map((row) => (
                          <tr key={row.period} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono font-bold text-slate-900">
                              {row.period}
                            </td>
                            <td className="px-4 py-3 text-right">{row.onlineCount}</td>
                            <td className="px-4 py-3 text-right font-semibold">
                              {formatPKR(row.onlineSales)}
                            </td>
                            <td className="px-4 py-3 text-right">{row.posCount}</td>
                            <td className="px-4 py-3 text-right font-semibold">
                              {formatPKR(row.posSales)}
                            </td>
                            <td className="px-4 py-3 text-right font-extrabold text-slate-900">
                              {formatPKR(row.totalSales)}
                            </td>
                            <td className="px-4 py-3 text-right text-slate-600">
                              {formatPKR(row.cogs)}
                            </td>
                            <td className="px-4 py-3 text-right font-extrabold text-rk-green">
                              {formatPKR(row.grossProfit)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* 2. PRODUCT-WISE SALES REPORT */}
            {activeReport === 'products' && (
              <>
                {(reportData.items || []).length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <h2 className="text-base font-extrabold text-slate-900">
                      Top Products by Revenue
                    </h2>
                    <div className="mt-4 h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={(reportData.items || []).slice(0, 8)}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="sku" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(val) => formatPKR(val)} />
                          <Legend />
                          <Bar dataKey="revenue" name="Revenue" fill="#087C45" radius={[5, 5, 0, 0]} />
                          <Bar
                            dataKey="grossProfit"
                            name="Gross Profit"
                            fill="#F58220"
                            radius={[5, 5, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3 text-right">Online Qty</th>
                        <th className="px-4 py-3 text-right">POS Qty</th>
                        <th className="px-4 py-3 text-right">Total Sold</th>
                        <th className="px-4 py-3 text-right">Revenue</th>
                        <th className="px-4 py-3 text-right">Cost</th>
                        <th className="px-4 py-3 text-right">Profit (Margin)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(reportData.items || []).length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-500">
                            No product sales in the selected date range.
                          </td>
                        </tr>
                      ) : (
                        reportData.items.map((item) => (
                          <tr key={item.productId} className="hover:bg-slate-50">
                            <td className="px-4 py-3">
                              <p className="font-bold text-slate-900">{item.productName}</p>
                              <p className="font-mono text-[10px] text-slate-400">{item.sku}</p>
                            </td>
                            <td className="px-4 py-3 text-slate-600">{item.categoryName}</td>
                            <td className="px-4 py-3 text-right">{item.onlineQty}</td>
                            <td className="px-4 py-3 text-right">{item.posQty}</td>
                            <td className="px-4 py-3 text-right font-bold">{item.totalQty}</td>
                            <td className="px-4 py-3 text-right font-extrabold text-slate-900">
                              {formatPKR(item.revenue)}
                            </td>
                            <td className="px-4 py-3 text-right text-slate-600">
                              {formatPKR(item.cost)}
                            </td>
                            <td className="px-4 py-3 text-right font-extrabold text-rk-green">
                              {formatPKR(item.grossProfit)} ({item.marginPercent}%)
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* 3. INVENTORY & LOW-STOCK REPORTS */}
            {['inventory', 'low_stock'].includes(activeReport) && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Active Products</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                      {reportData.summary?.totalProducts || 0}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {reportData.summary?.totalUnits || 0} total units
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Alerts</p>
                    <p className="mt-1.5 text-sm font-extrabold text-amber-700">
                      Low Stock: {reportData.summary?.lowStockCount || 0}
                    </p>
                    <p className="text-sm font-extrabold text-rk-red">
                      Out of Stock: {reportData.summary?.outOfStockCount || 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Cost Valuation</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                      {formatPKR(reportData.summary?.costValuation || 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Retail Valuation</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-rk-green">
                      {formatPKR(reportData.summary?.retailValuation || 0)}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Potential Margin: {formatPKR(reportData.summary?.potentialProfit || 0)}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3 text-right">Stock</th>
                        <th className="px-4 py-3 text-right">Min Level</th>
                        {activeReport === 'low_stock' && (
                          <th className="px-4 py-3 text-right">Deficit</th>
                        )}
                        <th className="px-4 py-3 text-right">Cost Value</th>
                        <th className="px-4 py-3 text-right">Retail Value</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(reportData.items || []).length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-500">
                            No items match this inventory report.
                          </td>
                        </tr>
                      ) : (
                        reportData.items.map((item) => (
                          <tr key={item.productId} className="hover:bg-slate-50">
                            <td className="px-4 py-3">
                              <p className="font-bold text-slate-900">{item.name}</p>
                              <p className="font-mono text-[10px] text-slate-400">{item.sku}</p>
                            </td>
                            <td className="px-4 py-3 text-slate-600">{item.categoryName}</td>
                            <td className="px-4 py-3 text-right font-extrabold">
                              {item.stockQuantity}
                            </td>
                            <td className="px-4 py-3 text-right">{item.minStockLevel}</td>
                            {activeReport === 'low_stock' && (
                              <td className="px-4 py-3 text-right font-extrabold text-rk-red">
                                {item.deficit}
                              </td>
                            )}
                            <td className="px-4 py-3 text-right">{formatPKR(item.costValue)}</td>
                            <td className="px-4 py-3 text-right font-bold text-rk-green">
                              {formatPKR(item.retailValue)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  item.stockStatus === 'Out of Stock'
                                    ? 'bg-red-100 text-rk-red'
                                    : item.stockStatus === 'Low Stock'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-rk-green-dark'
                                }`}
                              >
                                {item.stockStatus}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* 4. PURCHASE REPORT */}
            {activeReport === 'purchases' && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Purchase Orders</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                      {reportData.summary?.totalOrders || 0}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Received: {reportData.summary?.receivedCount || 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Total Cost</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                      {formatPKR(reportData.summary?.totalAmount || 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Paid to Suppliers</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-rk-green">
                      {formatPKR(reportData.summary?.paidAmount || 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Balance Due</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-rk-orange-dark">
                      {formatPKR(reportData.summary?.balanceDue || 0)}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">PO #</th>
                        <th className="px-4 py-3">Supplier</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3 text-right">Paid</th>
                        <th className="px-4 py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(reportData.purchases || []).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-slate-500">
                            No purchase orders in this date range.
                          </td>
                        </tr>
                      ) : (
                        reportData.purchases.map((po) => (
                          <tr key={po._id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono font-bold text-slate-900">
                              {po.purchaseNumber}
                            </td>
                            <td className="px-4 py-3">{po.supplier?.name || 'Supplier'}</td>
                            <td className="px-4 py-3 text-slate-500">
                              {new Date(po.createdAt).toLocaleDateString('en-PK')}
                            </td>
                            <td className="px-4 py-3 uppercase">{po.status.replace('_', ' ')}</td>
                            <td className="px-4 py-3 uppercase">{po.paymentStatus}</td>
                            <td className="px-4 py-3 text-right">{formatPKR(po.paidAmount)}</td>
                            <td className="px-4 py-3 text-right font-extrabold text-rk-green">
                              {formatPKR(po.totalAmount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* 5. POS SALES REPORT */}
            {activeReport === 'pos' && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">POS Receipts</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                      {reportData.summary?.completedCount || 0}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Refunded: {reportData.summary?.refundedCount || 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">POS Revenue</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-rk-green">
                      {formatPKR(reportData.summary?.totalRevenue || 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Discounts Given</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-rk-orange-dark">
                      {formatPKR(reportData.summary?.totalDiscount || 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Tax Collected</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                      {formatPKR(reportData.summary?.totalTax || 0)}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Receipt #</th>
                        <th className="px-4 py-3">Cashier</th>
                        <th className="px-4 py-3">Date &amp; Time</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Discount</th>
                        <th className="px-4 py-3 text-right">Tax</th>
                        <th className="px-4 py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(reportData.sales || []).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-slate-500">
                            No POS receipts in this date range.
                          </td>
                        </tr>
                      ) : (
                        reportData.sales.map((s) => (
                          <tr key={s._id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono font-bold text-slate-900">
                              {s.receiptNumber}
                            </td>
                            <td className="px-4 py-3">{s.cashier?.name || 'Cashier'}</td>
                            <td className="px-4 py-3 text-slate-500">
                              {new Date(s.createdAt).toLocaleString('en-PK')}
                            </td>
                            <td className="px-4 py-3 uppercase">{s.status}</td>
                            <td className="px-4 py-3 text-right">{formatPKR(s.discountAmount)}</td>
                            <td className="px-4 py-3 text-right">{formatPKR(s.taxAmount)}</td>
                            <td className="px-4 py-3 text-right font-extrabold text-rk-green">
                              {formatPKR(s.totalAmount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* 6. ONLINE ORDER REPORT */}
            {activeReport === 'orders' && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Total Orders</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                      {reportData.summary?.totalOrders || 0}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Delivered: {reportData.summary?.deliveredCount || 0} • Cancelled:{' '}
                      {reportData.summary?.cancelledCount || 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Online Revenue</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-rk-green">
                      {formatPKR(reportData.summary?.totalRevenue || 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Delivery Fees</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                      {formatPKR(reportData.summary?.totalDelivery || 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-xs font-bold uppercase text-slate-500">Coupon Discounts</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-rk-orange-dark">
                      {formatPKR(reportData.summary?.totalDiscount || 0)}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Order #</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">City</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(reportData.orders || []).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-slate-500">
                            No online orders in this date range.
                          </td>
                        </tr>
                      ) : (
                        reportData.orders.map((ord) => (
                          <tr key={ord._id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono font-bold text-slate-900">
                              {ord.orderNumber}
                            </td>
                            <td className="px-4 py-3">{ord.customerName}</td>
                            <td className="px-4 py-3 text-slate-500">
                              {ord.deliveryAddress?.city || '—'}
                            </td>
                            <td className="px-4 py-3 text-slate-500">
                              {new Date(ord.createdAt).toLocaleDateString('en-PK')}
                            </td>
                            <td className="px-4 py-3 uppercase">{ord.status}</td>
                            <td className="px-4 py-3 uppercase">
                              {ord.paymentMethod} • {ord.paymentStatus}
                            </td>
                            <td className="px-4 py-3 text-right font-extrabold text-rk-green">
                              {formatPKR(ord.totalAmount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )
      )}
    </div>
  );
};

export default AdminReportsPage;
