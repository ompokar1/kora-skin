"use client";

import { useEffect } from "react";
import Lenis from "lenis";

declare global {
  interface Window {
    __koraLenis?: Lenis | null;
  }
}

/**
 * Inertial smooth scrolling via darkroomengineering/lenis.
 * Exposed via window.__koraLenis so hash links and variant resets stay in sync
 * with Lenis instead of fighting its internal scroll target.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      duration: 0.85,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1.0,
      anchors: { offset: -64 },
    });
    window.__koraLenis = lenis;

    // If arriving on a URL with a #hash (e.g. /shop -> /#ingredients), sync Lenis right away
    if (window.location.hash) {
      const target = document.querySelector(window.location.hash);
      if (target instanceof HTMLElement) {
        requestAnimationFrame(() => {
          lenis.scrollTo(target, { offset: -64, immediate: true });
        });
      }
    }

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      if (window.__koraLenis === lenis) window.__koraLenis = null;
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
