"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartItem, PublicUser } from "@/lib/types";

interface ToastState {
  id: number;
  message: string;
  tone?: "default" | "sage" | "error";
}

interface StoreContextValue {
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQty: (productId: string, size: string, qty: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWishlist: (productId: string, productName?: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  user: PublicUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  setUser: (user: PublicUser | null) => void;
  toast: ToastState | null;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
  dismissToast: () => void;
  appliedCoupon: string;
  setAppliedCoupon: (code: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = "kora_cart_v1";
const WISHLIST_KEY = "kora_wishlist_v1";
const COUPON_KEY = "kora_coupon_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [appliedCoupon, setAppliedCouponState] = useState<string>("");
  const [cartOpen, setCartOpen] = useState(false);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const showToast = useCallback(
    (message: string, tone: ToastState["tone"] = "default") => {
      setToast({ id: Date.now(), message, tone });
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Hydrate client storage once on mount
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) setCart(JSON.parse(savedCart));
      const savedWish = localStorage.getItem(WISHLIST_KEY);
      if (savedWish) setWishlist(JSON.parse(savedWish));
      const savedCoupon = localStorage.getItem(COUPON_KEY);
      if (savedCoupon) setAppliedCouponState(savedCoupon);
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist, hydrated]);

  const setAppliedCoupon = useCallback((code: string) => {
    const clean = code.trim().toUpperCase();
    setAppliedCouponState(clean);
    try {
      if (clean) localStorage.setItem(COUPON_KEY, clean);
      else localStorage.removeItem(COUPON_KEY);
    } catch {
      // ignore
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        if (data.user?.wishlist) {
          setWishlist(data.user.wishlist);
        }
      }
    } catch {
      // ignore
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  const addToCart = useCallback(
    (item: Omit<CartItem, "quantity">, qty = 1) => {
      if (item.maxStock <= 0) {
        showToast("This item is currently out of stock.", "error");
        return;
      }
      setCart((prev) => {
        const idx = prev.findIndex(
          (c) => c.productId === item.productId && c.size === item.size
        );
        if (idx >= 0) {
          const next = [...prev];
          const updatedQty = Math.min(item.maxStock, next[idx].quantity + qty);
          next[idx] = { ...next[idx], quantity: updatedQty };
          return next;
        }
        return [...prev, { ...item, quantity: Math.min(item.maxStock, qty) }];
      });
      setCartOpen(true);
    },
    [showToast]
  );

  const updateQty = useCallback((productId: string, size: string, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) {
        return prev.filter((c) => !(c.productId === productId && c.size === size));
      }
      return prev.map((c) =>
        c.productId === productId && c.size === size
          ? { ...c, quantity: Math.min(c.maxStock, qty) }
          : c
      );
    });
  }, []);

  const removeFromCart = useCallback(
    (productId: string, size: string) => {
      setCart((prev) =>
        prev.filter((c) => !(c.productId === productId && c.size === size))
      );
    },
    []
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon("");
  }, [setAppliedCoupon]);

  const toggleWishlist = useCallback(
    async (productId: string, productName?: string) => {
      const currentlySaved = wishlist.includes(productId);
      setWishlist((prev) =>
        currentlySaved ? prev.filter((id) => id !== productId) : [...prev, productId]
      );
      showToast(
        currentlySaved
          ? `Removed${productName ? ` ${productName}` : ""} from saved`
          : `Saved${productName ? ` ${productName}` : ""} to wishlist`,
        currentlySaved ? "default" : "sage"
      );

      if (user) {
        try {
          const res = await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.wishlist)) {
              setWishlist(data.wishlist);
            }
          }
        } catch {
          // keep optimistic local state
        }
      }
    },
    [showToast, user, wishlist]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist]
  );

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [cart]
  );

  const value = useMemo(
    () => ({
      cart,
      cartCount,
      cartSubtotal,
      cartOpen,
      openCart,
      closeCart,
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      wishlist,
      toggleWishlist,
      isWishlisted,
      user,
      authLoading,
      refreshUser,
      setUser,
      toast,
      showToast,
      dismissToast,
      appliedCoupon,
      setAppliedCoupon,
    }),
    [
      cart,
      cartCount,
      cartSubtotal,
      cartOpen,
      openCart,
      closeCart,
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      wishlist,
      toggleWishlist,
      isWishlisted,
      user,
      authLoading,
      refreshUser,
      toast,
      showToast,
      dismissToast,
      appliedCoupon,
      setAppliedCoupon,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
