import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  createCategoryApi,
  deleteCategoryApi,
  fetchAllCategoriesAdmin,
  updateCategoryApi,
} from '../../services/api';
import { CategoryAvatar } from '../../components/CategoryVisual';

const EMPTY = { name: '', description: '', image: '', sortOrder: 0, isActive: true };

const AdminCategoriesPage = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCategories(await fetchAllCategoriesAdmin());
    } catch (err) {
      setMsg({ type: 'error', text: err?.response?.data?.message || 'Failed to load categories.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      if (editingId) {
        await updateCategoryApi(editingId, { ...form, sortOrder: Number(form.sortOrder) || 0 });
        setMsg({ type: 'success', text: 'Category updated.' });
      } else {
        await createCategoryApi({ ...form, sortOrder: Number(form.sortOrder) || 0 });
        setMsg({ type: 'success', text: 'Category created.' });
      }
      setForm(EMPTY);
      setEditingId(null);
      await load();
    } catch (err) {
      setMsg({ type: 'error', text: err?.response?.data?.message || 'Failed to save category.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setMsg({ type: '', text: '' });
    try {
      await deleteCategoryApi(cat._id);
      setMsg({ type: 'success', text: `Category "${cat.name}" deleted.` });
      await load();
    } catch (err) {
      setMsg({ type: 'error', text: err?.response?.data?.message || 'Cannot delete category.' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Category Management</h1>
        <p className="text-sm text-slate-500">
          Safe deletion prevents removing categories that still hold active products.
        </p>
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

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4"
        >
          <h2 className="text-base font-extrabold text-slate-900">
            {editingId ? 'Edit Category' : 'Add Category'}
          </h2>
          <div>
            <label className="text-xs font-bold text-slate-600">Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Image URL (optional)</label>
            <input
              type="url"
              value={form.image}
              onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Sort Order</label>
            <input
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            Active on storefront
          </label>
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rk-green px-4 py-2.5 text-xs font-bold text-white hover:bg-rk-green-dark disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              {editingId ? 'Update' : 'Add Category'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY);
                }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-3 lg:col-span-8">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
            </div>
          ) : (
            categories.map((cat) => (
              <div
                key={cat._id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center gap-3.5">
                  <CategoryAvatar slug={cat.slug} size="sm" />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{cat.name}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          cat.isActive
                            ? 'bg-emerald-50 text-rk-green'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {cat.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {cat.description || `slug: ${cat.slug}`}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(cat._id);
                      setForm({
                        name: cat.name,
                        description: cat.description || '',
                        image: cat.image || '',
                        sortOrder: cat.sortOrder || 0,
                        isActive: Boolean(cat.isActive),
                      });
                    }}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-rk-green hover:text-rk-green"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-red-300 hover:text-rk-red"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminCategoriesPage;
