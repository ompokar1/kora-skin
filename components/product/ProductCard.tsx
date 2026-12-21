"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Plus, Star } from "lucide-react";
import { formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import type { Product } from "@/lib/types";

const SLUG_AURAS: Record<string, { bg: string; glow: string; darkBg: string }> = {
  "c15-brightening-serum": {
    bg: "radial-gradient(ellipse 90% 80% at 50% 45%, #F9EFE0 0%, #EFE0C6 100%)",
    glow: "rgba(198, 134, 48, 0.24)",
    darkBg: "radial-gradient(ellipse 90% 80% at 50% 45%, #3B2E1E 0%, #241D15 100%)",
  },
  "ceramide-barrier-cream": {
    bg: "radial-gradient(ellipse 90% 80% at 50% 45%, #F9F7F3 0%, #EAE4DA 100%)",
    glow: "rgba(170, 154, 132, 0.22)",
    darkBg: "radial-gradient(ellipse 90% 80% at 50% 45%, #302C26 0%, #1F1C18 100%)",
  },
  "mineral-shield-spf50": {
    bg: "radial-gradient(ellipse 90% 80% at 50% 45%, #F1F5F0 0%, #DAE4D9 100%)",
    glow: "rgba(94, 128, 102, 0.22)",
    darkBg: "radial-gradient(ellipse 90% 80% at 50% 45%, #232D25 0%, #171D18 100%)",
  },
  "pink-kaolin-reset-mask": {
    bg: "radial-gradient(ellipse 90% 80% at 50% 45%, #F8EEEA 0%, #E7D0C7 100%)",
    glow: "rgba(190, 128, 114, 0.22)",
    darkBg: "radial-gradient(ellipse 90% 80% at 50% 45%, #352521 0%, #211816 100%)",
  },
  "rosehip-recovery-oil": {
    bg: "radial-gradient(ellipse 90% 80% at 50% 45%, #F6F1E6 0%, #E2D9C2 100%)",
    glow: "rgba(154, 124, 62, 0.24)",
    darkBg: "radial-gradient(ellipse 90% 80% at 50% 45%, #2E2B20 0%, #1C1B15 100%)",
  },
  "chamomile-hydro-mist": {
    bg: "radial-gradient(ellipse 90% 80% at 50% 45%, #F3F5F2 0%, #E1E5DC 100%)",
    glow: "rgba(128, 146, 126, 0.20)",
    darkBg: "radial-gradient(ellipse 90% 80% at 50% 45%, #262A25 0%, #191B18 100%)",
  },
  "cloud-oat-gel-cleanser": {
    bg: "radial-gradient(ellipse 90% 80% at 50% 45%, #F7F5F0 0%, #E8E2D7 100%)",
    glow: "rgba(164, 148, 128, 0.20)",
    darkBg: "radial-gradient(ellipse 90% 80% at 50% 45%, #2C2924 0%, #1C1A17 100%)",
  },
  "peptide-lip-eye-balm": {
    bg: "radial-gradient(ellipse 90% 80% at 50% 45%, #F8F3EC 0%, #E8DCCB 100%)",
    glow: "rgba(176, 144, 108, 0.22)",
    darkBg: "radial-gradient(ellipse 90% 80% at 50% 45%, #302820 0%, #1E1915 100%)",
  },
};

const DEFAULT_AURA = {
  bg: "radial-gradient(ellipse 90% 80% at 50% 45%, #F7F5F0 0%, #E8E2D7 100%)",
  glow: "rgba(164, 148, 128, 0.20)",
  darkBg: "radial-gradient(ellipse 90% 80% at 50% 45%, #2C2924 0%, #1C1A17 100%)",
};

export function ProductCard({
  product,
  tone = "light",
}: {
  product: Product;
  tone?: "light" | "dark";
}) {
  const { addToCart, isWishlisted, toggleWishlist } = useStore();
  const saved = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;
  const isDark = tone === "dark";
  const aura = SLUG_AURAS[product.slug] || DEFAULT_AURA;

  const tiltRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const [popping, setPopping] = useState(false);

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = tiltRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 7.5;
    const ry = (px - 0.5) * 7.5;
    el.style.transition =
      "transform 150ms cubic-bezier(0.23, 1, 0.32, 1), box-shadow 260ms ease";
    el.style.transform = `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(0)`;
    el.style.boxShadow = isDark
      ? `0 22px 44px -16px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,250,240,0.12)`
      : `0 24px 48px -18px ${aura.glow}, 0 10px 24px -12px rgba(20,20,19,0.12)`;
    if (sheenRef.current) {
      sheenRef.current.style.opacity = "1";
      sheenRef.current.style.background = `radial-gradient(circle 240px at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,252,245,${isDark ? "0.18" : "0.42"}), rgba(255,252,245,0) 70%)`;
    }
  }

  function handleLeave() {
    const el = tiltRef.current;
    if (el) {
      el.style.transition =
        "transform 520ms cubic-bezier(0.23, 1, 0.32, 1), box-shadow 420ms ease";
      el.style.transform =
        "perspective(950px) rotateX(0deg) rotateY(0deg) translateZ(0)";
      el.style.boxShadow = isDark
        ? "0 0 0 1px rgba(255,250,240,0.06)"
        : "0 1px 0 0 rgba(255,255,255,0.6) inset";
    }
    if (sheenRef.current) sheenRef.current.style.opacity = "0";
  }

  function handleHeart() {
    setPopping(true);
    setTimeout(() => setPopping(false), 320);
    toggleWishlist(product.id, product.name);
  }

  return (
    <article className="group flex h-full flex-col">
      <div
        ref={tiltRef}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={{ background: isDark ? aura.darkBg : aura.bg }}
        className={`relative aspect-[4/4.4] overflow-hidden rounded-[26px] border will-change-transform ${
          isDark
            ? "border-white/10"
            : "border-black/[0.04]"
        }`}
      >
        {/* Inner glowing spotlight disc */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 rounded-full opacity-75 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: isDark ? "rgba(255,244,224,0.08)" : aura.glow }}
        />

        {/* Sculpted circular product presentation */}
        <Link
          href={`/products/${product.slug}`}
          className="absolute inset-0 flex items-center justify-center p-6 sm:p-7"
          aria-label={`View ${product.name}`}
        >
          <div
            className={`relative aspect-square w-full overflow-hidden rounded-full transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.06] group-hover:-translate-y-1 ${
              isDark
                ? "shadow-[0_24px_46px_-18px_rgba(0,0,0,0.7)] ring-1 ring-white/15"
                : "shadow-[0_22px_42px_-20px_rgba(20,20,19,0.28)] ring-1 ring-white/80"
            }`}
          >
            <Image
              src={product.images[0] || "/images/serum.jpg"}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover object-center"
            />
          </div>
        </Link>

        {/* Cursor-tracked sunlit sheen */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 ease-out"
        />

        {/* Top-left rating whisper pill */}
        {product.rating > 0 && (
          <div
            className={`pointer-events-none absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur-md tabular-nums ${
              isDark
                ? "border border-white/15 bg-black/35 text-white/90"
                : "border border-white/70 bg-white/75 text-ink"
            }`}
          >
            <Star
              className={`h-3 w-3 ${isDark ? "fill-white/90 text-white/90" : "fill-ink text-ink"}`}
              aria-hidden="true"
            />
            {product.rating.toFixed(1)}
          </div>
        )}

        {/* Wishlist button */}
        <button
          type="button"
          onClick={handleHeart}
          aria-label={
            saved
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          className={`btn-press absolute right-3.5 top-3.5 z-10 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
            isDark
              ? "border border-white/15 bg-black/35 text-white hover:bg-black/60"
              : "border border-white/70 bg-white/80 text-ink hover:bg-white"
          } ${popping ? "animate-heart-pop" : ""}`}
        >
          <Heart
            className={`h-4 w-4 ${
              saved
                ? isDark
                  ? "fill-white text-white"
                  : "fill-ink text-ink"
                : ""
            }`}
            strokeWidth={1.6}
          />
        </button>

        {/* Bottom quick-add frosted glass dock */}
        <button
          type="button"
          disabled={outOfStock}
          onClick={() =>
            addToCart({
              productId: product.id,
              slug: product.slug,
              name: product.name,
              size: product.size,
              price: product.price,
              image: product.images[0] || "/images/serum.jpg",
              maxStock: product.stock,
            })
          }
          className={`btn-press absolute bottom-3.5 left-3.5 right-3.5 z-10 flex h-10 translate-y-0 items-center justify-center gap-1.5 rounded-full text-sm font-medium backdrop-blur-xl transition-[opacity,transform,background-color] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:focus-visible:translate-y-0 sm:focus-visible:opacity-100 disabled:cursor-not-allowed disabled:opacity-60 ${
            isDark
              ? "border border-white/25 bg-white/95 text-ink shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:bg-white"
              : "border border-white/80 bg-white/90 text-ink shadow-[0_10px_28px_rgba(20,20,19,0.12)] hover:bg-white"
          }`}
        >
          {outOfStock ? (
            "Out of stock"
          ) : (
            <>
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              Add to bag · {formatINR(product.price)}
            </>
          )}
        </button>
      </div>

      {/* Crisp product metadata */}
      <div className="mt-4 flex flex-1 flex-col justify-between gap-2 px-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/products/${product.slug}`}
              className={`block truncate text-[15px] font-medium transition-colors ${
                isDark
                  ? "text-[#F7F4EE] hover:text-white/75"
                  : "text-ink hover:text-ink-muted"
              }`}
            >
              {product.name}
            </Link>
            <p
              className={`mt-0.5 line-clamp-1 text-[13px] ${
                isDark ? "text-[#B5AEA2]" : "text-ink-muted"
              }`}
            >
              {product.keyActives[0] || product.categoryLabel} · {product.size}
            </p>
          </div>
          <div className="shrink-0 text-right tabular-nums">
            <p
              className={`text-[15px] font-medium ${
                isDark ? "text-[#F7F4EE]" : "text-ink"
              }`}
            >
              {formatINR(product.price)}
            </p>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <p
                className={`text-xs line-through ${
                  isDark ? "text-[#8A8275]" : "text-ink-subtle"
                }`}
              >
                {formatINR(product.compareAtPrice)}
              </p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
