import React from 'react';
import { CheckCircle2, Printer, RotateCcw, X } from 'lucide-react';
import { formatPKR } from '../../utils/formatCurrency';

const POSReceiptModal = ({ sale, onClose }) => {
  if (!sale) return null;

  const isRefunded = sale.status === 'refunded';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 print:static print:bg-white print:p-0">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl print:max-h-none print:max-w-[80mm] print:rounded-none print:p-2 print:shadow-none">
        {/* Top Modal Controls (hidden on print) */}
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-rk-green" />
            <span className="text-sm font-bold text-slate-900">
              {isRefunded ? 'POS Receipt (Refunded)' : 'POS Sale Receipt'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close receipt"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Printable Thermal-Style Receipt */}
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 font-mono text-xs text-slate-900 print:border-none print:bg-white print:p-0">
          <div className="border-b border-dashed border-slate-300 pb-3 text-center">
            <p className="text-base font-extrabold tracking-wide text-rk-green print:text-black">
              RK MART
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Everyday Needs, Just a Click Away
            </p>
            <p className="mt-1 text-[10px] text-slate-500">
              Kiryana &amp; Convenience Store • Pakistan
            </p>
            {isRefunded && (
              <span className="mt-2 inline-block rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rk-red">
                REFUNDED RECEIPT
              </span>
            )}
          </div>

          <div className="space-y-1 border-b border-dashed border-slate-300 py-2.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">Receipt #:</span>
              <span className="font-bold">{sale.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date:</span>
              <span>{new Date(sale.createdAt).toLocaleString('en-PK')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Cashier:</span>
              <span>{sale.cashier?.name || 'Store Cashier'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment:</span>
              <span className="uppercase">{sale.paymentMethod || 'cash'}</span>
            </div>
          </div>

          {/* Items */}
          <div className="border-b border-dashed border-slate-300 py-2.5">
            <div className="mb-1.5 flex justify-between text-[10px] font-bold uppercase text-slate-500">
              <span>Item</span>
              <span>Total</span>
            </div>
            <div className="space-y-2">
              {(sale.items || []).map((item, idx) => (
                <div key={`${item.sku}-${idx}`}>
                  <div className="flex justify-between gap-2 font-semibold">
                    <span className="truncate">{item.productName}</span>
                    <span className="shrink-0">{formatPKR(item.lineTotal)}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {item.quantity} × {formatPKR(item.unitPrice)} ({item.sku})
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="space-y-1 border-b border-dashed border-slate-300 py-2.5 text-[11px]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatPKR(sale.subtotal)}</span>
            </div>
            {Number(sale.discountAmount) > 0 && (
              <div className="flex justify-between text-rk-orange-dark">
                <span>Discount</span>
                <span>-{formatPKR(sale.discountAmount)}</span>
              </div>
            )}
            {Number(sale.taxAmount) > 0 && (
              <div className="flex justify-between">
                <span>Tax ({sale.taxRate || 0}%)</span>
                <span>{formatPKR(sale.taxAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-300 pt-1.5 text-sm font-extrabold">
              <span>TOTAL</span>
              <span>{formatPKR(sale.totalAmount)}</span>
            </div>
            <div className="flex justify-between pt-1">
              <span>Amount Received</span>
              <span>{formatPKR(sale.amountReceived)}</span>
            </div>
            <div className="flex justify-between font-bold text-rk-green print:text-black">
              <span>Change Given</span>
              <span>{formatPKR(sale.changeGiven)}</span>
            </div>
          </div>

          {sale.discountAuthorizedBy?.name && Number(sale.discountAmount) > 0 && (
            <p className="pt-2 text-[10px] text-slate-500">
              Discount authorized by: {sale.discountAuthorizedBy.name} ({sale.discountAuthorizedBy.role})
            </p>
          )}

          {sale.notes && (
            <p className="pt-2 text-[10px] text-slate-500">Note: {sale.notes}</p>
          )}

          {isRefunded && (
            <div className="mt-2 rounded border border-red-200 bg-red-50 p-2 text-[10px] text-rk-red">
              <p className="font-bold">Refunded on {new Date(sale.refundedAt).toLocaleString('en-PK')}</p>
              <p>Condition: {sale.refundStockCondition || 'N/A'}</p>
              <p>Reason: {sale.refundReason}</p>
            </div>
          )}

          <div className="pt-3 text-center text-[10px] text-slate-500">
            <p className="font-semibold text-slate-700">Thank you for shopping at RK MART!</p>
            <p>Exchange / return requires original receipt.</p>
          </div>
        </div>

        {/* Footer Buttons (hidden on print) */}
        <div className="mt-4 flex gap-2.5 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print Receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rk-green px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rk-green-dark"
          >
            <RotateCcw className="h-4 w-4" />
            New Sale
          </button>
        </div>
      </div>
    </div>
  );
};

export default POSReceiptModal;
