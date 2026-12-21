"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, formatINR } from "@/lib/format";
import { ProductCard } from "@/components/product/ProductCard";
import { GradientWaves } from "@/components/motion/GradientWaves";
import type { Product } from "@/lib/types";

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [sort, setSort] = useState(searchParams.get("sort") || "featured");
  const [maxPrice, setMaxPrice] = useState<number>(2500);
  const [inStockOnly, setInStockOnly] = useState(false);

  // Sync URL updates (e.g. clicking navbar category or header search)
  useEffect(() => {
    setQuery(searchParams.get("q") || "");
    setCategory(searchParams.get("category") || "all");
    setSort(searchParams.get("sort") || "featured");
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (category && category !== "all") params.set("category", category);
      if (sort) params.set("sort", sort);
      if (maxPrice < 2500) params.set("maxPrice", String(maxPrice));
      if (inStockOnly) params.set("inStock", "true");
      try {
        const res = await fetch(`/api/products?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok && active) {
          const data = await res.json();
          setProducts(data.products || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    const timer = setTimeout(load, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, category, sort, maxPrice, inStockOnly]);

  function selectCategory(slug: string) {
    setCategory(slug);
    const params = new URLSearchParams(searchParams.toString());
    if (slug === "all") params.delete("category");
    else params.set("category", slug);
    router.replace(params.toString() ? `/shop?${params.toString()}` : "/shop", {
      scroll: false,
    });
  }

  function clearFilters() {
    setQuery("");
    setCategory("all");
    setSort("featured");
    setMaxPrice(2500);
    setInStockOnly(false);
    router.replace("/shop", { scroll: false });
  }

  const hasFilters =
    Boolean(query.trim()) ||
    category !== "all" ||
    maxPrice < 2500 ||
    inStockOnly ||
    sort !== "featured";

  const activeCategoryLabel = useMemo(
    () => CATEGORIES.find((c) => c.slug === category)?.label || "All essentials",
    [category]
  );

  return (
    <div>
      {/* Luxury editorial header band matching Home */}
      <section className="relative overflow-hidden border-b border-border bg-[#EFEAE1]">
        <GradientWaves
          baseColor="#F3EDE2"
          waveColor="#E1CCA9"
          accentColor="#CFDAD0"
          amplitude={1.2}
          speed={0.4}
        />
        <div className="relative z-10 mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p
                className="text-sm italic text-ink-muted"
                style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
              >
                Small-batch botanical care
              </p>
              <h1 className="mt-1 text-[clamp(2.2rem,4vw,3.2rem)] font-medium leading-[1.06] tracking-[-0.03em] text-ink">
                {activeCategoryLabel}
              </h1>
              <p className="mt-2 max-w-lg text-[15px] text-ink-muted">
                Gentle, fragrance-free skincare for daily routines. Filter by category,
                price, or active ingredients.
              </p>
            </div>
            <p className="text-sm font-medium text-ink tabular-nums">
              {loading ? "Updating…" : `${products.length} product${products.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">

      {/* Category pills */}
      <div
        className="mt-6 flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Filter by category"
      >
        {CATEGORIES.map((cat) => {
          const active = category === cat.slug;
          return (
            <button
              key={cat.slug}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectCategory(cat.slug)}
              className={`btn-press shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-ink text-white"
                  : "border border-border bg-white text-ink-muted hover:border-ink/40 hover:text-ink"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Controls bar */}
      <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-border bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            strokeWidth={1.6}
          />
          <label htmlFor="shop-search" className="sr-only">
            Search skincare products
          </label>
          <input
            id="shop-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, ingredient, skin type…"
            className="h-10 w-full rounded-full border border-border bg-bg pl-10 pr-4 text-sm text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2.5 text-sm text-ink-muted">
            <SlidersHorizontal className="h-4 w-4 text-ink-subtle" strokeWidth={1.6} />
            <label htmlFor="price-range" className="whitespace-nowrap">
              Up to <span className="font-medium text-ink tabular-nums">{formatINR(maxPrice)}</span>
            </label>
            <input
              id="price-range"
              type="range"
              min={500}
              max={2500}
              step={100}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-24 accent-ink sm:w-28"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-ink"
            />
            In stock only
          </label>

          <div className="relative flex items-center">
            <label htmlFor="shop-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="shop-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-10 appearance-none rounded-full border border-border bg-bg pl-4 pr-9 py-0 text-sm leading-[38px] text-ink focus:border-ink focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to high</option>
              <option value="price-desc">Price: High to low</option>
              <option value="rating">Highest rated</option>
              <option value="newest">Newest</option>
            </select>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="btn-press inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="animate-pulse">
              <div className="aspect-square rounded-2xl bg-surface-strong/70" />
              <div className="mt-3.5 h-4 w-2/3 rounded bg-surface-strong/70" />
              <div className="mt-2 h-3 w-1/2 rounded bg-surface-strong/50" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-16 rounded-3xl border border-border bg-white px-6 py-16 text-center">
          <p className="text-lg font-medium text-ink">No matching products found</p>
          <p className="mt-1.5 text-sm text-ink-muted">
            Try raising the price limit or clearing your search term.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="btn-press mt-6 inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-medium text-white hover:bg-[#2a2a28]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <div className="h-10 w-48 animate-pulse rounded bg-surface-strong/70" />
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
