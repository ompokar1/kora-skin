"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

/**
 * Editorial frame with gentle scroll-linked vertical parallax and subtle
 * spring-damped mouse tilt on desktop. Zero React state updates per frame.
 */
export function ParallaxFrame({
  src,
  alt,
  aspect = "aspect-[4/3]",
  sizes = "(max-width: 768px) 100vw, 50vw",
  className = "",
}: {
  src: string;
  alt: string;
  aspect?: string;
  sizes?: string;
  className?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const img = imgRef.current;
    if (!frame || !img) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduceMotion.matches) return;

    let scrollOffset = 0;
    let mx = 0;
    let my = 0;
    let targetMx = 0;
    let targetMy = 0;
    let rafId = 0;
    let active = false;

    const update = () => {
      mx += (targetMx - mx) * 0.08;
      my += (targetMy - my) * 0.08;
      img.style.transform = `translate3d(${mx.toFixed(2)}px, ${(scrollOffset + my).toFixed(2)}px, 0) scale(1.08)`;
      if (Math.abs(targetMx - mx) > 0.05 || Math.abs(targetMy - my) > 0.05) {
        rafId = requestAnimationFrame(update);
      } else {
        active = false;
      }
    };

    const schedule = () => {
      if (!active) {
        active = true;
        rafId = requestAnimationFrame(update);
      }
    };

    const onScroll = () => {
      const rect = frame.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
      scrollOffset = Math.max(-28, Math.min(28, progress * -26));
      schedule();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = frame.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetMx = nx * -14;
      targetMy = ny * -12;
      if (sheenRef.current) {
        const px = ((e.clientX - rect.left) / rect.width) * 100;
        const py = ((e.clientY - rect.top) / rect.height) * 100;
        sheenRef.current.style.opacity = "1";
        sheenRef.current.style.background = `radial-gradient(circle 280px at ${px}% ${py}%, rgba(255,252,245,0.22), transparent 72%)`;
      }
      schedule();
    };

    const onLeave = () => {
      targetMx = 0;
      targetMy = 0;
      if (sheenRef.current) sheenRef.current.style.opacity = "0";
      schedule();
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    frame.addEventListener("pointermove", onMove, { passive: true });
    frame.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      frame.removeEventListener("pointermove", onMove);
      frame.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={frameRef}
      className={`relative overflow-hidden rounded-3xl bg-surface ${aspect} ${className}`}
    >
      <div ref={imgRef} className="absolute inset-0 will-change-transform">
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
      </div>
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 ease-out"
      />
    </div>
  );
}
