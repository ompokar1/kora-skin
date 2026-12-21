"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, Lock, Smartphone, Tag, Truck } from "lucide-react";
import { calculateTotals, formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import type { Coupon, PaymentMethod } from "@/lib/types";

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    cartSubtotal,
    user,
    appliedCoupon,
    setAppliedCoupon,
    clearCart,
    showToast,
  } = useStore();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"standard" | "express">("standard");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [upiId, setUpiId] = useState("ananya@okaxis");

  const [codeInput, setCodeInput] = useState(appliedCoupon);
  const [couponObj, setCouponObj] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);
  const [emailEnabled, setEmailEnabled] = useState(false);

  useEffect(() => {
    fetch("/api/payments/razorpay/config", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setRazorpayEnabled(Boolean(data.razorpayEnabled));
        setEmailEnabled(Boolean(data.emailEnabled));
      })
      .catch(() => {});
  }, []);

  function loadRazorpayScript(): Promise<boolean> {
    return new Promise((resolve) => {
      if (typeof window === "undefined") return resolve(false);
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
        return resolve(true);
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  useEffect(() => {
    if (!user) return;
    setFullName((v) => v || user.name);
    setEmail((v) => v || user.email);
    setPhone((v) => v || user.phone || "");
    if (user.savedAddress) {
      setLine1((v) => v || user.savedAddress?.line1 || "");
      setLine2((v) => v || user.savedAddress?.line2 || "");
      setCity((v) => v || user.savedAddress?.city || "");
      setStateName((v) => v || user.savedAddress?.state || "");
      setPostalCode((v) => v || user.savedAddress?.postalCode || "");
    }
  }, [user]);

  useEffect(() => {
    if (!appliedCoupon || cartSubtotal === 0) {
      setCouponObj(null);
      return;
    }
    fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: appliedCoupon,
        subtotal: cartSubtotal,
        deliveryMethod,
      }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (ok) {
          setCouponObj(data.coupon);
          setCouponError("");
        } else {
          setCouponObj(null);
          setCouponError(data.error || "");
        }
      })
      .catch(() => {});
  }, [appliedCoupon, cartSubtotal, deliveryMethod]);

  async function applyCoupon() {
    const clean = codeInput.trim().toUpperCase();
    if (!clean) return;
    setCouponError("");
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: clean, subtotal: cartSubtotal, deliveryMethod }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCouponObj(null);
      setCouponError(data.error || "Invalid code.");
      return;
    }
    setCouponObj(data.coupon);
    setAppliedCoupon(clean);
    showToast(`Applied ${clean}`, "sage");
  }

  const totals = calculateTotals({
    subtotal: cartSubtotal,
    deliveryMethod,
    coupon: couponObj,
  });

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (cart.length === 0) {
      setFormError("Your bag is empty.");
      return;
    }
    setSubmitting(true);
    try {
      const basePayload = {
        items: cart.map((c) => ({
          productId: c.productId,
          size: c.size,
          quantity: c.quantity,
        })),
        address: {
          fullName,
          email,
          phone,
          line1,
          line2,
          city,
          state: stateName,
          postalCode,
          country: "India",
        },
        deliveryMethod,
        paymentMethod,
        couponCode: couponObj?.code || null,
      };

      // Live Razorpay popup when keys are configured in .env.local
      if (paymentMethod !== "cod" && razorpayEnabled) {
        const scriptOk = await loadRazorpayScript();
        if (!scriptOk) {
          setFormError("Could not load Razorpay Checkout. Check your connection and retry.");
          return;
        }
        const initRes = await fetch("/api/payments/razorpay/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(basePayload),
        });
        const initData = await initRes.json();
        if (!initRes.ok) {
          setFormError(initData.error || "Could not initialize payment.");
          return;
        }
        if (initData.mode === "live") {
          const RazorpayCtor = (
            window as unknown as {
              Razorpay: new (opts: Record<string, unknown>) => { open: () => void };
            }
          ).Razorpay;

          await new Promise<void>((resolve, reject) => {
            const rzp = new RazorpayCtor({
              key: initData.keyId,
              amount: initData.amount,
              currency: initData.currency,
              name: "Kora Skin",
              description: "Order payment",
              order_id: initData.razorpayOrderId,
              prefill: { name: fullName, email, contact: phone },
              theme: { color: "#141413" },
              handler: async (response: {
                razorpay_order_id: string;
                razorpay_payment_id: string;
                razorpay_signature: string;
              }) => {
                try {
                  const verifyRes = await fetch("/api/payments/razorpay/verify", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ...basePayload, ...response }),
                  });
                  const verifyData = await verifyRes.json();
                  if (!verifyRes.ok) {
                    reject(new Error(verifyData.error || "Verification failed."));
                    return;
                  }
                  clearCart();
                  showToast(`Order ${verifyData.order.orderNumber} paid`, "sage");
                  const tokenQuery = verifyData.viewToken
                    ? `?token=${encodeURIComponent(verifyData.viewToken)}`
                    : "";
                  router.push(
                    `/order-confirmation/${verifyData.order.orderNumber}${tokenQuery}`
                  );
                  resolve();
                } catch (err) {
                  reject(err);
                }
              },
              modal: {
                ondismiss: () => resolve(),
              },
            });
            rzp.open();
          });
          return;
        }
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(basePayload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not place order.");
        return;
      }
      clearCart();
      showToast(`Order ${data.order.orderNumber} placed`, "sage");
      const tokenQuery = data.viewToken
        ? `?token=${encodeURIComponent(data.viewToken)}`
        : "";
      router.push(`/order-confirmation/${data.order.orderNumber}${tokenQuery}`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Network error. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20 text-center sm:px-8">
        <h1 className="text-3xl font-medium tracking-[-0.03em] text-ink">Checkout</h1>
        <p className="mt-3 text-sm text-ink-muted">
          Your bag is empty. Add a product before checking out.
        </p>
        <Link
          href="/shop"
          className="btn-press mt-6 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-medium text-white hover:bg-[#2a2a28]"
        >
          Shop essentials
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <p
            className="text-sm italic text-ink-muted"
            style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
          >
            Secure checkout
          </p>
          <h1 className="mt-1 text-[clamp(1.9rem,3vw,2.5rem)] font-medium tracking-[-0.03em] text-ink">
            Checkout
          </h1>
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
          <Lock className="h-3.5 w-3.5" />
          {razorpayEnabled
            ? "Razorpay test mode active"
            : "Demo checkout — add Razorpay keys in .env.local for live popup"}
          {emailEnabled ? " · Live email enabled" : ""}
        </p>
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12"
      >
        <div className="space-y-8 lg:col-span-7">
          {/* Shipping Address */}
          <section className="rounded-3xl border border-border bg-white p-6 sm:p-7">
            <h2 className="text-lg font-medium tracking-[-0.02em] text-ink">
              Shipping details
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="co-name" className="block text-xs font-medium text-ink-muted">
                  Full name
                </label>
                <input
                  id="co-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ananya Rao"
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="co-email" className="block text-xs font-medium text-ink-muted">
                  Email (for confirmation)
                </label>
                <input
                  id="co-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="co-phone" className="block text-xs font-medium text-ink-muted">
                  Phone number
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98450 12345"
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-line1" className="block text-xs font-medium text-ink-muted">
                  Street address
                </label>
                <input
                  id="co-line1"
                  type="text"
                  required
                  autoComplete="address-line1"
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="House number, street, locality"
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-line2" className="block text-xs font-medium text-ink-muted">
                  Apartment, suite, landmark (optional)
                </label>
                <input
                  id="co-line2"
                  type="text"
                  autoComplete="address-line2"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="co-city" className="block text-xs font-medium text-ink-muted">
                  City
                </label>
                <input
                  id="co-city"
                  type="text"
                  required
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bengaluru"
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="co-state" className="block text-xs font-medium text-ink-muted">
                    State
                  </label>
                  <input
                    id="co-state"
                    type="text"
                    required
                    autoComplete="address-level1"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Karnataka"
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="co-pin" className="block text-xs font-medium text-ink-muted">
                    PIN code
                  </label>
                  <input
                    id="co-pin"
                    type="text"
                    required
                    inputMode="numeric"
                    autoComplete="postal-code"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="560038"
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink tabular-nums focus:border-ink focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Delivery Method */}
          <section className="rounded-3xl border border-border bg-white p-6 sm:p-7">
            <h2 className="text-lg font-medium tracking-[-0.02em] text-ink">
              Delivery speed
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                {
                  id: "standard" as const,
                  title: "Standard delivery",
                  eta: "3–5 business days",
                  fee:
                    cartSubtotal >= 1499 || couponObj?.type === "shipping"
                      ? "Free"
                      : "₹99",
                },
                {
                  id: "express" as const,
                  title: "Express air",
                  eta: "1–2 business days",
                  fee: couponObj?.type === "shipping" ? "₹99" : "₹199",
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDeliveryMethod(opt.id)}
                  className={`btn-press flex items-start justify-between rounded-2xl border p-4 text-left ${
                    deliveryMethod === opt.id
                      ? "border-ink bg-surface/60"
                      : "border-border bg-white hover:border-ink/40"
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium text-ink">{opt.title}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{opt.eta}</p>
                  </div>
                  <span className="text-sm font-medium text-ink tabular-nums">{opt.fee}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Payment Method */}
          <section className="rounded-3xl border border-border bg-white p-6 sm:p-7">
            <h2 className="text-lg font-medium tracking-[-0.02em] text-ink">
              Payment method
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {razorpayEnabled
                ? "Secured by Razorpay. Choose UPI, card, netbanking, or wallet in the checkout popup."
                : "Simulated for learning—no real payment gateway key is required."}
            </p>
            <div className="mt-4 space-y-2.5">
              {(razorpayEnabled
                ? [
                    {
                      id: "upi" as const,
                      label: "Pay online (Razorpay)",
                      note: "UPI, Credit / Debit card, Netbanking, Wallets",
                      icon: CreditCard,
                    },
                    {
                      id: "cod" as const,
                      label: "Cash on Delivery",
                      note: "Pay when your parcel arrives",
                      icon: Truck,
                    },
                  ]
                : [
                    {
                      id: "upi" as const,
                      label: "UPI (Demo)",
                      note: "GPay, PhonePe, Paytm, or any UPI ID",
                      icon: Smartphone,
                    },
                    {
                      id: "card" as const,
                      label: "Credit / Debit card (Demo)",
                      note: "Visa, Mastercard, RuPay",
                      icon: CreditCard,
                    },
                    {
                      id: "cod" as const,
                      label: "Cash on Delivery",
                      note: "Pay when your parcel arrives",
                      icon: Truck,
                    },
                  ]
              ).map((m) => {
                const Icon = m.icon;
                const active = razorpayEnabled
                  ? m.id === "cod"
                    ? paymentMethod === "cod"
                    : paymentMethod !== "cod"
                  : paymentMethod === m.id;
                return (
                  <div
                    key={m.id}
                    className={`rounded-2xl border transition-colors ${
                      active ? "border-ink bg-surface/50" : "border-border bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className="flex w-full items-center gap-3.5 p-4 text-left"
                    >
                      <Icon className="h-5 w-5 text-ink-muted" strokeWidth={1.6} />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-ink">{m.label}</p>
                        <p className="text-xs text-ink-muted">{m.note}</p>
                      </div>
                      <span
                        className={`h-4 w-4 rounded-full border-2 ${
                          active ? "border-ink bg-ink" : "border-border"
                        }`}
                      />
                    </button>
                    {!razorpayEnabled && active && m.id === "upi" && (
                      <div className="border-t border-border/70 px-4 py-3">
                        <label htmlFor="upi-id" className="block text-xs font-medium text-ink-muted">
                          UPI ID (simulated)
                        </label>
                        <input
                          id="upi-id"
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="name@okaxis"
                          className="mt-1 h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-ink focus:border-ink focus:outline-none"
                        />
                      </div>
                    )}
                    {!razorpayEnabled && active && m.id === "card" && (
                      <div className="border-t border-border/70 px-4 py-3 text-xs text-ink-muted">
                        Using test card ending in <strong className="text-ink">4242</strong>.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-[28px] border border-border bg-white p-6 shadow-[0_20px_50px_-28px_rgba(20,20,19,0.12)] sm:p-7">
            <h2 className="text-lg font-medium tracking-[-0.02em] text-ink">
              Order summary
            </h2>

            <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto pr-1">
              {cart.map((item) => (
                <li
                  key={`${item.productId}-${item.size}`}
                  className="flex items-center gap-3.5"
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {item.size} × {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-medium text-ink tabular-nums">
                    {formatINR(item.price * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-5 border-t border-border pt-4">
              <div className="flex gap-2">
                <label htmlFor="co-coupon" className="sr-only">
                  Discount code
                </label>
                <input
                  id="co-coupon"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="Discount code (KORA10)"
                  className="h-10 flex-1 rounded-full border border-border bg-bg px-4 text-sm text-ink uppercase placeholder:normal-case placeholder:text-ink-subtle focus:border-ink focus:outline-none"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  className="btn-press h-10 rounded-full border border-border px-4 text-sm font-medium text-ink hover:border-ink"
                >
                  Apply
                </button>
              </div>
              {couponObj && (
                <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-sage">
                  <Tag className="h-3 w-3" />
                  {couponObj.code} — {couponObj.description}
                </p>
              )}
              {couponError && <p className="mt-2 text-xs text-danger">{couponError}</p>}
            </div>

            <dl className="mt-5 space-y-2.5 border-t border-border pt-4 text-sm">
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
                <dt className="text-ink-muted">
                  Shipping ({deliveryMethod === "express" ? "Express" : "Standard"})
                </dt>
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

            {formError && (
              <p className="mt-4 rounded-xl bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-press mt-6 flex h-12 w-full items-center justify-center rounded-full bg-ink text-[15px] font-medium text-white hover:bg-[#2a2a28] disabled:opacity-60"
            >
              {submitting
                ? "Processing…"
                : razorpayEnabled && paymentMethod !== "cod"
                ? `Pay ${formatINR(totals.total)} with Razorpay`
                : `Place order · ${formatINR(totals.total)}`}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
