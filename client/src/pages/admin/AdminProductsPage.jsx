import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  Loader2,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  archiveProductApi,
  createProductApi,
  fetchAllCategoriesAdmin,
  fetchProducts,
  updateProductApi,
} from '../../services/api';
import { formatPKR } from '../../utils/formatCurrency';

const EMPTY_FORM = {
  name: '',
  sku: '',
  barcode: '',
  description: '',
  category: '',
  brand: '',
  unit: 'pcs',
  packSize: '',
  purchasePrice: '',
  sellingPrice: '',
  discountType: 'none',
  discountValue: 0,
  stockQuantity: 0,
  minStockLevel: 5,
  expiryDate: '',
  imageUrl: '',
  isFeatured: false,
  isBestSeller: false,
  isNewArrival: false,
  isActive: true,
};

const AdminProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catList] = await Promise.all([
        fetchProducts({ includeInactive: 'true', limit: 100, q: search.trim() }),
        fetchAllCategoriesAdmin(),
      ]);
      setProducts(prodRes.products);
      setCategories(catList);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to load products.',
      });
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, category: categories[0]?._id || '' });
    setModalOpen(true);
    setMsg({ type: '', text: '' });
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name || '',
      sku: p.sku || '',
      barcode: p.barcode || '',
      description: p.description || '',
      category: p.category?._id || '',
      brand: p.brand || '',
      unit: p.unit || 'pcs',
      packSize: p.packSize || '',
      purchasePrice: p.purchasePrice ?? '',
      sellingPrice: p.sellingPrice ?? '',
      discountType: p.discountType || 'none',
      discountValue: p.discountValue ?? 0,
      stockQuantity: p.stockQuantity ?? 0,
      minStockLevel: p.minStockLevel ?? 5,
      expiryDate: p.expiryDate ? p.expiryDate.slice(0, 10) : '',
      imageUrl: p.images?.[0] || '',
      isFeatured: Boolean(p.isFeatured),
      isBestSeller: Boolean(p.isBestSeller),
      isNewArrival: Boolean(p.isNewArrival),
      isActive: Boolean(p.isActive),
    });
    setModalOpen(true);
    setMsg({ type: '', text: '' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim().toUpperCase(),
      barcode: form.barcode.trim() || undefined,
      description: form.description.trim(),
      category: form.category,
      brand: form.brand.trim(),
      unit: form.unit,
      packSize: form.packSize.trim(),
      purchasePrice: Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      discountType: form.discountType,
      discountValue: Number(form.discountValue) || 0,
      minStockLevel: Number(form.minStockLevel) || 0,
      expiryDate: form.expiryDate || null,
      images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
      isFeatured: form.isFeatured,
      isBestSeller: form.isBestSeller,
      isNewArrival: form.isNewArrival,
      isActive: form.isActive,
      ...(editingId ? {} : { stockQuantity: Number(form.stockQuantity) || 0 }),
    };

    try {
      if (editingId) {
        await updateProductApi(editingId, payload);
        setMsg({ type: 'success', text: 'Product updated successfully.' });
      } else {
        await createProductApi(payload);
        setMsg({ type: 'success', text: 'Product created successfully.' });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to save product.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (product) => {
    if (!window.confirm(`Archive "${product.name}"? It will be hidden from the storefront.`)) {
      return;
    }
    try {
      await archiveProductApi(product._id);
      setMsg({ type: 'success', text: `"${product.name}" archived.` });
      await loadData();
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to archive product.',
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Product Management
          </h1>
          <p className="text-sm text-slate-500">
            Manage SKUs, barcodes, PKR pricing, discounts, and store visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rk-green px-4 py-2.5 text-xs font-bold text-white hover:bg-rk-green-dark"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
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

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, SKU, or barcode..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-rk-green focus:outline-none"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
          </div>
        ) : (
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU / Barcode</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Cost</th>
                <th className="px-4 py-3 text-right">Selling</th>
                <th className="px-4 py-3 text-center">Stock</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{p.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {p.brand || 'Unbranded'} {p.packSize ? `• ${p.packSize}` : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    <p>{p.sku}</p>
                    <p className="text-[10px] text-slate-400">{p.barcode || '—'}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {p.category?.name || '—'}
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-slate-600">
                    {formatPKR(p.purchasePrice)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs">
                    <span className="font-bold text-rk-green">
                      {formatPKR(p.effectivePrice ?? p.sellingPrice)}
                    </span>
                    {p.effectivePrice < p.sellingPrice && (
                      <span className="block text-[10px] text-slate-400 line-through">
                        {formatPKR(p.sellingPrice)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        p.stockQuantity === 0
                          ? 'bg-red-100 text-rk-red'
                          : p.stockQuantity <= p.minStockLevel
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-rk-green-dark'
                      }`}
                    >
                      {p.stockQuantity}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        p.isActive
                          ? 'bg-emerald-50 text-rk-green'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rk-green hover:text-rk-green"
                        title="Edit product"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArchive(p)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-red-300 hover:text-rk-red"
                        title="Archive product"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-600">Product Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">SKU *</label>
                <input
                  type="text"
                  required
                  value={form.sku}
                  onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm uppercase"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Barcode (optional)</label>
                <input
                  type="text"
                  value={form.barcode}
                  onChange={(e) => setForm((f) => ({ ...f, barcode: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Category *</label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Brand</label>
                <input
                  type="text"
                  value={form.brand}
                  onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Unit</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {['pcs', 'kg', 'g', 'L', 'ml', 'pack', 'dozen', 'bottle', 'box'].map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Pack Size</label>
                <input
                  type="text"
                  placeholder="e.g. 1 kg, 500 ml"
                  value={form.packSize}
                  onChange={(e) => setForm((f) => ({ ...f, packSize: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Purchase Price (Rs.) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.purchasePrice}
                  onChange={(e) => setForm((f) => ({ ...f, purchasePrice: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Selling Price (Rs.) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.sellingPrice}
                  onChange={(e) => setForm((f) => ({ ...f, sellingPrice: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Discount Type</label>
                <select
                  value={form.discountType}
                  onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="none">None</option>
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (Rs.)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Discount Value</label>
                <input
                  type="number"
                  min="0"
                  value={form.discountValue}
                  onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              {!editingId && (
                <div>
                  <label className="text-xs font-bold text-slate-600">Opening Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={form.stockQuantity}
                    onChange={(e) => setForm((f) => ({ ...f, stockQuantity: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="text-xs font-bold text-slate-600">Min Stock Alert Level</label>
                <input
                  type="number"
                  min="0"
                  value={form.minStockLevel}
                  onChange={(e) => setForm((f) => ({ ...f, minStockLevel: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Expiry Date (optional)</label>
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-600">
                  Image URL (Cloudinary optional)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={form.imageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-600">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-4 sm:col-span-2">
                {[
                  ['isActive', 'Active'],
                  ['isFeatured', 'Featured'],
                  ['isBestSeller', 'Best Seller'],
                  ['isNewArrival', 'New Arrival'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form[key]}
                      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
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
                  {editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductsPage;
