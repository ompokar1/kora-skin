"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, Pencil, Plus, Trash2, X } from "lucide-react";
import { formatDate, formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import type { CategorySlug, Coupon, Order, OrderStatus, Product } from "@/lib/types";

const IMAGE_OPTIONS = [
  "/images/cleanser.jpg",
  "/images/serum.jpg",
  "/images/moisturizer.jpg",
  "/images/spf.jpg",
  "/images/night-oil.jpg",
  "/images/mist.jpg",
  "/images/mask.jpg",
  "/images/balm.jpg",
];

export default function AdminPage() {
  const { user, authLoading, refreshUser, showToast } = useStore();
  const [tab, setTab] = useState<"overview" | "products" | "orders" | "coupons">("overview");

  // Admin login state
  const showDemoHints = process.env.NEXT_PUBLIC_SHOW_DEMO_HINTS === "true";
  const [email, setEmail] = useState(showDemoHints ? "admin@koraskin.in" : "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Data
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [integrations, setIntegrations] = useState<{
    razorpayEnabled: boolean;
    emailEnabled: boolean;
  }>({ razorpayEnabled: false, emailEnabled: false });

  // Product modal
  const [editing, setEditing] = useState<Product | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [pName, setPName] = useState("");
  const [pTagline, setPTagline] = useState("");
  const [pCategory, setPCategory] = useState<CategorySlug>("serums");
  const [pPrice, setPPrice] = useState("990");
  const [pStock, setPStock] = useState("20");
  const [pSize, setPSize] = useState("50 ml");
  const [pImage, setPImage] = useState(IMAGE_OPTIONS[1]);
  const [pFeatured, setPFeatured] = useState(false);
  const [pDescription, setPDescription] = useState("");

  // Coupon form
  const [cCode, setCCode] = useState("");
  const [cType, setCType] = useState<"percent" | "fixed" | "shipping">("percent");
  const [cValue, setCValue] = useState("15");
  const [cMin, setCMin] = useState("999");

  const loadAdminData = useCallback(async () => {
    const [pRes, oRes, cRes, cfgRes] = await Promise.all([
      fetch("/api/products", { cache: "no-store" }),
      fetch("/api/orders", { cache: "no-store" }),
      fetch("/api/coupons", { cache: "no-store" }),
      fetch("/api/payments/razorpay/config", { cache: "no-store" }),
    ]);
    if (pRes.ok) setProducts((await pRes.json()).products || []);
    if (oRes.ok) setOrders((await oRes.json()).orders || []);
    if (cRes.ok) setCoupons((await cRes.json()).coupons || []);
    if (cfgRes.ok) setIntegrations(await cfgRes.json());
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      loadAdminData();
    }
  }, [user, loadAdminData]);

  useEffect(() => {
    if (!modalOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setModalOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setLoginError(data.error || "Sign in failed.");
      return;
    }
    if (data.user.role !== "admin") {
      setLoginError("This account does not have admin access.");
      return;
    }
    await refreshUser();
    showToast("Signed in as admin", "sage");
  }

  function openNewProduct() {
    setEditing(null);
    setPName("");
    setPTagline("");
    setPCategory("serums");
    setPPrice("990");
    setPStock("25");
    setPSize("30 ml");
    setPImage(IMAGE_OPTIONS[1]);
    setPFeatured(false);
    setPDescription("");
    setModalOpen(true);
  }

  function openEditProduct(p: Product) {
    setEditing(p);
    setPName(p.name);
    setPTagline(p.shortTagline);
    setPCategory(p.category);
    setPPrice(String(p.price));
    setPStock(String(p.stock));
    setPSize(p.size);
    setPImage(p.images[0] || IMAGE_OPTIONS[1]);
    setPFeatured(p.featured);
    setPDescription(p.description);
    setModalOpen(true);
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name: pName,
      shortTagline: pTagline,
      category: pCategory,
      price: Number(pPrice),
      stock: Number(pStock),
      size: pSize,
      image: pImage,
      featured: pFeatured,
      description: pDescription,
    };
    const res = editing
      ? await fetch(`/api/products/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
    if (res.ok) {
      setModalOpen(false);
      await loadAdminData();
      showToast(editing ? "Product updated" : "Product added", "sage");
    } else {
      const data = await res.json();
      showToast(data.error || "Could not save product", "error");
    }
  }

  async function deleteProduct(id: string) {
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadAdminData();
      showToast("Product deleted");
    }
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      showToast(`Order marked ${status}`, "sage");
    }
  }

  async function addCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: cCode,
        type: cType,
        value: Number(cValue),
        minSubtotal: Number(cMin),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not create code", "error");
      return;
    }
    setCCode("");
    await loadAdminData();
    showToast(`Created ${data.coupon.code}`, "sage");
  }

  async function toggleCoupon(coupon: Coupon) {
    const res = await fetch(`/api/coupons/${coupon.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !coupon.active }),
    });
    if (res.ok) {
      await loadAdminData();
      showToast(`${coupon.code} ${coupon.active ? "paused" : "activated"}`);
    }
  }

  async function deleteCoupon(id: string) {
    const res = await fetch(`/api/coupons/${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadAdminData();
      showToast("Code removed");
    }
  }

  const revenue = useMemo(
    () =>
      orders
        .filter((o) => o.status !== "Cancelled")
        .reduce((acc, o) => acc + o.total, 0),
    [orders]
  );
  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= 10).length,
    [products]
  );

  if (authLoading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="h-40 animate-pulse rounded-3xl bg-surface" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-md px-5 py-16 sm:px-8">
        <h1 className="text-3xl font-medium tracking-[-0.03em] text-ink">
          Studio admin
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Sign in with an admin account to manage products, inventory, orders, and
          discount codes.
        </p>

        <form
          onSubmit={handleAdminLogin}
          className="mt-7 space-y-4 rounded-3xl border border-border bg-white p-6"
        >
          <div>
            <label htmlFor="adm-email" className="block text-xs font-medium text-ink-muted">
              Admin email
            </label>
            <input
              id="adm-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="adm-pass" className="block text-xs font-medium text-ink-muted">
              Password
            </label>
            <div className="relative mt-1">
              <input
                id="adm-pass"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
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
          {loginError && <p className="text-xs text-danger">{loginError}</p>}
          <button
            type="submit"
            className="btn-press h-11 w-full rounded-full bg-ink text-sm font-medium text-white hover:bg-[#2a2a28]"
          >
            Sign in to admin
          </button>
          {showDemoHints && (
            <p className="border-t border-border pt-3 text-xs text-ink-muted">
              Demo admin:{" "}
              <button
                type="button"
                onClick={() => {
                  setEmail("admin@koraskin.in");
                  setPassword("admin1234");
                }}
                className="font-medium text-ink underline underline-offset-2"
              >
                admin@koraskin.in / admin1234
              </button>
            </p>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p
            className="text-sm italic text-ink-muted"
            style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
          >
            Inventory &amp; order console
          </p>
          <h1 className="mt-1 text-[clamp(1.9rem,3vw,2.5rem)] font-medium tracking-[-0.03em] text-ink">
            Studio admin
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage catalog, live stock, customer orders, and discount codes.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewProduct}
          className="btn-press inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-5 text-sm font-medium text-white hover:bg-[#2a2a28]"
        >
          <Plus className="h-4 w-4" />
          Add product
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(["overview", "products", "orders", "coupons"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`btn-press rounded-full px-4 py-2 text-sm font-medium capitalize transition-colors ${
              tab === t
                ? "bg-ink text-white"
                : "border border-border bg-white text-ink-muted hover:text-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === "overview" && (
        <div className="mt-8 space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-border bg-white p-5">
              <p className="text-xs text-ink-muted">Total revenue</p>
              <p className="mt-2 text-3xl font-medium tracking-[-0.03em] text-ink tabular-nums">
                {formatINR(revenue)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-white p-5">
              <p className="text-xs text-ink-muted">Orders</p>
              <p className="mt-2 text-3xl font-medium tracking-[-0.03em] text-ink tabular-nums">
                {orders.length}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-white p-5">
              <p className="text-xs text-ink-muted">Products</p>
              <p className="mt-2 text-3xl font-medium tracking-[-0.03em] text-ink tabular-nums">
                {products.length}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-white p-5">
              <p className="text-xs text-ink-muted">Low stock alerts (≤10)</p>
              <p className="mt-2 text-3xl font-medium tracking-[-0.03em] text-ink tabular-nums">
                {lowStockCount}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface/60 px-5 py-3 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sage" />
              Database: <strong className="text-ink">libSQL / Turso</strong>
            </span>
            <span className="text-border">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  integrations.razorpayEnabled ? "bg-sage" : "bg-[#b07a24]"
                }`}
              />
              Razorpay:{" "}
              <strong className="text-ink">
                {integrations.razorpayEnabled ? "Live test keys" : "Demo fallback"}
              </strong>
            </span>
            <span className="text-border">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  integrations.emailEnabled ? "bg-sage" : "bg-[#b07a24]"
                }`}
              />
              Resend Email:{" "}
              <strong className="text-ink">
                {integrations.emailEnabled ? "Live" : "Preview only"}
              </strong>
            </span>
          </div>

          <div className="rounded-3xl border border-border bg-white p-6">
            <h2 className="text-base font-medium text-ink">Recent orders</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="border-b border-border text-xs text-ink-subtle">
                  <tr>
                    <th className="py-2.5 font-medium">Order</th>
                    <th className="py-2.5 font-medium">Customer</th>
                    <th className="py-2.5 font-medium">Date</th>
                    <th className="py-2.5 font-medium">Total</th>
                    <th className="py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.slice(0, 5).map((o) => (
                    <tr key={o.id}>
                      <td className="py-3 font-medium text-ink tabular-nums">
                        <Link
                          href={`/order-confirmation/${o.orderNumber}`}
                          className="hover:underline"
                        >
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3 text-ink-muted">{o.address.fullName}</td>
                      <td className="py-3 text-ink-muted">{formatDate(o.createdAt)}</td>
                      <td className="py-3 font-medium text-ink tabular-nums">
                        {formatINR(o.total)}
                      </td>
                      <td className="py-3 text-ink-muted">{o.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Products */}
      {tab === "products" && (
        <div className="mt-8 overflow-x-auto rounded-3xl border border-border bg-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-border text-xs text-ink-subtle">
              <tr>
                <th className="px-5 py-3.5 font-medium">Product</th>
                <th className="px-4 py-3.5 font-medium">Category</th>
                <th className="px-4 py-3.5 font-medium">Price</th>
                <th className="px-4 py-3.5 font-medium">Stock</th>
                <th className="px-4 py-3.5 font-medium">Featured</th>
                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-surface">
                        <Image
                          src={p.images[0] || "/images/serum.jpg"}
                          alt={p.name}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <p className="font-medium text-ink">{p.name}</p>
                        <p className="text-xs text-ink-subtle">{p.size}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-ink-muted">{p.categoryLabel}</td>
                  <td className="px-4 py-3.5 font-medium text-ink tabular-nums">
                    {formatINR(p.price)}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums">
                    <span
                      className={
                        p.stock === 0
                          ? "font-medium text-danger"
                          : p.stock <= 10
                          ? "font-medium text-[#8a5b14]"
                          : "text-ink-muted"
                      }
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-muted">
                    {p.featured ? "Yes" : "No"}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        aria-label={`Edit ${p.name}`}
                        className="btn-press rounded-full p-2 text-ink-muted hover:bg-surface hover:text-ink"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProduct(p.id)}
                        aria-label={`Delete ${p.name}`}
                        className="btn-press rounded-full p-2 text-ink-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Orders */}
      {tab === "orders" && (
        <div className="mt-8 overflow-x-auto rounded-3xl border border-border bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-border text-xs text-ink-subtle">
              <tr>
                <th className="px-5 py-3.5 font-medium">Order</th>
                <th className="px-4 py-3.5 font-medium">Customer</th>
                <th className="px-4 py-3.5 font-medium">Items</th>
                <th className="px-4 py-3.5 font-medium">Payment</th>
                <th className="px-4 py-3.5 font-medium">Total</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/order-confirmation/${o.orderNumber}`}
                      className="font-medium text-ink tabular-nums hover:underline"
                    >
                      {o.orderNumber}
                    </Link>
                    <p className="text-xs text-ink-subtle">{formatDate(o.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-ink">{o.address.fullName}</p>
                    <p className="text-xs text-ink-subtle">{o.address.city}</p>
                  </td>
                  <td className="px-4 py-3.5 text-ink-muted">
                    {o.items.reduce((a, b) => a + b.quantity, 0)} items
                  </td>
                  <td className="px-4 py-3.5 text-xs uppercase text-ink-muted">
                    {o.paymentMethod}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-ink tabular-nums">
                    {formatINR(o.total)}
                  </td>
                  <td className="px-5 py-3.5">
                    <select
                      aria-label={`Status for ${o.orderNumber}`}
                      value={o.status}
                      onChange={(e) =>
                        updateOrderStatus(o.id, e.target.value as OrderStatus)
                      }
                      className="h-9 rounded-full border border-border bg-bg px-3 text-xs font-medium text-ink focus:border-ink focus:outline-none"
                    >
                      <option>Pending</option>
                      <option>Packed</option>
                      <option>Shipped</option>
                      <option>Delivered</option>
                      <option>Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Coupons */}
      {tab === "coupons" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={addCoupon}
            className="space-y-4 rounded-3xl border border-border bg-white p-6 lg:col-span-4"
          >
            <h2 className="text-base font-medium text-ink">New discount code</h2>
            <div>
              <label htmlFor="cpn-code" className="block text-xs font-medium text-ink-muted">
                Code
              </label>
              <input
                id="cpn-code"
                type="text"
                required
                value={cCode}
                onChange={(e) => setCCode(e.target.value.toUpperCase())}
                placeholder="WELCOME15"
                className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm uppercase text-ink focus:border-ink focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cpn-type" className="block text-xs font-medium text-ink-muted">
                  Type
                </label>
                <select
                  id="cpn-type"
                  value={cType}
                  onChange={(e) =>
                    setCType(e.target.value as "percent" | "fixed" | "shipping")
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
                >
                  <option value="percent">Percent (%)</option>
                  <option value="fixed">Flat (₹)</option>
                  <option value="shipping">Free shipping</option>
                </select>
              </div>
              <div>
                <label htmlFor="cpn-val" className="block text-xs font-medium text-ink-muted">
                  Value
                </label>
                <input
                  id="cpn-val"
                  type="number"
                  min={0}
                  disabled={cType === "shipping"}
                  value={cValue}
                  onChange={(e) => setCValue(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink tabular-nums disabled:opacity-40 focus:border-ink focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="cpn-min" className="block text-xs font-medium text-ink-muted">
                Minimum subtotal (₹)
              </label>
              <input
                id="cpn-min"
                type="number"
                min={0}
                value={cMin}
                onChange={(e) => setCMin(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink tabular-nums focus:border-ink focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="btn-press h-10 w-full rounded-full bg-ink text-sm font-medium text-white hover:bg-[#2a2a28]"
            >
              Create code
            </button>
          </form>

          <div className="space-y-3 lg:col-span-8">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-white p-5"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold tracking-wide text-ink">{c.code}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        c.active ? "bg-sage-soft text-sage" : "bg-surface text-ink-subtle"
                      }`}
                    >
                      {c.active ? "Active" : "Paused"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{c.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCoupon(c)}
                    className="btn-press rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-ink hover:border-ink"
                  >
                    {c.active ? "Pause" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCoupon(c.id)}
                    aria-label={`Delete ${c.code}`}
                    className="btn-press rounded-full p-2 text-ink-subtle hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add/Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? "Edit product" : "Add product"}
        >
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="Close modal"
            className="animate-fade-in fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
          />
          <form
            onSubmit={saveProduct}
            className="animate-toast-up relative max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-ink">
                {editing ? "Edit product" : "New product"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="btn-press rounded-full p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label htmlFor="m-name" className="block text-xs font-medium text-ink-muted">
                Name
              </label>
              <input
                id="m-name"
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="m-tag" className="block text-xs font-medium text-ink-muted">
                One-line summary
              </label>
              <input
                id="m-tag"
                type="text"
                value={pTagline}
                onChange={(e) => setPTagline(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="m-cat" className="block text-xs font-medium text-ink-muted">
                  Category
                </label>
                <select
                  id="m-cat"
                  value={pCategory}
                  onChange={(e) => setPCategory(e.target.value as CategorySlug)}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
                >
                  <option value="cleansers">Cleansers</option>
                  <option value="serums">Serums &amp; oils</option>
                  <option value="moisturizers">Moisturizers</option>
                  <option value="sun-care">Sun care</option>
                  <option value="mists-toners">Mists</option>
                  <option value="masks">Masks</option>
                  <option value="wellness">Balms &amp; care</option>
                </select>
              </div>
              <div>
                <label htmlFor="m-size" className="block text-xs font-medium text-ink-muted">
                  Size
                </label>
                <input
                  id="m-size"
                  type="text"
                  value={pSize}
                  onChange={(e) => setPSize(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="m-price" className="block text-xs font-medium text-ink-muted">
                  Price (₹)
                </label>
                <input
                  id="m-price"
                  type="number"
                  min={1}
                  required
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink tabular-nums focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="m-stock" className="block text-xs font-medium text-ink-muted">
                  Stock
                </label>
                <input
                  id="m-stock"
                  type="number"
                  min={0}
                  required
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink tabular-nums focus:border-ink focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="m-img" className="block text-xs font-medium text-ink-muted">
                Studio image
              </label>
              <select
                id="m-img"
                value={pImage}
                onChange={(e) => setPImage(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
              >
                {IMAGE_OPTIONS.map((img) => (
                  <option key={img} value={img}>
                    {img.replace("/images/", "")}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="m-desc" className="block text-xs font-medium text-ink-muted">
                Description
              </label>
              <textarea
                id="m-desc"
                rows={3}
                value={pDescription}
                onChange={(e) => setPDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-bg p-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={pFeatured}
                onChange={(e) => setPFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-ink"
              />
              Feature on Home page
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-press h-10 rounded-full border border-border px-5 text-sm font-medium text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-press h-10 rounded-full bg-ink px-6 text-sm font-medium text-white hover:bg-[#2a2a28]"
              >
                {editing ? "Save changes" : "Add product"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
