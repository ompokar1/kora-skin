"use client";

import { useEffect, useRef, useState } from "react";

export function CountUp({
  to,
  decimals = 0,
  suffix = "",
  className = "",
}: {
  to: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [val, setVal] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVal(to);
      return;
    }

    let started = false;
    let rafId = 0;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started) return;
        started = true;
        observer.disconnect();
        const start = performance.now();
        const dur = 850;
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / dur);
          // cubic ease-out
          const eased = 1 - Math.pow(1 - t, 3);
          setVal(to * eased);
          if (t < 1) rafId = requestAnimationFrame(step);
          else setVal(to);
        };
        rafId = requestAnimationFrame(step);
      },
      { threshold: 0.4 }
    );
    observer.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [to]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {val.toFixed(decimals)}
      {suffix}
    </span>
  );
}
