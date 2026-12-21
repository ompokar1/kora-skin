"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { FREE_SHIPPING_THRESHOLD, formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";

export function CartDrawer() {
  const { cart, cartOpen, closeCart, cartSubtotal, updateQty, removeFromCart } =
    useStore();

  useEffect(() => {
    if (!cartOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeCart();
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [cartOpen, closeCart]);

  if (!cartOpen) return null;

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - cartSubtotal);
  const progress = Math.min(100, Math.round((cartSubtotal / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <button
        type="button"
        onClick={closeCart}
        aria-label="Close bag overlay"
        className="animate-fade-in fixed inset-0 bg-ink/30 backdrop-blur-[2px]"
      />

      <div className="animate-drawer-in relative flex h-full w-full max-w-md flex-col bg-bg shadow-[0_0_60px_rgba(20,20,19,0.16)]">
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <h2 className="text-lg font-medium tracking-[-0.02em] text-ink">
            Your bag
          </h2>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close bag"
            className="btn-press flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface hover:text-ink"
          >
            <X className="h-5 w-5" strokeWidth={1.6} />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="border-b border-border bg-surface/60 px-6 py-3">
            <p className="text-xs text-ink-muted tabular-nums">
              {remaining === 0
                ? "Free standard shipping unlocked."
                : `Add ${formatINR(remaining)} more for free standard shipping.`}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div
                className="h-full rounded-full bg-sage transition-[width] duration-300 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink-muted">
                <ShoppingBag className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <p className="mt-4 text-base font-medium text-ink">Your bag is empty</p>
              <p className="mt-1 max-w-xs text-sm text-ink-muted">
                Start with a gentle cleanser, daily Vitamin C, or mineral sunscreen.
              </p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="btn-press mt-6 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-medium text-white hover:bg-[#2a2a28]"
              >
                Browse essentials
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {cart.map((item) => (
                <li
                  key={`${item.productId}-${item.size}`}
                  className="flex gap-4 py-4 first:pt-0"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface"
                  >
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={closeCart}
                          className="block truncate text-sm font-medium text-ink"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-ink-muted">{item.size}</p>
                      </div>
                      <p className="shrink-0 text-sm font-medium text-ink tabular-nums">
                        {formatINR(item.price * item.quantity)}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-border bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.productId, item.size, item.quantity - 1)
                          }
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="btn-press flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:text-ink"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-6 text-center text-xs font-medium text-ink tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.productId, item.size, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.maxStock}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="btn-press flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:text-ink disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.size)}
                        aria-label={`Remove ${item.name}`}
                        className="btn-press inline-flex items-center gap-1 text-xs text-ink-subtle hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-border bg-white px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-muted">Subtotal</span>
              <span className="text-base font-semibold text-ink tabular-nums">
                {formatINR(cartSubtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-subtle">
              Discount codes and shipping calculated at checkout.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={closeCart}
                className="btn-press flex h-11 items-center justify-center rounded-full border border-border bg-bg text-sm font-medium text-ink hover:border-ink"
              >
                View bag
              </Link>
              <Link
                href="/checkout"
                onClick={closeCart}
                className="btn-press flex h-11 items-center justify-center rounded-full bg-ink text-sm font-medium text-white hover:bg-[#2a2a28]"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
