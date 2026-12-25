import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Construction } from 'lucide-react';

const PlaceholderPage = ({ title, phase, description }) => {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs sm:p-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rk-orange-light text-rk-orange">
          <Construction className="h-7 w-7" />
        </div>
        <span className="mt-5 inline-block rounded-full bg-rk-green-light px-3.5 py-1 text-xs font-bold text-rk-green">
          Scheduled for {phase}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-600">
          {description}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-rk-green px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rk-green-dark"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to RK MART Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PlaceholderPage;
