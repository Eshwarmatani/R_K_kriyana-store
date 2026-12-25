import React, { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Loader2, Percent, Settings, X } from 'lucide-react';
import { updatePOSConfigApi } from '../../services/api';

const POSConfigModal = ({ open, onClose, config, userRole, onConfigUpdated }) => {
  const [taxRate, setTaxRate] = useState(config?.taxRate ?? 0);
  const [cashierMaxDiscountPercent, setCashierMaxDiscountPercent] = useState(
    config?.cashierMaxDiscountPercent ?? 10
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const canEdit = ['admin', 'manager'].includes(userRole);

  useEffect(() => {
    if (open && config) {
      setTaxRate(config.taxRate ?? 0);
      setCashierMaxDiscountPercent(config.cashierMaxDiscountPercent ?? 10);
      setMsg({ type: '', text: '' });
    }
  }, [open, config]);

  if (!open) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await updatePOSConfigApi({
        taxRate: Number(taxRate),
        cashierMaxDiscountPercent: Number(cashierMaxDiscountPercent),
      });
      setMsg({ type: 'success', text: res.message || 'POS configuration saved.' });
      if (onConfigUpdated) onConfigUpdated(res.config);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to save POS configuration.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 print:hidden">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-rk-green" />
            <h2 className="text-base font-extrabold text-slate-900">
              POS Tax, Discount &amp; Payment Configuration
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {msg.text && (
          <div
            className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
              msg.type === 'error'
                ? 'bg-red-50 text-rk-red'
                : 'bg-rk-green-light text-rk-green-dark'
            }`}
          >
            {msg.text}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-rk-bg p-3.5 space-y-3">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Percent className="h-3.5 w-3.5 text-rk-green" />
              Tax &amp; Discount Rules
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">
                  POS Sales Tax / GST (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  step="0.5"
                  disabled={!canEdit}
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Cashier Max Discount (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  disabled={!canEdit}
                  value={cashierMaxDiscountPercent}
                  onChange={(e) => setCashierMaxDiscountPercent(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold disabled:bg-slate-100"
                />
              </div>
            </div>
            {!canEdit && (
              <p className="text-[11px] text-slate-500">
                Only Managers or Admins can modify tax rate and cashier discount limits.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
              <CreditCard className="h-3.5 w-3.5 text-rk-orange" />
              POS Payment Methods Status
            </p>
            <div className="space-y-2">
              {(config?.paymentMethods || []).map((pm) => (
                <div
                  key={pm.id}
                  className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">{pm.label}</p>
                    <p className="text-[11px] text-slate-500">{pm.description}</p>
                  </div>
                  {pm.configured ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-rk-green-dark">
                      <CheckCircle2 className="h-3 w-3" /> Active
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      Not Configured
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Close
            </button>
            {canEdit && (
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rk-green px-4 py-2 text-xs font-bold text-white hover:bg-rk-green-dark disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Settings
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default POSConfigModal;
