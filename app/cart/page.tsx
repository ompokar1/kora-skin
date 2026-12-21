"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { FREE_SHIPPING_THRESHOLD, calculateTotals, formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import type { Coupon } from "@/lib/types";

export default function CartPage() {
  const {
    cart,
    cartSubtotal,
    updateQty,
    removeFromCart,
    appliedCoupon,
    setAppliedCoupon,
    showToast,
  } = useStore();

  const [codeInput, setCodeInput] = useState(appliedCoupon);
  const [couponObj, setCouponObj] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  useEffect(() => {
    if (!appliedCoupon || cartSubtotal === 0) {
      setCouponObj(null);
      return;
    }
    let active = true;
    fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: appliedCoupon, subtotal: cartSubtotal }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok) {
          setCouponObj(data.coupon);
          setCouponError("");
        } else {
          setCouponObj(null);
          setCouponError(data.error || "");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [appliedCoupon, cartSubtotal]);

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const clean = codeInput.trim().toUpperCase();
    if (!clean) return;
    setCheckingCoupon(true);
    setCouponError("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: clean, subtotal: cartSubtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponObj(null);
        setCouponError(data.error || "Invalid discount code.");
        return;
      }
      setCouponObj(data.coupon);
      setAppliedCoupon(clean);
      showToast(`Code ${clean} applied`, "sage");
    } finally {
      setCheckingCoupon(false);
    }
  }

  function clearCoupon() {
    setCouponObj(null);
    setAppliedCoupon("");
    setCodeInput("");
    setCouponError("");
  }

  const totals = calculateTotals({ subtotal: cartSubtotal, coupon: couponObj });
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - cartSubtotal);

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <p
        className="text-sm italic text-ink-muted"
        style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
      >
        Kora Skin · Bengaluru
      </p>
      <h1 className="mt-1 text-[clamp(2rem,3.5vw,2.75rem)] font-medium tracking-[-0.03em] text-ink">
        Your bag
      </h1>

      {cart.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-border bg-white px-6 py-20 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink-muted">
            <ShoppingBag className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <p className="mt-4 text-lg font-medium text-ink">Your bag is empty</p>
          <p className="mt-1.5 text-sm text-ink-muted">
            Explore gentle cleansers, serums, moisturizers, and mineral SPF.
          </p>
          <Link
            href="/shop"
            className="btn-press mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-white hover:bg-[#2a2a28]"
          >
            Browse essentials
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-8">
            <div className="mb-5 rounded-2xl bg-surface/80 px-4 py-3 text-sm text-ink-muted">
              {remaining === 0
                ? "Your order qualifies for free standard shipping across India."
                : `Add ${formatINR(remaining)} more for free standard shipping.`}
            </div>

            <ul className="divide-y divide-border rounded-3xl border border-border bg-white px-5 sm:px-7">
              {cart.map((item) => (
                <li
                  key={`${item.productId}-${item.size}`}
                  className="flex gap-4 py-6 sm:gap-6"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-surface sm:h-28 sm:w-28"
                  >
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <Link
                          href={`/products/${item.slug}`}
                          className="text-base font-medium text-ink hover:text-ink-muted"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-0.5 text-sm text-ink-muted">
                          {item.size} · {formatINR(item.price)} each
                        </p>
                      </div>
                      <p className="shrink-0 text-base font-medium text-ink tabular-nums">
                        {formatINR(item.price * item.quantity)}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-border bg-bg">
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.productId, item.size, item.quantity - 1)
                          }
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="btn-press flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:text-ink"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-7 text-center text-sm font-medium text-ink tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.productId, item.size, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.maxStock}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="btn-press flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:text-ink disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.size)}
                        className="btn-press inline-flex items-center gap-1.5 text-xs font-medium text-ink-subtle hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-[28px] border border-border bg-white p-6 shadow-[0_20px_50px_-28px_rgba(20,20,19,0.12)]">
              <h2 className="text-lg font-medium tracking-[-0.02em] text-ink">
                Order summary
              </h2>

              <form onSubmit={applyCoupon} className="mt-5">
                <label htmlFor="cart-coupon" className="block text-xs font-medium text-ink-muted">
                  Discount code
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="cart-coupon"
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="KORA10"
                    className="h-10 flex-1 rounded-full border border-border bg-bg px-4 text-sm text-ink uppercase placeholder:normal-case placeholder:text-ink-subtle focus:border-ink focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={checkingCoupon}
                    className="btn-press h-10 rounded-full border border-ink px-4 text-sm font-medium text-ink hover:bg-ink hover:text-white disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
                {couponObj && (
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1 text-xs font-medium text-sage">
                    <Tag className="h-3 w-3" />
                    {couponObj.code} applied
                    <button
                      type="button"
                      onClick={clearCoupon}
                      aria-label="Remove coupon"
                      className="ml-1 hover:text-ink"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
                {couponError && <p className="mt-2 text-xs text-danger">{couponError}</p>}
                {!couponObj && !couponError && (
                  <p className="mt-2 text-xs text-ink-subtle">
                    Try KORA10, GLOW250, or FREESHIP
                  </p>
                )}
              </form>

              <dl className="mt-6 space-y-2.5 border-t border-border pt-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd className="text-ink tabular-nums">{formatINR(totals.subtotal)}</dd>
                </div>
                {totals.discount > 0 && (
                  <div className="flex justify-between text-sage">
                    <dt>Discount ({couponObj?.code})</dt>
                    <dd className="tabular-nums">−{formatINR(totals.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Standard shipping</dt>
                  <dd className="text-ink tabular-nums">
                    {totals.shipping === 0 ? "Free" : formatINR(totals.shipping)}
                  </dd>
                </div>
                <div className="flex justify-between text-xs text-ink-subtle">
                  <dt>GST included (12%)</dt>
                  <dd className="tabular-nums">{formatINR(totals.tax)}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-base font-semibold text-ink">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatINR(totals.total)}</dd>
                </div>
              </dl>

              <Link
                href="/checkout"
                className="btn-press mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-medium text-white hover:bg-[#2a2a28]"
              >
                Proceed to checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/shop"
                className="mt-3 block text-center text-xs text-ink-muted hover:text-ink"
              >
                Continue shopping
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
