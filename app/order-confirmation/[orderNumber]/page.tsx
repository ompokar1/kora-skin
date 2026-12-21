"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Mail, X } from "lucide-react";
import { formatDate, formatINR } from "@/lib/format";
import type { Order } from "@/lib/types";

function OrderConfirmationContent() {
  const params = useParams<{ orderNumber: string }>();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [order, setOrder] = useState<Order | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [emailOpen, setEmailOpen] = useState(false);

  useEffect(() => {
    const query = token ? `?token=${encodeURIComponent(token)}` : "";
    fetch(`/api/orders/${params.orderNumber}${query}`, { cache: "no-store" })
      .then((res) => {
        if (res.status === 403) {
          setForbidden(true);
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => setOrder(data?.order || null))
      .finally(() => setLoading(false));
  }, [params.orderNumber, token]);

  useEffect(() => {
    if (!emailOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setEmailOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [emailOpen]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
        <div className="h-48 animate-pulse rounded-3xl bg-surface" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center sm:px-8">
        <h1 className="text-2xl font-medium text-ink">
          {forbidden ? "Sign in to view this order" : "Order not found"}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {forbidden
            ? `Order ${params.orderNumber} is private. Sign in with the account that placed it or open it from your confirmation link.`
            : `We couldn't find order ${params.orderNumber}.`}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {forbidden && (
            <Link
              href="/account"
              className="btn-press inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-medium text-white"
            >
              Sign in
            </Link>
          )}
          <Link
            href="/shop"
            className={`btn-press inline-flex h-11 items-center rounded-full px-6 text-sm font-medium ${
              forbidden
                ? "border border-border bg-white text-ink hover:border-ink"
                : "bg-ink text-white"
            }`}
          >
            Back to shop
          </Link>
        </div>
      </div>
    );
  }

  const paymentLabel =
    order.paymentStatus === "paid"
      ? "Razorpay (Verified)"
      : order.paymentMethod === "upi"
      ? "UPI / Razorpay (Demo test)"
      : order.paymentMethod === "card"
      ? "Card (Demo test)"
      : "Cash on Delivery";

  const emailNote =
    order.emailStatus === "sent"
      ? `Sent to ${order.address.email} via Resend.`
      : order.emailStatus === "failed"
      ? `Could not send live email to ${order.address.email}; preview stored below.`
      : `Confirmation email generated for ${order.address.email} (local preview mode).`;

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="rounded-3xl border border-border bg-white p-7 sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sage-soft text-sage">
          <Check className="h-6 w-6" strokeWidth={2} />
        </div>

        <h1 className="mt-6 text-[clamp(1.85rem,3vw,2.5rem)] font-medium leading-tight tracking-[-0.03em] text-ink">
          Thank you, {order.address.fullName.split(" ")[0]}.
        </h1>
        <p className="mt-2 text-[15px] text-ink-muted">
          Your order <strong className="text-ink tabular-nums">{order.orderNumber}</strong> is
          confirmed. {emailNote}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setEmailOpen(true)}
            className="btn-press inline-flex h-10 items-center gap-2 rounded-full border border-ink px-5 text-sm font-medium text-ink hover:bg-ink hover:text-white"
          >
            <Mail className="h-4 w-4" strokeWidth={1.6} />
            Preview confirmation email
          </button>
          <Link
            href="/account"
            className="btn-press inline-flex h-10 items-center rounded-full border border-border bg-bg px-5 text-sm font-medium text-ink hover:border-ink"
          >
            View order history
          </Link>
        </div>

        <div className="mt-8 grid gap-6 border-t border-border pt-7 sm:grid-cols-2">
          <div className="text-sm leading-relaxed text-ink-muted">
            <p className="font-medium text-ink">Shipping address</p>
            <p className="mt-1.5">
              {order.address.fullName} · {order.address.phone}
              <br />
              {order.address.line1}
              {order.address.line2 ? `, ${order.address.line2}` : ""}
              <br />
              {order.address.city}, {order.address.state} {order.address.postalCode}
            </p>
          </div>
          <div className="text-sm leading-relaxed text-ink-muted">
            <p className="font-medium text-ink">Payment &amp; dispatch</p>
            <p className="mt-1.5">
              {paymentLabel}
              <br />
              Ref: <span className="text-ink tabular-nums">{order.paymentReference}</span>
              <br />
              Placed {formatDate(order.createdAt)} ·{" "}
              {order.deliveryMethod === "express" ? "1–2 business days" : "3–5 business days"}
            </p>
          </div>
        </div>

        <ul className="mt-8 divide-y divide-border border-t border-border">
          {order.items.map((item) => (
            <li
              key={`${item.productId}-${item.size}`}
              className="flex items-center gap-4 py-4"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface">
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="64px"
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

        <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-muted">Subtotal</dt>
            <dd className="text-ink tabular-nums">{formatINR(order.subtotal)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-sage">
              <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
              <dd className="tabular-nums">−{formatINR(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-ink-muted">Shipping</dt>
            <dd className="text-ink tabular-nums">
              {order.shipping === 0 ? "Free" : formatINR(order.shipping)}
            </dd>
          </div>
          <div className="flex justify-between text-xs text-ink-subtle">
            <dt>GST included (12%)</dt>
            <dd className="tabular-nums">{formatINR(order.tax)}</dd>
          </div>
          <div className="flex justify-between border-t border-border pt-3 text-base font-semibold text-ink">
            <dt>Total paid</dt>
            <dd className="tabular-nums">{formatINR(order.total)}</dd>
          </div>
        </dl>

        <div className="mt-8 flex justify-end">
          <Link
            href="/shop"
            className="btn-press inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-white hover:bg-[#2a2a28]"
          >
            Continue shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Email preview modal */}
      {emailOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmation email preview"
        >
          <button
            type="button"
            onClick={() => setEmailOpen(false)}
            aria-label="Close email preview"
            className="animate-fade-in fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
          />
          <div className="animate-toast-up relative flex h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div className="text-sm">
                <p className="font-medium text-ink">Email confirmation preview</p>
                <p className="text-xs text-ink-muted">To: {order.address.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEmailOpen(false)}
                aria-label="Close preview"
                className="btn-press flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <iframe
              title="Order confirmation email"
              srcDoc={order.emailHtml}
              className="h-full w-full flex-1 bg-bg"
              sandbox=""
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
          <div className="h-48 animate-pulse rounded-3xl bg-surface" />
        </div>
      }
    >
      <OrderConfirmationContent />
    </Suspense>
  );
}
