import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  ClipboardList,
  Eye,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import {
  createSupplierApi,
  deleteSupplierApi,
  fetchSupplierByIdAdmin,
  fetchSuppliersAdmin,
  updateSupplierApi,
} from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';
import { ErrorState } from '../../components/StateFeedback';

const EMPTY_FORM = {
  name: '',
  companyName: '',
  contactPerson: '',
  phone: '',
  email: '',
  city: '',
  address: '',
  balance: 0,
  notes: '',
  isActive: true,
};

const PO_STATUS_BADGE = {
  draft: 'bg-slate-100 text-slate-700',
  ordered: 'bg-blue-100 text-blue-800',
  partially_received: 'bg-amber-100 text-amber-800',
  received: 'bg-emerald-100 text-rk-green-dark',
  cancelled: 'bg-red-100 text-rk-red',
};

const AdminSuppliersPage = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [search, setSearch] = useState('');
  const [includeInactive, setIncludeInactive] = useState(true);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Detail & Purchase History Modal
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchSuppliersAdmin({
        includeInactive: includeInactive ? 'true' : 'false',
        q: search.trim(),
      });
      setSuppliers(list);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load suppliers.');
    } finally {
      setLoading(false);
    }
  }, [includeInactive, search]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const stats = useMemo(() => {
    const activeCount = suppliers.filter((s) => s.isActive).length;
    const totalBalance = suppliers.reduce((sum, s) => sum + (Number(s.balance) || 0), 0);
    return {
      total: suppliers.length,
      active: activeCount,
      totalBalance,
    };
  }, [suppliers]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setMsg({ type: '', text: '' });
    setModalOpen(true);
  };

  const openEdit = (supplier) => {
    setEditingId(supplier._id);
    setForm({
      name: supplier.name || '',
      companyName: supplier.companyName || '',
      contactPerson: supplier.contactPerson || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      city: supplier.city || '',
      address: supplier.address || '',
      balance: supplier.balance ?? 0,
      notes: supplier.notes || '',
      isActive: supplier.isActive !== false,
    });
    setMsg({ type: '', text: '' });
    setModalOpen(true);
  };

  const openDetail = async (supplierId) => {
    setDetailLoading(true);
    setDetailData(null);
    try {
      const res = await fetchSupplierByIdAdmin(supplierId);
      setDetailData(res);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Could not load supplier purchase history.',
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const payload = {
        ...form,
        balance: Number(form.balance) || 0,
      };
      if (editingId) {
        const res = await updateSupplierApi(editingId, payload);
        setMsg({ type: 'success', text: res.message || 'Supplier updated.' });
      } else {
        const res = await createSupplierApi(payload);
        setMsg({ type: 'success', text: res.message || 'Supplier created.' });
      }
      setModalOpen(false);
      await loadSuppliers();
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to save supplier.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (supplier) => {
    if (
      !window.confirm(
        `Remove supplier "${supplier.name}"? Suppliers with purchase history will be deactivated safely.`
      )
    ) {
      return;
    }
    setMsg({ type: '', text: '' });
    try {
      const res = await deleteSupplierApi(supplier._id);
      setMsg({ type: 'success', text: res.message || 'Supplier removed.' });
      await loadSuppliers();
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to delete supplier.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Supplier Management</h1>
          <p className="text-sm text-slate-500">
            Manage store vendors, contact directories, payable balances, and purchase history.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/admin/purchases"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-rk-green hover:text-rk-green"
          >
            <ClipboardList className="h-4 w-4" />
            Purchase Orders
          </Link>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rk-green px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rk-green-dark"
          >
            <Plus className="h-4 w-4" />
            Add Supplier
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Total Suppliers</span>
            <Truck className="h-4 w-4 text-rk-green" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Active Vendors</span>
            <Building2 className="h-4 w-4 text-rk-orange" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.active}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Total Payable Balance</span>
            <Wallet className="h-4 w-4 text-rk-red" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-rk-orange-dark">
            {formatPKR(stats.totalBalance)}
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

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by supplier name, company, phone, or city..."
            className="w-full rounded-xl border border-slate-200 bg-rk-bg py-2 pl-9 pr-3 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
          />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(e) => setIncludeInactive(e.target.checked)}
            className="accent-rk-green"
          />
          Show Inactive Suppliers
        </label>
      </div>

      {/* Suppliers Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        {error ? (
          <div className="p-6">
            <ErrorState message={error} onRetry={loadSuppliers} />
          </div>
        ) : loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
          </div>
        ) : suppliers.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            No suppliers found. Click &ldquo;Add Supplier&rdquo; to register your first vendor.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Supplier / Company</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3 text-right">Payable Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {suppliers.map((sup) => (
                <tr key={sup._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{sup.name}</p>
                    {sup.companyName && (
                      <p className="text-xs text-slate-500">{sup.companyName}</p>
                    )}
                    {sup.contactPerson && (
                      <p className="text-[11px] text-slate-400">
                        Rep: {sup.contactPerson}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <Phone className="h-3.5 w-3.5 text-rk-green" />
                      {sup.phone}
                    </p>
                    {sup.email && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-slate-500">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        {sup.email}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {sup.city || sup.address ? (
                      <span className="inline-flex items-start gap-1">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>
                          {[sup.city, sup.address].filter(Boolean).join(' • ')}
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`text-xs font-extrabold ${
                        Number(sup.balance) > 0 ? 'text-rk-orange-dark' : 'text-rk-green'
                      }`}
                    >
                      {formatPKR(sup.balance || 0)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        sup.isActive
                          ? 'bg-emerald-100 text-rk-green-dark'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {sup.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openDetail(sup._id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-rk-green hover:text-rk-green"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        History
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(sup)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rk-green hover:text-rk-green"
                        title="Edit supplier"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(sup)}
                        className="rounded-lg border border-red-200 p-1.5 text-rk-red hover:bg-red-50"
                        title="Delete or deactivate supplier"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit Supplier Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingId ? 'Edit Supplier' : 'Add New Supplier'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Supplier Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Al-Madina Distributors"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Company Name</label>
                  <input
                    type="text"
                    value={form.companyName}
                    onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
                    placeholder="Optional business title"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Contact Person</label>
                  <input
                    type="text"
                    value={form.contactPerson}
                    onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))}
                    placeholder="Sales rep name"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Phone *</label>
                  <input
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="03001234567"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="vendor@example.pk"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    placeholder="Karachi, Lahore..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Payable Balance (Rs.)</label>
                  <input
                    type="number"
                    value={form.balance}
                    onChange={(e) => setForm((f) => ({ ...f, balance: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                      className="accent-rk-green"
                    />
                    Active Supplier
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="Market, plot, street..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Payment terms, delivery schedule..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rk-green px-5 py-2 text-xs font-bold text-white hover:bg-rk-green-dark disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Create Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Purchase History Modal */}
      {(detailData || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            {detailLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
              </div>
            ) : (
              detailData && (
                <div className="space-y-4">
                  <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-rk-green">
                        Supplier Profile &amp; Purchase History
                      </p>
                      <h2 className="mt-0.5 text-xl font-extrabold text-slate-900">
                        {detailData.supplier.name}
                      </h2>
                      {detailData.supplier.companyName && (
                        <p className="text-xs text-slate-500">{detailData.supplier.companyName}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailData(null)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="grid gap-3 rounded-xl bg-rk-bg p-4 text-xs sm:grid-cols-2">
                    <div className="space-y-1">
                      <p>
                        <strong>Phone:</strong> {detailData.supplier.phone}
                      </p>
                      <p>
                        <strong>Contact Rep:</strong> {detailData.supplier.contactPerson || '—'}
                      </p>
                      <p>
                        <strong>Email:</strong> {detailData.supplier.email || '—'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p>
                        <strong>City:</strong> {detailData.supplier.city || '—'}
                      </p>
                      <p>
                        <strong>Address:</strong> {detailData.supplier.address || '—'}
                      </p>
                      <p>
                        <strong>Current Payable Balance:</strong>{' '}
                        <span className="font-extrabold text-rk-orange-dark">
                          {formatPKR(detailData.supplier.balance || 0)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        Purchase Orders ({detailData.purchases?.length || 0})
                      </h3>
                      <Link
                        to="/admin/purchases"
                        className="text-xs font-bold text-rk-green hover:underline"
                      >
                        Manage in Purchases →
                      </Link>
                    </div>
                    {!detailData.purchases || detailData.purchases.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
                        No purchase orders recorded with this supplier yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                        {detailData.purchases.map((po) => (
                          <div
                            key={po._id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <span className="font-mono font-bold text-slate-900">
                                {po.purchaseNumber}
                              </span>
                              <span className="ml-2 text-slate-500">
                                {new Date(po.createdAt).toLocaleDateString('en-PK')}
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  PO_STATUS_BADGE[po.status] || 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {po.status.replace('_', ' ')}
                              </span>
                              <span className="font-extrabold text-rk-green">
                                {formatPKR(po.totalAmount)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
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

export default AdminSuppliersPage;
