"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Magnetic } from "./Magnetic";

/**
 * Mouse-reactive luxury hero stage:
 * - Spring-damped opposite-depth parallax on the travertine campaign photo
 * - Warm sunlit radial specular sheen gliding smoothly with the cursor
 * - Subtle staggered entrance on mount
 */
export function HeroStage() {
  const sectionRef = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const photo = photoRef.current;
    const light = lightRef.current;
    const copy = copyRef.current;
    if (!section || !photo || !light || !copy) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduceMotion.matches) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let lx = 68;
    let ly = 42;
    let targetLx = 68;
    let targetLy = 42;
    let rafId = 0;
    let running = false;

    const step = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      lx += (targetLx - lx) * 0.09;
      ly += (targetLy - ly) * 0.09;

      photo.style.transform = `translate3d(${(cx * -18).toFixed(2)}px, ${(cy * -12).toFixed(2)}px, 0) scale(1.06)`;
      copy.style.transform = `translate3d(${(cx * 6).toFixed(2)}px, ${(cy * 4).toFixed(2)}px, 0)`;
      light.style.background = `radial-gradient(circle 420px at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(255,250,238,0.28), rgba(255,250,238,0) 68%)`;

      if (
        Math.abs(tx - cx) > 0.002 ||
        Math.abs(ty - cy) > 0.002 ||
        Math.abs(targetLx - lx) > 0.08 ||
        Math.abs(targetLy - ly) > 0.08
      ) {
        rafId = requestAnimationFrame(step);
      } else {
        running = false;
      }
    };

    const kick = () => {
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(step);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = section.getBoundingClientRect();
      tx = (e.clientX - rect.left) / rect.width - 0.5;
      ty = (e.clientY - rect.top) / rect.height - 0.5;
      targetLx = ((e.clientX - rect.left) / rect.width) * 100;
      targetLy = ((e.clientY - rect.top) / rect.height) * 100;
      light.style.opacity = "1";
      kick();
    };

    const onLeave = () => {
      tx = 0;
      ty = 0;
      targetLx = 68;
      targetLy = 42;
      light.style.opacity = "0.55";
      kick();
    };

    section.addEventListener("pointermove", onMove, { passive: true });
    section.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(rafId);
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-surface"
    >
      <div className="mx-auto grid max-w-7xl items-center md:min-h-[600px] lg:min-h-[660px]">
        <div className="relative aspect-[4/3] w-full overflow-hidden md:absolute md:inset-0 md:aspect-auto">
          <div
            ref={photoRef}
            className="hero-photo-enter absolute inset-0 will-change-transform"
          >
            <Image
              src="/images/hero.jpg"
              alt="Amber dropper bottle and matte ceramic moisturizer jar on warm travertine stone"
              fill
              priority
              sizes="100vw"
              className="object-cover object-right"
            />
          </div>
          <div
            ref={lightRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-55 transition-opacity duration-500 ease-out"
            style={{
              background:
                "radial-gradient(circle 420px at 68% 42%, rgba(255,250,238,0.28), rgba(255,250,238,0) 68%)",
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-bg/85 via-bg/35 to-transparent md:bg-gradient-to-r md:from-[#f3efe8]/92 md:via-[#f3efe8]/58 md:to-transparent" />
        </div>

        <div
          ref={copyRef}
          className="relative z-10 px-5 pb-12 pt-8 will-change-transform sm:px-8 md:max-w-xl md:py-20 lg:max-w-2xl"
        >
          <h1 className="hero-line-1 text-[clamp(2.3rem,4.7vw,3.9rem)] font-medium leading-[1.05] tracking-[-0.036em] text-ink">
            Daily skincare, stripped back to what works.
          </h1>
          <p className="hero-line-2 mt-5 max-w-md text-[16px] leading-relaxed text-ink-muted">
            Fragrance-free cleansers, stabilized Vitamin C, and ceramide barrier
            care—made in small batches in Bengaluru for humid weather and calm skin.
          </p>
          <div className="hero-line-3 mt-8 flex flex-wrap items-center gap-3">
            <Magnetic>
              <Link
                href="/shop"
                className="btn-press group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-7 text-[15px] font-medium text-white shadow-[0_6px_22px_rgba(20,20,19,0.14)] hover:bg-[#2a2a28]"
              >
                Shop essentials
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.75} />
              </Link>
            </Magnetic>
            <Magnetic strength={0.16}>
              <Link
                href="/products/ceramide-barrier-cream"
                className="btn-press inline-flex h-12 items-center rounded-full border border-ink/20 bg-white/75 px-6 text-[15px] font-medium text-ink backdrop-blur-sm hover:border-ink/45 hover:bg-white"
              >
                View bestseller
              </Link>
            </Magnetic>
          </div>
        </div>
      </div>
    </section>
  );
}
