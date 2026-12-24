"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import { Magnetic } from "./Magnetic";
import type { Product } from "@/lib/types";

interface RoutineStep {
  step: string;
  timing: string;
  note: string;
  productSlug: string;
}

const ROUTINES: Record<
  "am" | "pm",
  { label: string; headline: string; summary: string; steps: RoutineStep[] }
> = {
  am: {
    label: "Morning",
    headline: "Protect and brighten in three minutes.",
    summary:
      "Lightweight antioxidants paired with sheer mineral zinc that sits comfortably under humid Indian skies.",
    steps: [
      {
        step: "Cleanse",
        timing: "45 seconds",
        note: "Lift overnight oils without stripping your barrier.",
        productSlug: "cloud-oat-gel-cleanser",
      },
      {
        step: "Treat",
        timing: "3–4 drops",
        note: "15% L-ascorbic acid to soften dullness and marks.",
        productSlug: "c15-brightening-serum",
      },
      {
        step: "Shield",
        timing: "2 finger lengths",
        note: "Zero-sting zinc oxide PA++++, satin-matte finish.",
        productSlug: "mineral-shield-spf50",
      },
    ],
  },
  pm: {
    label: "Evening",
    headline: "Reset and cushion skin overnight.",
    summary:
      "Calm daily irritation and lock in skin-identical ceramides and cold-pressed botanical oils while you sleep.",
    steps: [
      {
        step: "Cleanse",
        timing: "60 seconds",
        note: "Dissolve sunscreen and city dust on the first rinse.",
        productSlug: "cloud-oat-gel-cleanser",
      },
      {
        step: "Moisturize",
        timing: "Pea-sized scoop",
        note: "Five ceramides and squalane to repair dry patches.",
        productSlug: "ceramide-barrier-cream",
      },
      {
        step: "Seal",
        timing: "2–3 drops",
        note: "Cold-pressed rosehip oil for rested morning glow.",
        productSlug: "rosehip-recovery-oil",
      },
    ],
  },
};

export function RoutineShowcase({ products }: { products: Product[] }) {
  const { addToCart } = useStore();
  const [period, setPeriod] = useState<"am" | "pm">("am");
  const [activeIdx, setActiveIdx] = useState(0);

  const routine = ROUTINES[period];
  const resolvedSteps = routine.steps
    .map((s) => ({
      ...s,
      product: products.find((p) => p.slug === s.productSlug),
    }))
    .filter((s): s is RoutineStep & { product: Product } => Boolean(s.product));

  const active = resolvedSteps[activeIdx] || resolvedSteps[0];
  const routineTotal = resolvedSteps.reduce((sum, s) => sum + s.product.price, 0);

  function addFullRoutine() {
    resolvedSteps.forEach(({ product }) => {
      addToCart({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        size: product.size,
        price: product.price,
        image: product.images[0] || "/images/serum.jpg",
        maxStock: product.stock,
      });
    });
  }

  function switchPeriod(next: "am" | "pm") {
    setPeriod(next);
    setActiveIdx(0);
  }

  return (
    <section id="routines" className="scroll-mt-16 border-y border-border bg-white">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6">
          {/* Sliding pill AM/PM switcher */}
          <div
            role="tablist"
            aria-label="Choose routine time"
            className="relative inline-grid grid-cols-2 rounded-full border border-border bg-surface p-1"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full bg-white shadow-[0_2px_10px_rgba(20,20,19,0.08)] transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
              style={{
                transform:
                  period === "am" ? "translateX(4px)" : "translateX(calc(100% + 4px))",
              }}
            />
            {(["am", "pm"] as const).map((p) => (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={period === p}
                onClick={() => switchPeriod(p)}
                className={`pill-tab relative z-10 ${
                  period === p ? "text-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                {ROUTINES[p].label}
              </button>
            ))}
          </div>

          <h2
            key={`h-${period}`}
            className="animate-soft-rise mt-6 text-[length:var(--text-section)] font-medium leading-[1.1] tracking-[-0.03em] text-ink"
          >
            {routine.headline}
          </h2>
          <p
            key={`p-${period}`}
            className="animate-soft-rise mt-3 max-w-lg text-base leading-relaxed text-ink-muted"
            style={{ animationDelay: "50ms" }}
          >
            {routine.summary}
          </p>

          <div className="mt-8 space-y-2.5" role="group" aria-label={`${routine.label} routine steps`}>
            {resolvedSteps.map((item, idx) => {
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={`${period}-${item.product.id}`}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveIdx(idx)}
                  className={`group flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-[transform,background-color,border-color,box-shadow] duration-200 ${
                    isSelected
                      ? "border-ink bg-bg shadow-[0_8px_24px_rgba(20,20,19,0.06)]"
                      : "border-border bg-surface/40 hover:border-ink/30 hover:bg-bg/80"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-sage">
                        Step {idx + 1} · {item.step}
                      </span>
                      <span className="text-xs text-ink-subtle">· {item.timing}</span>
                    </div>
                    <p className="mt-1 text-base font-medium text-ink">
                      {item.product.name}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">{item.note}</p>
                  </div>
                  <span className="shrink-0 text-sm font-medium text-ink tabular-nums">
                    {formatINR(item.product.price)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            {resolvedSteps.length > 0 && (
              <Magnetic className="flex-1">
                <button
                  type="button"
                  onClick={addFullRoutine}
                  className="btn-primary h-12 w-full"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.75} />
                  Add full routine · {formatINR(routineTotal)}
                </button>
              </Magnetic>
            )}
            {active && (
              <button
                type="button"
                onClick={() =>
                  addToCart({
                    productId: active.product.id,
                    slug: active.product.slug,
                    name: active.product.name,
                    size: active.product.size,
                    price: active.product.price,
                    image: active.product.images[0] || "/images/serum.jpg",
                    maxStock: active.product.stock,
                  })
                }
                className="btn-secondary h-12 shrink-0"
              >
                Add {active.step} · {formatINR(active.product.price)}
              </button>
            )}
          </div>
          <Link
            href="/shop"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
          >
            Browse full shop
            <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
          </Link>
        </div>

        {/* Crossfading showcase frame */}
        <div className="lg:col-span-6">
          {active && (
            <Link
              href={`/products/${active.product.slug}`}
              className="group relative block aspect-[4/3] overflow-hidden rounded-3xl bg-surface"
            >
              <Image
                key={active.product.id}
                src={active.product.images[0] || "/images/editorial-shelf.jpg"}
                alt={active.product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="animate-image-fade card-image-zoom object-cover"
              />
              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-2xl border border-white/60 bg-white/85 px-4 py-3 backdrop-blur-md transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-y-0.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {active.product.name}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {active.product.keyActives.slice(0, 2).join(" · ")}
                  </p>
                </div>
                <span className="ml-3 shrink-0 rounded-full bg-ink px-3 py-1 text-xs font-medium text-white tabular-nums">
                  {formatINR(active.product.price)}
                </span>
              </div>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
