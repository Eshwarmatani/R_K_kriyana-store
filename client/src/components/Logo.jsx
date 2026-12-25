import React from 'react';

const Logo = ({ inverted = false, showTagline = false, size = 'md' }) => {
  const sizeClasses = {
    sm: { box: 'h-8 w-8 text-xs', title: 'text-lg', tag: 'text-[9px]' },
    md: { box: 'h-10 w-10 text-sm', title: 'text-xl', tag: 'text-[10px]' },
    lg: { box: 'h-12 w-12 text-base', title: 'text-2xl', tag: 'text-[11px]' },
  }[size];

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Original RK MART emblem */}
      <div
        className={`${sizeClasses.box} relative flex items-center justify-center rounded-xl bg-rk-green shadow-sm ring-2 ${
          inverted ? 'ring-white/30' : 'ring-rk-orange/30'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" className="h-full w-full p-1.5" fill="none">
          <path
            d="M11 15.5h18l-1.7 15.2a3 3 0 0 1-3 2.7H15.7a3 3 0 0 1-3-2.7L11 15.5Z"
            fill="#FFFFFF"
          />
          <path
            d="M15 15.5V12.8a5 5 0 0 1 10 0v2.7"
            stroke="#F58220"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="20" cy="24" r="3.4" fill="#E53935" />
          <path
            d="M19.8 20.4c1.3-1.6 3.1-1.8 4.2-.8-1 1.4-2.5 1.8-4.2.8Z"
            fill="#087C45"
          />
        </svg>
      </div>

      <div className="flex flex-col leading-none">
        <span
          className={`${sizeClasses.title} font-extrabold tracking-tight font-display`}
        >
          <span className={inverted ? 'text-white' : 'text-rk-green'}>RK</span>{' '}
          <span className="text-rk-orange">MART</span>
        </span>
        {showTagline && (
          <span
            className={`${sizeClasses.tag} mt-1 font-semibold tracking-[0.12em] uppercase ${
              inverted ? 'text-white/80' : 'text-slate-500'
            }`}
          >
            Everyday Needs, Just a Click Away
          </span>
        )}
      </div>
    </div>
  );
};

export default Logo;
