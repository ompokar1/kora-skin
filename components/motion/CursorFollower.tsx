"use client";

import { useEffect, useRef } from "react";

/**
 * Quiet translucent cursor halo for desktop fine-pointer devices only.
 * Native cursor stays sharp and unobstructed; no floating text labels ever
 * cover product photography or buttons.
 */
export function CursorFollower() {
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reduceMotion.matches) return;

    const ring = ringRef.current;
    if (!ring) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let curX = targetX;
    let curY = targetY;
    let visible = false;
    let pressed = false;
    let mode: "idle" | "link" = "idle";
    let rafId = 0;

    const setMode = (next: "idle" | "link") => {
      if (mode === next) return;
      mode = next;
      ring.dataset.mode = next;
    };

    const tick = () => {
      curX += (targetX - curX) * 0.16;
      curY += (targetY - curY) * 0.16;
      const scale = pressed ? 0.88 : 1;
      ring.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -50%) scale(${scale})`;
      rafId = requestAnimationFrame(tick);
    };

    const updateModeForElement = (target: HTMLElement | null) => {
      const interactiveEl = target?.closest("a, button, select, input, textarea, [role='button']");
      setMode(interactiveEl ? "link" : "idle");
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        visible = true;
        curX = targetX;
        curY = targetY;
        ring.style.opacity = "1";
      }
      updateModeForElement(e.target as HTMLElement | null);
    };

    const onScroll = () => {
      if (!visible) return;
      const el = document.elementFromPoint(targetX, targetY) as HTMLElement | null;
      updateModeForElement(el);
    };

    const onLeave = () => {
      visible = false;
      ring.style.opacity = "0";
    };

    const onDown = () => {
      pressed = true;
      ring.dataset.pressed = "true";
    };

    const onUp = () => {
      pressed = false;
      ring.dataset.pressed = "false";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      data-mode="idle"
      data-pressed="false"
      className="cursor-halo pointer-events-none fixed left-0 top-0 z-[60] hidden rounded-full opacity-0 md:block"
    />
  );
}
