import Image from "next/image";
import Link from "next/link";
import { preload } from "react-dom";
import { ArrowRight, Check } from "lucide-react";
import { listProducts, listReviews } from "@/lib/db";
import { ProductCard } from "@/components/product/ProductCard";
import { StarRating } from "@/components/product/StarRating";
import { AppleScrollStage } from "@/components/motion/AppleScrollStage";
import { CollectionShowcase } from "@/components/motion/CollectionShowcase";
import { FormulaInspector } from "@/components/motion/FormulaInspector";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { ParallaxFrame } from "@/components/motion/ParallaxFrame";
import { Magnetic } from "@/components/motion/Magnetic";
import { RoutineShowcase } from "@/components/motion/RoutineShowcase";
import { GradientWaves } from "@/components/motion/GradientWaves";
import { EditorialMarquee } from "@/components/motion/EditorialMarquee";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import { CountUp } from "@/components/motion/CountUp";

export const revalidate = 60;

export default async function HomePage() {
  preload("/frames/c15-amber/frame-001.webp", {
    as: "image",
    type: "image/webp",
    fetchPriority: "high",
  });
  const [allProducts, allReviews] = await Promise.all([
    listProducts(),
    listReviews(),
  ]);
  const darkGallery = allProducts.filter((p) => !p.featured).slice(0, 4);
  const topReviews = allReviews.slice(0, 3);

  return (
    <div className="bg-bg">
      {/* 1. Apple-style scroll-pinned 3D product stage */}
      <AppleScrollStage products={allProducts} enableFrameSequence />

      {/* Whisper-quiet editorial marquee bridge */}
      <EditorialMarquee />

      {/* 2. Interactive filterable collection with tonal aura cards */}
      <CollectionShowcase products={allProducts} />

      {/* 3. Morphing active Formula Inspector */}
      <FormulaInspector />

      {/* 4. Asymmetric Magazine Bento — Shop by step */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-[length:var(--text-section)] font-medium leading-[1.08] tracking-[-0.03em] text-ink">
                Shop by step
              </h2>
              <p className="mt-2 text-base text-ink-muted">
                Four essentials that replace a crowded twelve-step shelf.
              </p>
            </div>
            <p className="text-sm text-ink-muted">
              Free standard shipping over ₹1,499
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-12 grid gap-5 md:grid-cols-12">
          {/* Large feature tile: Serums & oils (unified radial-gradient cutout style) */}
          <ScrollReveal className="md:col-span-6">
            <Link
              href="/shop?category=serums"
              style={{
                background:
                  "radial-gradient(ellipse 95% 90% at 65% 30%, #F4E6CE 0%, #EBD9BC 60%, #E3CCA6 100%)",
              }}
              className="group relative flex h-full min-h-[420px] flex-col justify-between overflow-hidden rounded-[28px] p-7 md:min-h-[480px]"
            >
              <div className="relative h-52 w-52 self-center overflow-hidden rounded-full shadow-[0_24px_48px_-18px_rgba(20,20,19,0.22)] ring-1 ring-white/80 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105 sm:h-64 sm:w-64">
                <Image
                  src="/images/hero-c15-3d.jpg"
                  alt="Serums and botanical facial oils"
                  fill
                  sizes="(max-width: 768px) 220px, 260px"
                  className="object-cover object-center"
                />
              </div>
              <div className="mt-6 flex items-end justify-between gap-4 text-ink">
                <div>
                  <p className="text-xs font-medium text-[#7D4E1D]">2 formulas</p>
                  <h3 className="mt-1 text-2xl font-medium tracking-[-0.025em] sm:text-3xl">
                    Serums &amp; oils
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    Stabilized Vitamin C &amp; cold-pressed rosehip
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-white/90 text-ink transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:scale-105"
                >
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </span>
              </div>
            </Link>
          </ScrollReveal>

          {/* Right stacked asymmetric grid */}
          <div className="grid gap-5 md:col-span-6 md:grid-rows-2">
            <ScrollReveal delay={70}>
              <Link
                href="/shop?category=sun-care"
                className="group relative flex h-full min-h-[230px] flex-col-reverse items-start justify-between gap-5 overflow-hidden rounded-[28px] p-6 sm:flex-row sm:items-end sm:p-7"
                style={{
                  background:
                    "radial-gradient(ellipse 90% 100% at 80% 50%, #D1DFD1 0%, #E7EEE6 65%, #F2F6F1 100%)",
                }}
              >
                <div className="relative z-10 flex w-full items-end justify-between gap-4 sm:w-auto sm:flex-1">
                  <div>
                    <p className="text-xs font-medium text-sage">PA++++ mineral</p>
                    <h3 className="mt-1 text-2xl font-medium tracking-[-0.025em] text-ink">
                      Sun care
                    </h3>
                    <p className="mt-1 text-sm text-ink-muted">
                      Sheer non-nano zinc for humid weather.
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-white/90 text-ink transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:scale-105"
                  >
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="relative h-28 w-28 shrink-0 self-center overflow-hidden rounded-full shadow-[0_20px_40px_-16px_rgba(20,20,19,0.22)] ring-1 ring-white/80 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105 sm:h-40 sm:w-40 sm:self-center">
                  <Image
                    src="/images/hero-mineral-3d.jpg"
                    alt="Mineral Shield SPF 50"
                    fill
                    sizes="180px"
                    className="object-cover"
                  />
                </div>
              </Link>
            </ScrollReveal>

            <div className="grid gap-5 sm:grid-cols-2">
              <ScrollReveal delay={120}>
                <Link
                  href="/shop?category=cleansers"
                  className="group relative flex h-full min-h-[225px] flex-col justify-between overflow-hidden rounded-[28px] p-6"
                  style={{
                    background:
                      "radial-gradient(ellipse 100% 90% at 85% 20%, #ECE6DB 0%, #F7F5F0 100%)",
                  }}
                >
                  <div className="relative h-24 w-24 overflow-hidden rounded-full shadow-[0_14px_30px_-14px_rgba(20,20,19,0.22)] ring-1 ring-white/80 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105">
                    <Image
                      src="/images/cleanser.jpg"
                      alt="Cloud Oat Gel Cleanser"
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-medium tracking-[-0.02em] text-ink">
                        Cleansers
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-muted">pH-balanced oat gel</p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-white/90 text-ink transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:scale-105"
                    >
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                  </div>
                </Link>
              </ScrollReveal>

              <ScrollReveal delay={160}>
                <Link
                  href="/shop?category=moisturizers"
                  className="group relative flex h-full min-h-[225px] flex-col justify-between overflow-hidden rounded-[28px] p-6"
                  style={{
                    background:
                      "radial-gradient(ellipse 100% 90% at 85% 20%, #E7D5CD 0%, #F7EFEA 100%)",
                  }}
                >
                  <div className="relative h-24 w-24 overflow-hidden rounded-full shadow-[0_14px_30px_-14px_rgba(20,20,19,0.22)] ring-1 ring-white/80 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105">
                    <Image
                      src="/images/hero-ceramide-3d.jpg"
                      alt="Ceramide Barrier Cream"
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-medium tracking-[-0.02em] text-ink">
                        Moisturizers
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-muted">5-ceramide barrier</p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-white/90 text-ink transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:scale-105"
                    >
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                  </div>
                </Link>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Interactive Morning / Evening Routine Switcher */}
      <RoutineShowcase products={allProducts} />

      {/* 6. Dramatic Dark Obsidian Gallery Band with live WebGL GradientWaves shader */}
      <section className="relative overflow-hidden bg-[#151311] py-24 text-[#F7F4EE]">
        <GradientWaves
          baseColor="#151311"
          waveColor="#A86D2E"
          accentColor="#3E5443"
          amplitude={1.5}
          speed={0.55}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#151311]/55 via-transparent to-[#151311]/65"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <ScrollReveal>
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium text-[#C8B9A6]">
                  After-hours collection
                </p>
                <h2 className="mt-2 text-[length:var(--text-section)] font-medium leading-[1.08] tracking-[-0.03em] text-[#F7F4EE]">
                  Weekly resets &amp; balms
                </h2>
                <p className="mt-2 max-w-md text-base text-[#B5AEA2]">
                  Cold-pressed rosehip oil, Roman chamomile mist, soft pink kaolin
                  clay, and unscented peptide repair for quiet evenings.
                </p>
              </div>
              <Magnetic>
                <Link
                  href="/shop"
                  className="btn-ghost-dark"
                >
                  Explore all
                  <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                </Link>
              </Magnetic>
            </div>
          </ScrollReveal>

          <div className="mt-12 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {darkGallery.map((product, i) => (
              <ScrollReveal key={product.id} delay={i * 75}>
                <ProductCard product={product} tone="dark" />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Editorial Customer Notes */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-[length:var(--text-section)] font-medium leading-[1.1] tracking-[-0.03em] text-ink">
                From people using it daily
              </h2>
              <p className="mt-2 text-base text-ink-muted">
                Honest feedback across sensitive, oily, and dry skin.
              </p>
            </div>
            <p className="text-sm font-medium text-ink tabular-nums">
              <CountUp to={4.8} decimals={1} /> / 5 average rating
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {topReviews.map((review, i) => {
            const product = allProducts.find((p) => p.id === review.productId);
            const shortLabel = product
              ? product.name
                  .replace("Reset Mask", "Mask")
                  .replace("Lip & Eye Balm", "Balm")
                  .replace("Barrier Cream", "Cream")
                  .replace("Brightening Serum", "Serum")
                  .replace("Gel Cleanser", "Cleanser")
                  .replace("Hydro Mist", "Mist")
                  .replace("Recovery Oil", "Oil")
              : "";
            return (
              <ScrollReveal key={review.id} delay={i * 75}>
                <SpotlightCard
                  spotlightColor="rgba(181, 120, 53, 0.13)"
                  className="h-full rounded-[26px] border border-border bg-white p-7 transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 hover:border-ink/20 hover:shadow-[0_22px_48px_-20px_rgba(20,20,19,0.12)]"
                >
                  <figure className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <StarRating rating={review.rating} size={13} />
                        {review.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] font-medium text-sage">
                            <Check className="h-3 w-3" />
                            Verified
                          </span>
                        )}
                      </div>
                      <h3 className="mt-5 text-[17px] font-medium tracking-[-0.015em] text-ink">
                        {review.title}
                      </h3>
                      <blockquote className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                        “{review.comment}”
                      </blockquote>
                    </div>
                    <figcaption className="mt-7 flex items-center justify-between gap-4 border-t border-border pt-4 text-xs text-ink-subtle">
                      <span className="min-w-0 truncate">
                        <strong className="font-medium text-ink">{review.authorName}</strong>{" "}
                        · {review.skinType} skin
                      </span>
                      {product && (
                        <Link
                          href={`/products/${product.slug}`}
                          className="shrink-0 font-medium text-ink underline-offset-4 hover:underline"
                        >
                          {shortLabel}
                        </Link>
                      )}
                    </figcaption>
                  </figure>
                </SpotlightCard>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* 8. Closing Campaign Band with Silk WebGL GradientWaves */}
      <section className="relative overflow-hidden border-t border-border bg-[#EFEAE1]">
        <GradientWaves
          baseColor="#F3EDE2"
          waveColor="#DEC8A4"
          accentColor="#D1DDD1"
          amplitude={1.25}
          speed={0.42}
        />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-5 py-24 sm:px-8 md:grid-cols-2 md:gap-16">
          <ScrollReveal className="max-w-lg">
            <h2 className="text-[length:var(--text-section)] font-medium leading-[1.06] tracking-[-0.03em] text-ink">
              Thirty days to calmer skin.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-muted">
              Try any formula at home with free shipping over ₹1,499 and a quiet
              30-day return window. Use code{" "}
              <strong className="font-medium text-ink">KORA10</strong> for 10% off
              your first order over ₹999.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Magnetic>
                <Link
                  href="/shop"
                  className="btn-primary h-12 px-7 shadow-[0_10px_28px_rgba(20,20,19,0.16)]"
                >
                  Shop essentials
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              </Magnetic>
              <Link
                href="/account"
                className="btn-secondary h-12 px-6"
              >
                Track an order
              </Link>
            </div>
          </ScrollReveal>
          <ParallaxFrame
            src="/images/editorial-shelf.jpg"
            alt="Cleanser, sunscreen tube, and amber serum bottle arranged on a sunlit stone counter"
            className="shadow-[0_30px_70px_-28px_rgba(20,20,19,0.22)] ring-1 ring-white/70"
          />
        </div>
      </section>
    </div>
  );
}
