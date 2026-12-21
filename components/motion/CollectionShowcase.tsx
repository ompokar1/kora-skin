"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import type { Product } from "@/lib/types";

type FilterKey = "featured" | "morning" | "evening" | "all";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "featured", label: "Bestsellers" },
  { key: "morning", label: "Morning" },
  { key: "evening", label: "Evening" },
  { key: "all", label: "All 8" },
];

export function CollectionShowcase({ products }: { products: Product[] }) {
  const [filter, setFilter] = useState<FilterKey>("featured");

  const visible = useMemo(() => {
    switch (filter) {
      case "morning":
        return products.filter((p) =>
          [
            "cloud-oat-gel-cleanser",
            "c15-brightening-serum",
            "chamomile-hydro-mist",
            "mineral-shield-spf50",
          ].includes(p.slug)
        );
      case "evening":
        return products.filter((p) =>
          [
            "cloud-oat-gel-cleanser",
            "ceramide-barrier-cream",
            "rosehip-recovery-oil",
            "pink-kaolin-reset-mask",
          ].includes(p.slug)
        );
      case "all":
        return products;
      default:
        return products.filter((p) => p.featured).slice(0, 4);
    }
  }, [filter, products]);

  return (
    <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <h2 className="text-[clamp(1.85rem,3.4vw,2.7rem)] font-medium leading-[1.08] tracking-[-0.03em] text-ink">
            The collection
          </h2>
          <p className="mt-2 max-w-md text-[15px] text-ink-muted">
            Every bottle is fragrance-free, pH-balanced, and made to layer cleanly
            without pilling or heaviness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Interactive sliding pill filter */}
          <div
            role="tablist"
            aria-label="Filter collection"
            className="inline-flex rounded-full border border-border bg-white/80 p-1 shadow-[0_2px_12px_rgba(20,20,19,0.04)] backdrop-blur-md"
          >
            {FILTERS.map((f) => {
              const active = filter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f.key)}
                  className={`btn-press whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-200 sm:px-4 ${
                    active
                      ? "bg-ink text-white shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <Link
            href="/shop"
            className="btn-press group inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-ink-muted"
          >
            Full shop
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              strokeWidth={1.6}
            />
          </Link>
        </div>
      </div>

      <div
        key={filter}
        className="animate-soft-rise mt-12 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4"
      >
        {visible.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
