import React from 'react';
import {
  Apple,
  Coffee,
  Cookie,
  Croissant,
  Milk,
  Package,
  ShoppingBasket,
  Sparkles,
  SprayCan,
} from 'lucide-react';

const CATEGORY_ICON_MAP = {
  'grocery-staples': { Icon: ShoppingBasket, bg: 'bg-emerald-50', text: 'text-rk-green', ring: 'ring-emerald-100' },
  'dairy-eggs': { Icon: Milk, bg: 'bg-amber-50', text: 'text-amber-700', ring: 'ring-amber-100' },
  'snacks-beverages': { Icon: Coffee, bg: 'bg-orange-50', text: 'text-rk-orange-dark', ring: 'ring-orange-100' },
  bakery: { Icon: Croissant, bg: 'bg-rose-50', text: 'text-rk-red', ring: 'ring-rose-100' },
  household: { Icon: SprayCan, bg: 'bg-sky-50', text: 'text-sky-700', ring: 'ring-sky-100' },
  'personal-care': { Icon: Sparkles, bg: 'bg-teal-50', text: 'text-teal-700', ring: 'ring-teal-100' },
  produce: { Icon: Apple, bg: 'bg-lime-50', text: 'text-lime-700', ring: 'ring-lime-100' },
  snacks: { Icon: Cookie, bg: 'bg-orange-50', text: 'text-rk-orange-dark', ring: 'ring-orange-100' },
};

export const getCategoryVisual = (slug = '') => {
  return (
    CATEGORY_ICON_MAP[slug] || {
      Icon: Package,
      bg: 'bg-rk-green-light',
      text: 'text-rk-green',
      ring: 'ring-emerald-100',
    }
  );
};

export const CategoryAvatar = ({ slug = '', size = 'md' }) => {
  const { Icon, bg, text, ring } = getCategoryVisual(slug);
  const sizeClass = {
    sm: 'h-9 w-9',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
  }[size];
  const iconClass = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  }[size];

  return (
    <div
      className={`${sizeClass} ${bg} ${text} ring-1 ${ring} flex shrink-0 items-center justify-center rounded-2xl`}
    >
      <Icon className={iconClass} />
    </div>
  );
};

export const ProductVisual = ({ product, className = 'h-44' }) => {
  const hasImage = Array.isArray(product?.images) && product.images.length > 0 && product.images[0];
  const categorySlug = product?.category?.slug || '';
  const { Icon, bg, text } = getCategoryVisual(categorySlug);

  if (hasImage) {
    return (
      <div className={`${className} relative overflow-hidden rounded-xl bg-slate-50`}>
        <img
          src={product.images[0]}
          alt={product.name}
          className="h-full w-full object-contain p-3 transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`${className} ${bg} relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-xl p-4`}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/85 shadow-xs ring-1 ring-black/5">
        <Icon className={`h-8 w-8 ${text}`} />
      </div>
      <span className="line-clamp-1 max-w-[90%] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {product?.brand || product?.category?.name || 'RK MART'}
      </span>
    </div>
  );
};
