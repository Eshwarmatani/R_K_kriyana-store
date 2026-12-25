import React from 'react';
import { AlertCircle, PackageOpen, RefreshCw } from 'lucide-react';

export const ErrorState = ({ message, onRetry }) => (
  <div className="rounded-2xl border border-red-200 bg-red-50/60 p-6 text-center">
    <AlertCircle className="mx-auto h-8 w-8 text-rk-red" />
    <h3 className="mt-2 text-base font-bold text-slate-900">Something went wrong</h3>
    <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
      {message || 'Unable to load store data right now.'}
    </p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-rk-green px-4 py-2 text-xs font-bold text-white transition hover:bg-rk-green-dark"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Try Again
      </button>
    )}
  </div>
);

export const EmptyState = ({ title, description, actionLabel, onAction }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rk-bg text-slate-400">
      <PackageOpen className="h-6 w-6" />
    </div>
    <h3 className="mt-3 text-base font-bold text-slate-900">{title}</h3>
    {description && (
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{description}</p>
    )}
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 inline-flex items-center rounded-xl bg-rk-green px-5 py-2.5 text-xs font-bold text-white transition hover:bg-rk-green-dark"
      >
        {actionLabel}
      </button>
    )}
  </div>
);
