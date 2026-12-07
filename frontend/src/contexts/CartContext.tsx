import React, { createContext, useState, useContext, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { CartItem, Product } from '../types';
import { defaultCart } from '../data/mockData';
import { useProducts } from './ProductContext';
import { API_BASE, apiErrorMessage } from '../config';
import { sameSize } from '../utils/sizes';

/** Totals for the current cart as calculated by the server (`POST /api/orders/quote`). */
export interface CartQuote {
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  total: number;
  couponCode: string | null;
  percentOff: number | null;
}

/**
 * 'idle': nothing to quote (empty cart); 'loading': a quote request is pending;
 * 'ready': `quote` matches the current cart and coupon; 'error': the last request failed.
 */
export type QuoteStatus = 'idle' | 'loading' | 'ready' | 'error';

interface CartContextValue {
  items: CartItem[];
  /**
   * Adds to the line for this product and size (a cart line is product + size), or starts one.
   * Pass a size for products that come in sizes; the server rejects a line without one.
   */
  addItem: (product: Product, quantity: number, size?: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  removeItem: (itemId: string) => void;
  /** True when a cart line belongs to this product (in this size, when a size is given). */
  isInCart: (productId: string | number, size?: string) => boolean;
  /** Removes every cart line for this product, whatever the size. */
  removeProduct: (productId: string | number) => void;
  clearCart: () => void;
  itemCount: number;
  /**
   * Money values below come from the server quote. Before the first quote arrives they are a
   * local estimate (no discount), for display only; check `quoteReady` before charging anything.
   */
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  total: number;
  /** Validates the code on the server. Resolves with the server's message on failure. */
  applyDiscount: (code: string) => Promise<{ success: boolean; message?: string }>;
  removeDiscount: () => void;
  /** Coupon code the server accepted, if any. */
  couponCode: string | null;
  /** Last server quote (may belong to a previous cart state while `quoteStatus` is 'loading'). */
  quote: CartQuote | null;
  quoteStatus: QuoteStatus;
  quoteError: string | null;
  /** True when `quote` was calculated for exactly the current items and coupon. */
  quoteReady: boolean;
  refreshQuote: () => void;
}

const CartContext = createContext<CartContextValue>({
  items: [],
  addItem: () => {},
  updateQuantity: () => {},
  removeItem: () => {},
  isInCart: () => false,
  removeProduct: () => {},
  clearCart: () => {},
  itemCount: 0,
  subtotal: 0,
  tax: 0,
  shipping: 0,
  discount: 0,
  total: 0,
  applyDiscount: async () => ({ success: false }),
  removeDiscount: () => {},
  couponCode: null,
  quote: null,
  quoteStatus: 'idle',
  quoteError: null,
  quoteReady: false,
  refreshQuote: () => {},
});

export const useCart = () => useContext(CartContext);

const QUOTE_DEBOUNCE_MS = 300;

// Helper: read saved cart from localStorage synchronously
function loadCartFromStorage() {
  try {
    const saved = localStorage.getItem('cart');
    if (saved) return JSON.parse(saved);
  } catch {}
  return null;
}

/**
 * Items from a saved cart. Carts saved before sizes existed have no `size`; they load as
 * lines without one (the cart asks the shopper to pick a size for products that need one).
 */
function savedItems(saved: unknown): CartItem[] {
  const raw = (saved as { items?: unknown } | null)?.items;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, any> =>
      typeof item === 'object' && item !== null && item.productId !== undefined && item.productId !== null)
    .map((item, index) => {
      const { size, ...rest } = item;
      const cleanSize = typeof size === 'string' && size.trim() ? size.trim() : undefined;
      return {
        ...rest,
        id: typeof item.id === 'string' && item.id ? item.id : `cart-item-saved-${index}`,
        quantity: Math.max(1, Number(item.quantity) || 1),
        ...(cleanSize ? { size: cleanSize } : {}),
      } as CartItem;
    });
}

const newLineId = () => `cart-item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const sameProduct = (a: string | number, b: string | number) => String(a) === String(b);

const toMoney = (value: unknown): number => {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
};

function normalizeQuote(data: unknown): CartQuote {
  const d = (data ?? {}) as Record<string, unknown>;
  const percent = d.percentOff ?? d.percent_off;
  const coupon = d.couponCode ?? d.coupon_code;
  return {
    subtotal: toMoney(d.subtotal),
    tax: toMoney(d.tax),
    shipping: toMoney(d.shipping ?? d.shippingCost ?? d.shipping_cost),
    discount: toMoney(d.discount),
    total: toMoney(d.total),
    couponCode: typeof coupon === 'string' && coupon ? coupon : null,
    percentOff: percent === null || percent === undefined ? null : toMoney(percent),
  };
}

type QuoteLine = { product_id: number | string; quantity: number; size?: string };

/** Lines as the server expects them (quote and order creation take the same shape). */
export const orderLines = (items: CartItem[]): QuoteLine[] =>
  items.map(item => {
    const id = Number(item.productId);
    const line: QuoteLine = { product_id: Number.isFinite(id) ? id : item.productId, quantity: item.quantity };
    if (item.size) line.size = item.size;
    return line;
  });

const quoteLines = orderLines;

/** Identifies a cart state; a quote is only "ready" when its key matches the current one. */
const quoteKeyFor = (items: CartItem[], coupon: string | null) =>
  JSON.stringify([quoteLines(items), coupon ?? '']);

async function requestQuote(items: CartItem[], coupon: string | null): Promise<CartQuote> {
  const token = localStorage.getItem('token');
  const body: { items: QuoteLine[]; coupon_code?: string } = { items: quoteLines(items) };
  if (coupon) body.coupon_code = coupon;
  const response = await axios.post(`${API_BASE}/api/orders/quote`, body, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return normalizeQuote(response.data);
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { products } = useProducts();
  // Lazy initializers read localStorage BEFORE the first render,
  // so there is no race condition with the save effect.
  const [items, setItems] = useState<CartItem[]>(() => savedItems(loadCartFromStorage()));
  const [couponCode, setCouponCode] = useState<string | null>(() => {
    const saved = loadCartFromStorage();
    return typeof saved?.couponCode === 'string' && saved.couponCode ? saved.couponCode : null;
  });
  const [quoteState, setQuoteState] = useState<{ key: string; quote: CartQuote } | null>(null);
  const [quoteStatus, setQuoteStatus] = useState<QuoteStatus>('idle');
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  // Every request gets a sequence number; responses for older numbers are ignored.
  const requestSeq = useRef(0);
  const handledRefresh = useRef(0);

  const currentKey = quoteKeyFor(items, couponCode);
  const quote = quoteState?.quote ?? null;
  const quoteReady = items.length > 0 && quoteStatus === 'ready' && quoteState?.key === currentKey;

  // Local estimate, shown only until the first server quote arrives.
  const estimateSubtotal = items.reduce((sum, item) => sum + ((item.salePrice || item.price) * item.quantity), 0);
  const estimateTax = Math.round(estimateSubtotal * 0.08 * 100) / 100;
  const estimateShipping = items.length > 0 ? defaultCart.shipping : 0;

  const subtotal = quote ? quote.subtotal : estimateSubtotal;
  const tax = quote ? quote.tax : estimateTax;
  const shipping = quote ? quote.shipping : estimateShipping;
  const discount = quote ? quote.discount : 0;
  const total = quote ? quote.total : estimateSubtotal + estimateTax + estimateShipping;

  // Save to localStorage whenever cart changes (NO race — initial state is already correct)
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify({ items, couponCode }));
  }, [items, couponCode]);

  // Refresh the server quote whenever the items or the coupon change (debounced).
  useEffect(() => {
    if (items.length === 0) {
      requestSeq.current += 1;
      setQuoteState(null);
      setQuoteStatus('idle');
      setQuoteError(null);
      return;
    }
    const forced = refreshToken !== handledRefresh.current;
    handledRefresh.current = refreshToken;
    if (!forced && quoteState?.key === currentKey && quoteStatus === 'ready') return;

    setQuoteStatus('loading');
    const seq = ++requestSeq.current;
    const itemsAtRequest = items;
    const couponAtRequest = couponCode;
    const timer = window.setTimeout(async () => {
      try {
        const fresh = await requestQuote(itemsAtRequest, couponAtRequest);
        if (seq !== requestSeq.current) return;
        setQuoteState({ key: currentKey, quote: fresh });
        setQuoteStatus('ready');
        setQuoteError(null);
      } catch (err) {
        if (seq !== requestSeq.current) return;
        setQuoteStatus('error');
        setQuoteError(apiErrorMessage(err, "We couldn't calculate your total. Please try again."));
      }
    }, QUOTE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
    // quoteState/quoteStatus are deliberately left out: they change as a result of this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKey, refreshToken, items.length]);

  useEffect(() => {
    if (products.length === 0 || items.length === 0) return;

    setItems(prevItems => {
      // Stock is per product, so the sizes of one product share it (first lines first).
      const used = new Map<string, number>();
      return prevItems
        .map(item => {
          const product = products.find(p => sameProduct(p.id, item.productId));
          if (!product) return item;

          const availableQuantity = Math.max(0, product.quantity ?? product.stock ?? 0);
          const key = String(item.productId);
          const left = Math.max(0, availableQuantity - (used.get(key) ?? 0));
          const quantity = Math.min(item.quantity, left);
          used.set(key, (used.get(key) ?? 0) + quantity);
          return {
            ...item,
            slug: item.slug ?? product.slug,
            price: product.price,
            salePrice: product.salePrice,
            availableQuantity,
            quantity,
          };
        })
        .filter(item => item.quantity > 0);
    });
  }, [products]);

  /** How many of this product the other lines (other sizes) already hold. */
  const heldByOtherLines = (lines: CartItem[], productId: string | number, exceptId?: string) =>
    lines
      .filter(item => sameProduct(item.productId, productId) && item.id !== exceptId)
      .reduce((sum, item) => sum + item.quantity, 0);

  const addItem = (product: Product, quantity: number, size?: string) => {
    const availableQuantity = Math.max(0, product.quantity ?? product.stock ?? 0);
    if (availableQuantity <= 0) return;
    const requestedQuantity = Math.max(1, quantity);
    const lineSize = size?.trim() || undefined;

    setItems(prevItems => {
      const existingItemIndex = prevItems.findIndex(
        item => sameProduct(item.productId, product.id) && sameSize(item.size, lineSize)
      );
      if (existingItemIndex >= 0) {
        const updatedItems = [...prevItems];
        const existing = updatedItems[existingItemIndex];
        const limit = Math.max(0, availableQuantity - heldByOtherLines(prevItems, product.id, existing.id));
        updatedItems[existingItemIndex] = {
          ...existing,
          slug: existing.slug ?? product.slug,
          price: product.price,
          salePrice: product.salePrice,
          availableQuantity,
          quantity: Math.max(existing.quantity, Math.min(existing.quantity + requestedQuantity, limit)),
        };
        return updatedItems;
      } else {
        const limit = availableQuantity - heldByOtherLines(prevItems, product.id);
        const cartQuantity = Math.min(requestedQuantity, limit);
        if (cartQuantity <= 0) return prevItems;
        return [
          ...prevItems,
          {
            id: newLineId(),
            productId: product.id,
            name: product.name,
            slug: product.slug,
            price: product.price,
            salePrice: product.salePrice,
            image: product.images?.[0] ?? 'https://via.placeholder.com/300',
            quantity: cartQuantity,
            availableQuantity,
            ...(lineSize ? { size: lineSize } : {}),
          }
        ];
      }
    });
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(itemId);
      return;
    }
    setItems(prevItems =>
      prevItems.map(item => {
        if (item.id !== itemId) return item;
        if (typeof item.availableQuantity !== 'number') return { ...item, quantity };
        // Every size of a product draws on the same stock.
        const limit = Math.max(1, item.availableQuantity - heldByOtherLines(prevItems, item.productId, item.id));
        return { ...item, quantity: Math.min(quantity, limit) };
      })
    );
  };

  const removeItem = (itemId: string) => {
    setItems(prevItems => prevItems.filter(item => item.id !== itemId));
  };

  const isInCart = (productId: string | number, size?: string) =>
    items.some(item => sameProduct(item.productId, productId) && (size === undefined || sameSize(item.size, size)));

  const removeProduct = (productId: string | number) => {
    setItems(prevItems => prevItems.filter(item => !sameProduct(item.productId, productId)));
  };

  const clearCart = () => {
    setItems([]);
    setCouponCode(null);
  };

  const applyDiscount = async (code: string): Promise<{ success: boolean; message?: string }> => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return { success: false, message: 'Please enter a discount code' };
    if (items.length === 0) return { success: false, message: 'Add something to your cart first' };

    // Supersede any quote request that is still in flight.
    const seq = ++requestSeq.current;
    const itemsAtRequest = items;
    try {
      const fresh = await requestQuote(itemsAtRequest, normalized);
      const accepted = fresh.couponCode || normalized;
      if (seq === requestSeq.current) {
        setQuoteState({ key: quoteKeyFor(itemsAtRequest, accepted), quote: fresh });
        setQuoteStatus('ready');
        setQuoteError(null);
      }
      setCouponCode(accepted);
      return { success: true };
    } catch (err) {
      // The previous quote is still valid for the previous coupon; fetch it again if it was cut short.
      if (seq === requestSeq.current) setRefreshToken(t => t + 1);
      return { success: false, message: apiErrorMessage(err, "We couldn't check that code. Please try again.") };
    }
  };

  const removeDiscount = () => setCouponCode(null);

  // Keeps the last numbers on screen while the new request runs.
  const refreshQuote = useCallback(() => setRefreshToken(t => t + 1), []);

  const itemCount = items.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider value={{
      items,
      addItem,
      updateQuantity,
      removeItem,
      isInCart,
      removeProduct,
      clearCart,
      itemCount,
      subtotal,
      tax,
      shipping,
      discount,
      total,
      applyDiscount,
      removeDiscount,
      couponCode,
      quote,
      quoteStatus,
      quoteError,
      quoteReady,
      refreshQuote,
    }}>
      {children}
    </CartContext.Provider>
  );
};
