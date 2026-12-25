import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  addCartItemApi,
  clearCartApi,
  fetchCart,
  removeCartItemApi,
  updateCartItemApi,
} from '../services/api';
import { useAuth } from './AuthContext';

const GUEST_CART_KEY = 'rkmart_guest_cart';
const COUPON_KEY = 'rkmart_coupon_code';

const DEFAULT_DELIVERY_FEE = 150;
const FREE_DELIVERY_THRESHOLD = 3000;

const readGuestCart = () => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const buildGuestCartState = (rawItems) => {
  let subtotal = 0;
  let itemCount = 0;
  const items = rawItems
    .filter((entry) => entry && entry.product && entry.quantity > 0)
    .map((entry) => {
      const prod = entry.product;
      const unitPrice =
        prod.effectivePrice !== undefined ? prod.effectivePrice : prod.sellingPrice;
      const lineTotal = unitPrice * entry.quantity;
      subtotal += lineTotal;
      itemCount += entry.quantity;
      return {
        product: prod,
        quantity: entry.quantity,
        unitPrice,
        regularPrice: prod.sellingPrice,
        discountPerUnit: Math.max(0, prod.sellingPrice - unitPrice),
        lineTotal,
        inStock: prod.stockQuantity >= entry.quantity,
        availableStock: prod.stockQuantity,
      };
    });

  const deliveryCharge =
    subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DEFAULT_DELIVERY_FEE;

  return {
    items,
    itemCount,
    summary: {
      subtotal,
      discountAmount: 0,
      deliveryCharge,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: subtotal + deliveryCharge,
    },
  };
};

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(() => buildGuestCartState(readGuestCart()));
  const [loading, setLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      return localStorage.getItem(COUPON_KEY) || '';
    } catch {
      return '';
    }
  });

  const saveCouponCode = useCallback((code) => {
    const clean = (code || '').trim().toUpperCase();
    setAppliedCoupon(clean);
    if (clean) {
      localStorage.setItem(COUPON_KEY, clean);
    } else {
      localStorage.removeItem(COUPON_KEY);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setCart(buildGuestCartState(readGuestCart()));
      return;
    }

    setLoading(true);
    try {
      // Merge any guest cart items upon login
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        for (const entry of guestItems) {
          if (entry?.product?._id && entry.quantity > 0) {
            try {
              await addCartItemApi(entry.product._id, entry.quantity);
            } catch {
              // Skip items that became out-of-stock or unavailable
            }
          }
        }
        localStorage.removeItem(GUEST_CART_KEY);
      }

      const serverCart = await fetchCart();
      setCart(serverCart);
    } catch {
      // Leave current cart intact on transient network failure
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authLoading]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = useCallback(
    async (product, quantity = 1) => {
      const qty = Math.max(1, Math.floor(Number(quantity) || 1));

      if (isAuthenticated) {
        const updated = await addCartItemApi(product._id, qty);
        setCart(updated);
        return updated;
      }

      const existingRaw = readGuestCart();
      const idx = existingRaw.findIndex((i) => i.product?._id === product._id);
      const nextQty = idx >= 0 ? existingRaw[idx].quantity + qty : qty;

      if (nextQty > product.stockQuantity) {
        throw new Error(
          `Only ${product.stockQuantity} unit(s) of "${product.name}" available in stock.`
        );
      }

      if (idx >= 0) {
        existingRaw[idx] = { product, quantity: nextQty };
      } else {
        existingRaw.push({ product, quantity: qty });
      }
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(existingRaw));
      const state = buildGuestCartState(existingRaw);
      setCart(state);
      return state;
    },
    [isAuthenticated]
  );

  const updateQuantity = useCallback(
    async (productId, quantity) => {
      const qty = Math.floor(Number(quantity));

      if (isAuthenticated) {
        const updated = await updateCartItemApi(productId, qty);
        setCart(updated);
        return updated;
      }

      let raw = readGuestCart();
      if (qty <= 0) {
        raw = raw.filter((i) => i.product?._id !== productId);
      } else {
        const idx = raw.findIndex((i) => i.product?._id === productId);
        if (idx >= 0) {
          const maxStock = raw[idx].product.stockQuantity;
          if (qty > maxStock) {
            throw new Error(`Only ${maxStock} unit(s) available in stock.`);
          }
          raw[idx].quantity = qty;
        }
      }
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(raw));
      const state = buildGuestCartState(raw);
      setCart(state);
      return state;
    },
    [isAuthenticated]
  );

  const removeItem = useCallback(
    async (productId) => {
      if (isAuthenticated) {
        const updated = await removeCartItemApi(productId);
        setCart(updated);
        return updated;
      }

      const raw = readGuestCart().filter((i) => i.product?._id !== productId);
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(raw));
      const state = buildGuestCartState(raw);
      setCart(state);
      return state;
    },
    [isAuthenticated]
  );

  const clearCart = useCallback(async () => {
    saveCouponCode('');
    if (isAuthenticated) {
      const cleared = await clearCartApi();
      setCart(cleared);
      return cleared;
    }

    localStorage.removeItem(GUEST_CART_KEY);
    const empty = buildGuestCartState([]);
    setCart(empty);
    return empty;
  }, [isAuthenticated, saveCouponCode]);

  const value = {
    items: cart?.items || [],
    itemCount: cart?.itemCount || 0,
    summary: cart?.summary || buildGuestCartState([]).summary,
    loading,
    appliedCoupon,
    saveCouponCode,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    refreshCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside a CartProvider.');
  }
  return ctx;
};
