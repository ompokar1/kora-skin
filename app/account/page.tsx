"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Heart, LogOut, Package, User as UserIcon } from "lucide-react";
import { formatDate, formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard } from "@/components/product/ProductCard";
import type { Order, Product } from "@/lib/types";

function StatusPill({ status }: { status: Order["status"] }) {
  const styles: Record<Order["status"], string> = {
    Pending: "bg-[#f6efe2] text-[#7a5414]",
    Packed: "bg-[#eceef2] text-[#3a4458]",
    Shipped: "bg-[#e8eff2] text-[#285060]",
    Delivered: "bg-sage-soft text-sage",
    Cancelled: "bg-danger-soft text-danger",
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}>
      {status}
    </span>
  );
}

function AccountContent() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "wishlist"
      ? "wishlist"
      : searchParams.get("tab") === "profile"
      ? "profile"
      : "orders";

  const { user, authLoading, refreshUser, setUser, wishlist, showToast } = useStore();
  const [tab, setTab] = useState<"orders" | "wishlist" | "profile">(initialTab);
  const [mode, setMode] = useState<"login" | "signup">("login");

  // Auth form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  // Logged-in data
  const [orders, setOrders] = useState<Order[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("");
  const [addrPin, setAddrPin] = useState("");

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "wishlist" || t === "profile" || t === "orders") {
      setTab(t === "wishlist" && user?.role === "admin" ? "orders" : t);
    }
    const err = searchParams.get("authError");
    if (err) {
      const messages: Record<string, string> = {
        google_not_configured: "Google sign-in is not configured yet.",
        google_cancelled: "Google sign-in was cancelled.",
        google_state_invalid: "Security check expired. Please try again.",
        google_email_unverified: "Please use a verified Google email address.",
      };
      setAuthError(
        messages[err] || "Could not sign in with Google. Please try again."
      );
    }
  }, [searchParams, user?.role]);

  useEffect(() => {
    if (user?.role === "admin" && tab === "wishlist") {
      setTab("orders");
    }
  }, [user?.role, tab]);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.googleEnabled === "boolean") {
          setGoogleEnabled(data.googleEnabled);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/products", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { products: [] }))
      .then((data) => setAllProducts(data.products || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    setProfileName(user.name);
    setProfilePhone(user.phone || "");
    setAddrLine1(user.savedAddress?.line1 || "");
    setAddrCity(user.savedAddress?.city || "");
    setAddrState(user.savedAddress?.state || "");
    setAddrPin(user.savedAddress?.postalCode || "");

    fetch("/api/orders", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { orders: [] }))
      .then((data) => setOrders(data.orders || []))
      .catch(() => {});
  }, [user]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setSubmitting(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login" ? { email, password } : { name, email, password }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Authentication failed.");
        return;
      }
      await refreshUser();
      showToast(mode === "login" ? "Welcome back" : "Account created", "sage");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setOrders([]);
    showToast("Signed out");
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: profileName,
        phone: profilePhone,
        savedAddress: {
          line1: addrLine1,
          city: addrCity,
          state: addrState,
          postalCode: addrPin,
          country: "India",
        },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
      showToast("Profile updated", "sage");
    }
  }

  const wishlistProducts = allProducts.filter((p) => wishlist.includes(p.id));

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8">
        <div className="h-40 animate-pulse rounded-3xl bg-surface" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h1 className="text-[clamp(1.9rem,3vw,2.5rem)] font-medium tracking-[-0.03em] text-ink">
              {mode === "login" ? "Sign in" : "Create account"}
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Track orders, save your address, and keep your wishlist synced.
            </p>

            <form
              onSubmit={handleAuth}
              className="mt-7 space-y-4 rounded-3xl border border-border bg-white p-6"
            >
              <div className="grid grid-cols-2 gap-1 rounded-full bg-surface p-1 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setAuthError("");
                  }}
                  className={`rounded-full py-2 font-medium transition-colors ${
                    mode === "login" ? "bg-white text-ink shadow-xs" : "text-ink-muted"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setAuthError("");
                  }}
                  className={`rounded-full py-2 font-medium transition-colors ${
                    mode === "signup" ? "bg-white text-ink shadow-xs" : "text-ink-muted"
                  }`}
                >
                  Sign up
                </button>
              </div>

              {googleEnabled && (
                <>
                  <a
                    href="/api/auth/google"
                    className="btn-press flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-border bg-white text-sm font-medium text-ink transition-colors hover:border-ink/40 hover:bg-surface/40"
                  >
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                      />
                    </svg>
                    Continue with Google
                  </a>
                  <div className="flex items-center gap-3 text-[11px] text-ink-subtle">
                    <span className="h-px flex-1 bg-border" />
                    <span>or continue with email</span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                </>
              )}

              {mode === "signup" && (
                <div>
                  <label htmlFor="acc-name" className="block text-xs font-medium text-ink-muted">
                    Full name
                  </label>
                  <input
                    id="acc-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ananya Rao"
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="acc-email" className="block text-xs font-medium text-ink-muted">
                  Email
                </label>
                <input
                  id="acc-email"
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
                <label htmlFor="acc-pass" className="block text-xs font-medium text-ink-muted">
                  Password
                </label>
                <div className="relative mt-1">
                  <input
                    id="acc-pass"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="h-11 w-full rounded-xl border border-border bg-bg pl-3.5 pr-11 text-sm text-ink focus:border-ink focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={1.6} />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>

              {authError && <p className="text-xs text-danger">{authError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="btn-press h-11 w-full rounded-full bg-ink text-sm font-medium text-white hover:bg-[#2a2a28] disabled:opacity-50"
              >
                {submitting
                  ? "Please wait…"
                  : mode === "login"
                  ? "Sign in"
                  : "Create account"}
              </button>

              {process.env.NEXT_PUBLIC_SHOW_DEMO_HINTS === "true" && (
                <div className="border-t border-border pt-4 text-xs text-ink-muted">
                  <p className="font-medium text-ink">Demo credentials</p>
                  <p className="mt-1">
                    Customer:{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setEmail("ananya@koraskin.in");
                        setPassword("kora1234");
                      }}
                      className="underline underline-offset-2 hover:text-ink"
                    >
                      ananya@koraskin.in / kora1234
                    </button>
                  </p>
                  <p className="mt-0.5">
                    Admin:{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setEmail("admin@koraskin.in");
                        setPassword("admin1234");
                      }}
                      className="underline underline-offset-2 hover:text-ink"
                    >
                      admin@koraskin.in / admin1234
                    </button>
                  </p>
                </div>
              )}
            </form>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-xl font-medium tracking-[-0.02em] text-ink">
              Saved on this device ({wishlistProducts.length})
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Sign in anytime to sync your wishlist with your account.
            </p>
            {wishlistProducts.length === 0 ? (
              <div className="mt-6 rounded-3xl border border-border bg-white px-6 py-14 text-center">
                <Heart className="mx-auto h-6 w-6 text-ink-subtle" strokeWidth={1.5} />
                <p className="mt-3 text-sm font-medium text-ink">No saved products yet</p>
                <Link
                  href="/shop"
                  className="btn-press mt-4 inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-medium text-white"
                >
                  Browse shop
                </Link>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
                {wishlistProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p
            className="text-sm italic text-ink-muted"
            style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
          >
            Member account
          </p>
          <h1 className="mt-1 text-[clamp(1.9rem,3vw,2.5rem)] font-medium tracking-[-0.03em] text-ink">
            Hello, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {user.email}
            {user.role === "admin" && " · Studio admin"}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="btn-press inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-medium text-white hover:bg-[#2a2a28]"
            >
              Open admin
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="btn-press inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-white px-4 text-sm font-medium text-ink hover:border-ink"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.6} />
            Sign out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-2">
        {[
          { id: "orders" as const, label: `Orders (${orders.length})`, icon: Package },
          ...(user.role === "admin"
            ? []
            : [{ id: "wishlist" as const, label: `Wishlist (${wishlistProducts.length})`, icon: Heart }]),
          { id: "profile" as const, label: "Profile & address", icon: UserIcon },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`btn-press inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors ${
                tab === item.id
                  ? "bg-ink text-white"
                  : "border border-border bg-white text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={1.6} />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {tab === "orders" && (
        <div className="mt-8 space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-3xl border border-border bg-white px-6 py-16 text-center">
              <p className="text-base font-medium text-ink">No orders yet</p>
              <Link
                href="/shop"
                className="btn-press mt-4 inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-medium text-white"
              >
                Shop essentials
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-[15px] font-medium text-ink tabular-nums">
                      {order.orderNumber}
                    </span>
                    <StatusPill status={order.status} />
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    {formatDate(order.createdAt)} · {order.items.length} item
                    {order.items.length === 1 ? "" : "s"} ·{" "}
                    {order.items.map((i) => i.name).join(", ")}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="text-base font-medium text-ink tabular-nums">
                    {formatINR(order.total)}
                  </span>
                  <Link
                    href={`/order-confirmation/${order.orderNumber}`}
                    className="btn-press inline-flex h-9 items-center rounded-full border border-border px-4 text-xs font-medium text-ink hover:border-ink"
                  >
                    View receipt
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Wishlist Tab (customers only) */}
      {tab === "wishlist" && user.role !== "admin" && (
        <div className="mt-8">
          {wishlistProducts.length === 0 ? (
            <div className="rounded-3xl border border-border bg-white px-6 py-16 text-center">
              <p className="text-base font-medium text-ink">Your wishlist is empty</p>
              <Link
                href="/shop"
                className="btn-press mt-4 inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-medium text-white"
              >
                Explore skincare
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Profile Tab */}
      {tab === "profile" && (
        <form
          onSubmit={saveProfile}
          className="mt-8 max-w-xl space-y-4 rounded-3xl border border-border bg-white p-6 sm:p-7"
        >
          <h2 className="text-lg font-medium text-ink">Saved details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-name" className="block text-xs font-medium text-ink-muted">
                Full name
              </label>
              <input
                id="pf-name"
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pf-phone" className="block text-xs font-medium text-ink-muted">
                Phone
              </label>
              <input
                id="pf-phone"
                type="tel"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label htmlFor="pf-addr" className="block text-xs font-medium text-ink-muted">
              Home address
            </label>
            <input
              id="pf-addr"
              type="text"
              value={addrLine1}
              onChange={(e) => setAddrLine1(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="pf-city" className="block text-xs font-medium text-ink-muted">
                City
              </label>
              <input
                id="pf-city"
                type="text"
                placeholder="Bengaluru"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pf-state" className="block text-xs font-medium text-ink-muted">
                State
              </label>
              <input
                id="pf-state"
                type="text"
                placeholder="Karnataka"
                value={addrState}
                onChange={(e) => setAddrState(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pf-pin" className="block text-xs font-medium text-ink-muted">
                PIN code
              </label>
              <input
                id="pf-pin"
                type="text"
                inputMode="numeric"
                placeholder="560038"
                value={addrPin}
                onChange={(e) => setAddrPin(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink tabular-nums focus:border-ink focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="btn-press inline-flex h-10 items-center rounded-full bg-ink px-6 text-sm font-medium text-white hover:bg-[#2a2a28]"
          >
            Save changes
          </button>
        </form>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8">
          <div className="h-40 animate-pulse rounded-3xl bg-surface" />
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
