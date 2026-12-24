"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ParallaxFrame } from "./ParallaxFrame";
import { Magnetic } from "./Magnetic";

const ACTIVES = [
  {
    id: "vitc",
    label: "15% Vitamin C",
    headline: "Brightens dull tone without stinging.",
    description:
      "L-ascorbic acid stabilized with 1% Vitamin E and 0.5% ferulic acid in amber UV glass. Helps soften post-breakout marks in four to six weeks.",
    slug: "c15-brightening-serum",
    gradient:
      "radial-gradient(ellipse 100% 90% at 25% 40%, #FAF0DD 0%, #EFE1C8 60%, #E7D3B1 100%)",
    accent: "#8A561E",
    metrics: [
      { label: "Radiance support", value: 94 },
      { label: "UV antioxidant shield", value: 90 },
      { label: "Weightless finish", value: 96 },
    ],
    specA: { value: "pH 3.5", label: "Active stability window" },
    specB: { value: "Monthly", label: "Small-batch pour cycle" },
  },
  {
    id: "ceramide",
    label: "5 Ceramides",
    headline: "Rebuilds the skin barrier calmly.",
    description:
      "Skin-identical ceramides NP, AP, EOP, NS, and AS paired with cholesterol and 6% plant squalane to quiet redness and overnight dryness.",
    slug: "ceramide-barrier-cream",
    gradient:
      "radial-gradient(ellipse 100% 90% at 25% 40%, #FAF8F4 0%, #F0ECE3 60%, #E3DCD0 100%)",
    accent: "#594E40",
    metrics: [
      { label: "Barrier repair", value: 96 },
      { label: "Moisture retention", value: 93 },
      { label: "Sensitive-skin comfort", value: 98 },
    ],
    specA: { value: "pH 5.3", label: "Barrier-matched acidity" },
    specB: { value: "0%", label: "Essential oils or perfume" },
  },
  {
    id: "zinc",
    label: "20% Zinc Oxide",
    headline: "Sheer mineral protection all day.",
    description:
      "Non-nano physical zinc blended with niacinamide and rice bran extract. Tested across deeper Indian skin tones for minimal cast in humid air.",
    slug: "mineral-shield-spf50",
    gradient:
      "radial-gradient(ellipse 100% 90% at 25% 40%, #F2F6F1 0%, #E0E8DE 60%, #CCD9CA 100%)",
    accent: "#364C3B",
    metrics: [
      { label: "UVA / UVB shield", value: 97 },
      { label: "Eye-area comfort", value: 94 },
      { label: "Humidity wear", value: 89 },
    ],
    specA: { value: "PA++++", label: "Broad-spectrum rating" },
    specB: { value: "15 sec", label: "Blend-in satin finish" },
  },
  {
    id: "kaolin",
    label: "3% PHA + Clay",
    headline: "Clears congestion, stays supple.",
    description:
      "Soft French pink kaolin whipped with gentle gluconolactone and squalane so it rinses clean with zero tight, cracked clay feeling.",
    slug: "pink-kaolin-reset-mask",
    gradient:
      "radial-gradient(ellipse 100% 90% at 25% 40%, #FAF1EC 0%, #EEDBD3 60%, #E0C5B9 100%)",
    accent: "#7A473B",
    metrics: [
      { label: "Pore clarity", value: 92 },
      { label: "Gentle exfoliation", value: 88 },
      { label: "Post-rinse softness", value: 95 },
    ],
    specA: { value: "8–10 min", label: "Recommended mask time" },
    specB: { value: "1–2× / wk", label: "Reset cadence" },
  },
];

export function FormulaInspector() {
  const [activeId, setActiveId] = useState(ACTIVES[0].id);
  const current = ACTIVES.find((a) => a.id === activeId) || ACTIVES[0];

  return (
    <section
      id="ingredients"
      className="scroll-mt-16 transition-[background] duration-700 ease-out"
      style={{ background: current.gradient }}
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-24 sm:px-8 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6">
          <ParallaxFrame
            src="/images/ritual-texture.jpg"
            alt="Ceramide cream swirl and botanical oil drop on natural travertine stone"
            className="shadow-[0_32px_70px_-28px_rgba(20,20,19,0.22)] ring-1 ring-white/70"
          />
        </div>

        <div className="lg:col-span-6">
          {/* Interactive active selector pills */}
          <div
            role="tablist"
            aria-label="Inspect key actives"
            className="flex flex-wrap gap-2"
          >
            {ACTIVES.map((item) => {
              const active = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveId(item.id)}
                  className={`btn-press rounded-full border px-4 py-1.5 text-xs font-medium transition-colors duration-200 ${
                    active
                      ? "border-ink bg-ink text-white"
                      : "border-ink/15 bg-white/65 text-ink backdrop-blur-sm hover:border-ink/40 hover:bg-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div key={current.id} className="animate-soft-rise mt-6">
            <h2 className="text-[clamp(1.8rem,3.1vw,2.55rem)] font-medium leading-[1.1] tracking-[-0.03em] text-ink">
              {current.headline}
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-ink-muted">
              {current.description}
            </p>

            {/* Animated clinical-style performance bars */}
            <div className="mt-7 space-y-3.5 rounded-3xl border border-white/75 bg-white/65 p-5 backdrop-blur-md">
              {current.metrics.map((m) => (
                <div key={m.label}>
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-ink">{m.label}</span>
                    <span className="tabular-nums text-ink-muted">{m.value}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.08]">
                    <div
                      className="h-full rounded-full transition-[width] duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]"
                      style={{
                        width: `${m.value}%`,
                        backgroundColor: current.accent,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-6 border-t border-black/10 pt-5">
              <div>
                <p
                  className="text-2xl font-medium tracking-[-0.02em] tabular-nums"
                  style={{ color: current.accent }}
                >
                  {current.specA.value}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">{current.specA.label}</p>
              </div>
              <div>
                <p
                  className="text-2xl font-medium tracking-[-0.02em] tabular-nums"
                  style={{ color: current.accent }}
                >
                  {current.specB.value}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">{current.specB.label}</p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Magnetic>
                <Link
                  href={`/products/${current.slug}`}
                  className="btn-press inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-white hover:bg-[#2a2a28]"
                >
                  Inspect formula
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              </Magnetic>
              <Link
                href="/shop"
                className="btn-press inline-flex h-11 items-center rounded-full border border-ink/20 bg-white/75 px-5 text-sm font-medium text-ink hover:border-ink/50 hover:bg-white"
              >
                All ingredients
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
