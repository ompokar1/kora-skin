"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, Check, Plus } from "lucide-react";
import { formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import { Magnetic } from "./Magnetic";
import type { Product } from "@/lib/types";

interface VariantTheme {
  id: string;
  label: string;
  slug: string; // matches Product.slug
  frameDir: string; // optional public/frames/<frameDir>/manifest.json
  hasFrames?: boolean; // true only when frames exist in public/frames/<frameDir>/
  frameCount?: number; // skip manifest.json fetch when known at build time
  fullBleedImage?: string; // optional 16:9 3D campaign render
  cutoutMask?: string; // alpha mask so watermark sits physically BEHIND the 3D object
  wordmark: string;
  swatch: string;
  gradient: string;
  glowA: string;
  glowB: string;
  accent: string;
  scrimRGB?: string; // matches video backdrop edge for seamless left headline readability
  particleRGB: [string, string, string];
  heroLine: string;
  heroSub: string;
  chapter1Title: string;
  chapter1Stat: string;
  chapter1Body: string;
  chapter2Title: string;
  chapter2Stat: string;
  chapter2Body: string;
}

const VARIANTS: VariantTheme[] = [
  {
    id: "c15-amber",
    label: "C15 Amber",
    slug: "c15-brightening-serum",
    frameDir: "c15-amber",
    hasFrames: true,
    frameCount: 72,
    fullBleedImage: "/images/hero-c15-3d.jpg",
    cutoutMask: "/images/hero-c15-mask.png?v=2",
    wordmark: "Vitamin C",
    swatch: "#B57835",
    gradient:
      "radial-gradient(ellipse 110% 95% at 50% 42%, #FAF1E2 0%, #EFE0C6 52%, #DFC398 100%)",
    glowA: "rgba(218, 160, 78, 0.36)",
    glowB: "rgba(255, 244, 218, 0.65)",
    accent: "#7D4E1D",
    scrimRGB: "242,228,203",
    particleRGB: ["204, 134, 42", "235, 186, 102", "255, 232, 184"],
    heroLine: "Light, bottled fresh.",
    heroSub: "Scroll to explore our four signature formulas—built for humid weather and calm skin.",
    chapter1Title: "Stabilized daily brightness",
    chapter1Stat: "15% L-ascorbic",
    chapter1Body:
      "Paired with 1% Vitamin E and 0.5% ferulic acid in UV-filtering amber glass, poured in small monthly batches so every drop stays clear and potent.",
    chapter2Title: "Weightless on skin",
    chapter2Stat: "pH 3.5 · 0% oil",
    chapter2Body:
      "Sinks in completely within ten seconds—no sticky residue, no fragrance, layers cleanly under mineral sunscreen even in coastal humidity.",
  },
  {
    id: "ceramide-ivory",
    label: "Ceramide Ivory",
    slug: "ceramide-barrier-cream",
    frameDir: "ceramide-ivory",
    hasFrames: true,
    frameCount: 72,
    fullBleedImage: "/images/hero-ceramide-3d.jpg",
    cutoutMask: "/images/hero-ceramide-mask.png?v=2",
    wordmark: "Ceramides",
    swatch: "#C6B9A6",
    gradient:
      "radial-gradient(ellipse 110% 95% at 50% 42%, #FAF8F4 0%, #EFEAE1 54%, #DDD4C6 100%)",
    glowA: "rgba(182, 166, 142, 0.32)",
    glowB: "rgba(255, 255, 255, 0.72)",
    accent: "#5A4F40",
    scrimRGB: "238,233,221",
    particleRGB: ["176, 162, 142", "218, 208, 194", "255, 252, 246"],
    heroLine: "Calm for your barrier.",
    heroSub: "Five skin-identical ceramides whipped with plant squalane for steady, breathable moisture.",
    chapter1Title: "Mirrors your lipid layer",
    chapter1Stat: "5 ceramides",
    chapter1Body:
      "Formulated with ceramides NP, AP, EOP, NS, and AS plus cholesterol to comfort flaking, windburn, and active-sensitized skin overnight.",
    chapter2Title: "Rich yet never heavy",
    chapter2Stat: "6% squalane",
    chapter2Body:
      "A satin-soft matte finish that cushions dry cheeks without pilling under daily SPF or clogging pores in warm weather.",
  },
  {
    id: "mineral-sage",
    label: "Mineral Sage",
    slug: "mineral-shield-spf50",
    frameDir: "mineral-sage",
    hasFrames: true,
    frameCount: 72,
    fullBleedImage: "/images/hero-mineral-3d.jpg",
    cutoutMask: "/images/hero-mineral-mask.png?v=2",
    wordmark: "Mineral Spf",
    swatch: "#7C9381",
    gradient:
      "radial-gradient(ellipse 110% 95% at 50% 42%, #F3F6F2 0%, #E0E8DF 54%, #C7D5C7 100%)",
    glowA: "rgba(104, 138, 112, 0.28)",
    glowB: "rgba(245, 251, 244, 0.75)",
    accent: "#364C3B",
    scrimRGB: "221,231,220",
    particleRGB: ["92, 128, 100", "158, 186, 164", "232, 244, 234"],
    heroLine: "Invisible zinc defense.",
    heroSub: "Broad-spectrum PA++++ sun care tuned across Indian skin tones for a calm, zero-sting finish.",
    chapter1Title: "Gentle physical filter",
    chapter1Stat: "20% zinc oxide",
    chapter1Body:
      "Non-nano mineral zinc paired with soothing bisabolol and rice bran extract shields UVA and UVB rays without burning sensitive eyes.",
    chapter2Title: "Made for humid afternoons",
    chapter2Stat: "PA++++ · 2% B3",
    chapter2Body:
      "Niacinamide keeps midday shine balanced while blending sheer in fifteen seconds for a natural skin-like satin finish.",
  },
  {
    id: "kaolin-blush",
    label: "Kaolin Blush",
    slug: "pink-kaolin-reset-mask",
    frameDir: "kaolin-blush",
    hasFrames: true,
    frameCount: 72,
    fullBleedImage: "/images/hero-kaolin-3d.jpg",
    cutoutMask: "/images/hero-kaolin-mask.png?v=2",
    wordmark: "Pink Kaolin",
    swatch: "#C79689",
    gradient:
      "radial-gradient(ellipse 110% 95% at 50% 42%, #FAF2EE 0%, #EEDBD3 54%, #DCBFB4 100%)",
    glowA: "rgba(196, 136, 120, 0.30)",
    glowB: "rgba(255, 246, 242, 0.72)",
    accent: "#7A473B",
    scrimRGB: "235,214,205",
    particleRGB: ["188, 126, 112", "224, 178, 168", "252, 235, 228"],
    heroLine: "Soft reset for pores.",
    heroSub: "Whipped mineral pink clay and gentle PHA that clears congestion without cracking tight.",
    chapter1Title: "Clears without stripping",
    chapter1Stat: "3% PHA + clay",
    chapter1Body:
      "Fine French pink kaolin draws out excess oil and city dust while gluconolactone gently smooths uneven texture around the nose and chin.",
    chapter2Title: "Ten quiet minutes",
    chapter2Stat: "8–10 min rinse",
    chapter2Body:
      "Squalane and calendula keep the cream clay supple until you rinse—leaving skin calm, soft, and balanced right after.",
  },
];

interface Particle {
  angle: number;
  baseRadius: number;
  yOffset: number;
  z: number;
  size: number;
  speed: number;
  wobble: number;
  colorIdx: number;
  alpha: number;
}

function createParticles(count: number): Particle[] {
  const list: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const seed = (i * 9301 + 49297) % 233280;
    const r1 = seed / 233280;
    const r2 = ((i * 7919 + 12347) % 233280) / 233280;
    const r3 = ((i * 3571 + 29173) % 233280) / 233280;
    list.push({
      angle: (i / count) * Math.PI * 2 + r1 * 0.6,
      baseRadius: 0.16 + r2 * 0.28,
      yOffset: (r3 - 0.5) * 0.62,
      z: 0.3 + r1 * 0.9,
      size: 2.5 + r2 * 9.5,
      speed: 0.16 + r3 * 0.34,
      wobble: r1 * Math.PI * 2,
      colorIdx: i % 3,
      alpha: 0.22 + r2 * 0.55,
    });
  }
  return list;
}

function clamp(n: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, n));
}

function easeSmooth(t: number) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function smoothWindow(p: number, start: number, fadeIn: number, end: number, fadeOut: number) {
  if (p <= start || p >= end) return 0;
  if (p < start + fadeIn) return easeSmooth((p - start) / fadeIn);
  if (p > end - fadeOut) return easeSmooth((end - p) / fadeOut);
  return 1;
}

type FrameEntry = {
  el: HTMLImageElement;
  bitmap: ImageBitmap | null;
  ready: boolean;
};

export function AppleScrollStage({
  products,
  enableFrameSequence = false,
}: {
  products: Product[];
  enableFrameSequence?: boolean;
}) {
  const { addToCart } = useStore();
  const [variantId, setVariantId] = useState(VARIANTS[0].id);
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [frameSequenceActive, setFrameSequenceActive] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const productLayerRef = useRef<HTMLDivElement>(null);
  const productFgRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const ch0Ref = useRef<HTMLDivElement>(null);
  const ch1Ref = useRef<HTMLDivElement>(null);
  const ch2Ref = useRef<HTMLDivElement>(null);
  const ch3Ref = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const loadedFramesRef = useRef<FrameEntry[]>([]);
  const framesCacheRef = useRef<Record<string, FrameEntry[]>>({});
  const lastDrawnFrameRef = useRef<FrameEntry | null>(null);
  const particlesRef = useRef<Particle[]>(createParticles(64));

  const variant = useMemo(
    () => VARIANTS.find((v) => v.id === variantId) || VARIANTS[0],
    [variantId]
  );

  const product = useMemo(
    () => products.find((p) => p.slug === variant.slug) || products[0],
    [products, variant.slug]
  );

  const variantRef = useRef(variant);
  variantRef.current = variant;

  const activeSize =
    product?.sizes[selectedSizeIdx] ||
    (product ? { label: product.size, price: product.price } : null);

  function selectVariant(id: string) {
    if (id === variantId) return;
    setVariantId(id);
    setSelectedSizeIdx(0);
    lastDrawnFrameRef.current = null;
    const sectionTop = sectionRef.current
      ? Math.max(0, sectionRef.current.getBoundingClientRect().top + window.scrollY)
      : 0;
    if (Math.abs(window.scrollY - sectionTop) > 24) {
      if (window.__koraLenis) {
        window.__koraLenis.scrollTo(sectionTop);
      } else {
        window.scrollTo({ top: sectionTop, behavior: "smooth" });
      }
    }
  }

  // Progressive loader for WebP/JPG frame sequences — cached per variant for zero-flash switching
  useEffect(() => {
    let cancelled = false;
    lastDrawnFrameRef.current = null;

    if (!enableFrameSequence || !variant.hasFrames) {
      loadedFramesRef.current = [];
      setFrameSequenceActive(false);
      return;
    }

    // Instant zero-flash restore if this variant's frames were already loaded
    const cached = framesCacheRef.current[variant.frameDir];
    if (cached && cached.length > 1) {
      loadedFramesRef.current = cached;
      setFrameSequenceActive(true);
      return;
    }

    loadedFramesRef.current = [];
    setFrameSequenceActive(false);

    let bgTimer: number | undefined;

    const startLoading = (manifest: {
      count: number;
      prefix?: string;
      pad?: number;
      ext?: string;
    }) => {
      if (cancelled || manifest.count < 2) return;
      const count = Math.min(300, manifest.count);
      const prefix = manifest.prefix ?? "frame-";
      const pad = manifest.pad ?? 3;
      const ext = manifest.ext ?? "webp";
      const entries: FrameEntry[] = new Array(count);
      framesCacheRef.current[variant.frameDir] = entries;
      let activated = false;

      const loadFrame = (idx: number, highPriority = false) => {
        if (cancelled || entries[idx]) return;
        const img = new window.Image();
        img.decoding = "async";
        if (highPriority) {
          img.fetchPriority = "high";
        }
        const entry: FrameEntry = { el: img, bitmap: null, ready: false };
        entries[idx] = entry;
        const num = String(idx + 1).padStart(pad, "0");
        img.src = `/frames/${variant.frameDir}/${prefix}${num}.${ext}`;
        img.onload = () => {
          if (cancelled) return;
          if (typeof createImageBitmap === "function") {
            createImageBitmap(img)
              .then((bm) => {
                if (cancelled) {
                  bm.close();
                  return;
                }
                entry.bitmap = bm;
                entry.ready = true;
                if (!activated) {
                  activated = true;
                  loadedFramesRef.current = entries;
                  setFrameSequenceActive(true);
                }
              })
              .catch(() => {
                entry.ready = true;
                if (!activated) {
                  activated = true;
                  loadedFramesRef.current = entries;
                  setFrameSequenceActive(true);
                }
              });
          } else {
            entry.ready = true;
            if (!activated) {
              activated = true;
              loadedFramesRef.current = entries;
              setFrameSequenceActive(true);
            }
          }
        };
      };

      // Pass 1: load first frame at high priority + coarse keyframes immediately
      loadFrame(0, true);
      for (let i = 6; i < count; i += 6) {
        loadFrame(i);
      }
      loadFrame(count - 1);

      // Pass 2: pre-decode remaining frames smoothly in the background
      bgTimer = window.setTimeout(() => {
        if (cancelled) return;
        for (let i = 0; i < count; i++) {
          loadFrame(i);
        }
      }, 80);
    };

    if (variant.frameCount && variant.frameCount > 1) {
      // Zero extra round-trip: skip manifest.json fetch completely
      startLoading({ count: variant.frameCount, prefix: "frame-", pad: 3, ext: "webp" });
    } else {
      fetch(`/frames/${variant.frameDir}/manifest.json`)
        .then((res) => (res.ok ? res.json() : null))
        .then((manifest: { count?: number; prefix?: string; pad?: number; ext?: string } | null) => {
          if (manifest?.count) {
            startLoading({
              count: manifest.count,
              prefix: manifest.prefix,
              pad: manifest.pad,
              ext: manifest.ext,
            });
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      if (bgTimer !== undefined) window.clearTimeout(bgTimer);
    };
  }, [variant.frameDir, variant.hasFrames, variant.frameCount, enableFrameSequence]);

  // Unified 60fps scroll + spring mouse animation loop (zero React re-renders per frame)
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let dpr = 1;
    let vw = 0;
    let vh = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      vw = rect.width || window.innerWidth;
      vh = rect.height || window.innerHeight;
      // Full crisp HiDPI rendering (pre-decoded ImageBitmaps keep drawImage fast!)
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      lastDrawnFrameRef.current = null;
    };
    resize();

    let targetScroll = 0;
    let curScroll = 0;
    let targetMx = 0;
    let targetMy = 0;
    let curMx = 0;
    let curMy = 0;
    let lastTransform = "";
    let time = 0;
    let rafId = 0;

    const readScroll = () => {
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      targetScroll = clamp(-rect.top / scrollable, 0, 1);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduceMotion) return;
      targetMx = e.clientX / window.innerWidth - 0.5;
      targetMy = e.clientY / window.innerHeight - 0.5;
    };

    const onLeave = () => {
      targetMx = 0;
      targetMy = 0;
    };

    const renderFrameSequence = (p: number) => {
      const frames = loadedFramesRef.current;
      if (frames.length === 0) return false;
      const target = Math.min(
        frames.length - 1,
        Math.max(0, Math.round(p * (frames.length - 1)))
      );
      // Nearest-loaded-frame fallback so rapid scrolling never flashes blank
      let entry: FrameEntry | undefined = frames[target];
      if (!entry || !entry.ready) {
        entry = undefined;
        for (let delta = 1; delta < frames.length; delta++) {
          const left = frames[target - delta];
          if (left && left.ready) {
            entry = left;
            break;
          }
          const right = frames[target + delta];
          if (right && right.ready) {
            entry = right;
            break;
          }
        }
      }
      if (!entry) return false;

      // Skip redundant canvas redraws when frame hasn't changed (keeps scroll locked at 60fps)
      if (lastDrawnFrameRef.current === entry) return true;
      lastDrawnFrameRef.current = entry;

      const src = entry.bitmap || entry.el;
      const sw = entry.bitmap ? entry.bitmap.width : entry.el.naturalWidth;
      const sh = entry.bitmap ? entry.bitmap.height : entry.el.naturalHeight;
      if (!sw || !sh) return false;

      const scale = Math.max(vw / sw, vh / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      ctx.drawImage(src, (vw - dw) / 2, (vh - dh) / 2, dw, dh);
      return true;
    };

    const renderParticles = (p: number) => {
      ctx.clearRect(0, 0, vw, vh);
      const colors = variantRef.current.particleRGB;
      const cx = vw * (0.5 + (p > 0.22 && p < 0.56 ? 0.14 : p >= 0.56 && p < 0.8 ? -0.14 : 0) * 0.55) + curMx * 28;
      const cy = vh * 0.5 + curMy * 18;
      const minDim = Math.min(vw, vh);

      // Assembly swirl: wide orbit at 0 -> tight spiral around bottle -> calm halo at 1
      const swirlTightness = 1 - Math.sin(p * Math.PI) * 0.38;
      const spin = p * Math.PI * 2.2 + time * 0.16;

      for (const pt of particlesRef.current) {
        const ang = pt.angle + spin * pt.speed;
        const rx = minDim * pt.baseRadius * swirlTightness * (1.28 + Math.sin(time * 0.7 + pt.wobble) * 0.08);
        const ry = minDim * (pt.baseRadius * 0.42) * swirlTightness;

        const px = cx + Math.cos(ang) * rx;
        const py = cy + pt.yOffset * minDim * 0.82 + Math.sin(ang) * ry;
        const depth = (Math.sin(ang) + 1) * 0.5; // 0 = back, 1 = front
        const r = pt.size * (0.62 + depth * 0.72) * (1 + p * 0.12);
        const alpha = pt.alpha * (0.35 + depth * 0.65);

        const grad = ctx.createRadialGradient(px - r * 0.3, py - r * 0.3, r * 0.05, px, py, r);
        const rgb = colors[pt.colorIdx];
        grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.92, alpha * 1.15).toFixed(3)})`);
        grad.addColorStop(0.42, `rgba(${rgb}, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);

        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }
    };

    const tick = () => {
      time += reduceMotion ? 0 : 0.016;
      // Snappy lerp (Lenis already provides wheel inertia — avoids sluggish double-smoothing)
      const ds = targetScroll - curScroll;
      curScroll = reduceMotion || Math.abs(ds) < 0.0005 ? targetScroll : curScroll + ds * 0.34;
      curMx += (targetMx - curMx) * 0.1;
      curMy += (targetMy - curMy) * 0.1;

      const p = curScroll;

      // Scroll-scrubbed progress hairline inside the stage
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      const drewFrames = renderFrameSequence(p);

      // Fade soft left editorial legibility scrim smoothly with Chapter 0
      if (scrimRef.current) {
        const scrimOp = drewFrames ? easeSmooth(1 - (p - 0.08) / 0.18) : 0;
        scrimRef.current.style.opacity = scrimOp.toFixed(3);
      }

      // Draw video frames if present, otherwise draw 3D vortex droplet canvas
      if (!drewFrames) {
        renderParticles(p);
      }
      // Pure GPU-composited 3D mouse tilt + parallax on the oversized (scale 1.05) canvas
      // Tighter overscan keeps native 1080p sharpness with zero edge seams
      if (drewFrames && canvas) {
        const nextT = reduceMotion
          ? "scale(1.01)"
          : `perspective(1200px) translate3d(${(curMx * -1.4).toFixed(2)}%, ${(curMy * -1.0 + Math.sin(time * 1.1) * 0.25).toFixed(2)}%, 0) rotateX(${(-curMy * 2.5).toFixed(2)}deg) rotateY(${(curMx * 3.6).toFixed(2)}deg) scale(1.05)`;
        if (nextT !== lastTransform) {
          lastTransform = nextT;
          canvas.style.transform = nextT;
        }
      } else if (canvas && lastTransform !== "none") {
        lastTransform = "none";
        canvas.style.transform = "none";
      }

        {/* Smoothly move the floating 3D vessel across chapters */}
      if (productLayerRef.current) {
        const isFullBleed = Boolean(variantRef.current.fullBleedImage);
        const isWide = vw >= 768;
        let xShift = 0;
        if (isWide) {
          if (p < 0.22) {
            // Chapter 0: float cleanly on the right so left-aligned hero text stays 100% clear
            xShift = isFullBleed ? 18 : 18;
          } else if (p < 0.54) {
            // Chapter 1: copy is left, bottle stays right
            xShift = isFullBleed ? 16 : 20;
          } else if (p < 0.80) {
            // Chapter 2: copy is right, bottle glides smoothly left
            const t = clamp((p - 0.54) / 0.14);
            xShift = (isFullBleed ? 16 : 20) + (isFullBleed ? -32 : -40) * t;
          } else {
            // Chapter 3: purchase card is right, bottle settles left
            xShift = isFullBleed ? -15 : -19;
          }
        }
        const scale = isFullBleed
          ? 1.12 + Math.sin(p * Math.PI) * 0.08
          : p < 0.3
          ? 0.94 + p * 0.36
          : p < 0.72
          ? 1.05 - (p - 0.3) * 0.12
          : 1.0 - (p - 0.72) * 0.12;
        const rotZ = isFullBleed
          ? Math.sin(p * Math.PI * 1.4) * 1.6 + curMx * 1.2
          : Math.sin(p * Math.PI * 1.5) * 2.5 + curMx * 2.0;
        const rotY = curMx * (isFullBleed ? 5 : 10);
        const rotX = -curMy * (isFullBleed ? 4 : 8);
        const bobY = reduceMotion ? 0 : Math.sin(time * 1.25) * (isFullBleed ? 4 : 6);

        const nextTransform = `translate3d(${(xShift + curMx * (isFullBleed ? -1.4 : -2.0)).toFixed(2)}vw, ${(bobY + curMy * -10).toFixed(1)}px, 0) perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        const nextOpacity = drewFrames || (enableFrameSequence && variantRef.current.hasFrames) ? "0" : "1";
        productLayerRef.current.style.opacity = nextOpacity;
        productLayerRef.current.style.transform = nextTransform;
        if (productFgRef.current) {
          productFgRef.current.style.opacity = nextOpacity;
          productFgRef.current.style.transform = nextTransform;
        }
      }

      // Monumental background serif wordmark parallax (sits BETWEEN backdrop and 3D cutout)
      if (wordmarkRef.current) {
        const wx = (0.5 - p) * 10 + curMx * 8;
        wordmarkRef.current.style.transform = `translate3d(${wx.toFixed(2)}%, ${(curMy * 12).toFixed(1)}px, 0)`;
        wordmarkRef.current.style.opacity = String(clamp(1 - p * 0.4, 0.4, 1));
      }

      // Chapter opacity & vertical glide — crisp crossfades with proper inert/aria-hidden toggling
      const setChapter = (el: HTMLDivElement | null, op: number, drift: number) => {
        if (!el) return;
        const clampedOp = clamp(op, 0, 1);
        const visible = clampedOp > 0.01;
        const active = clampedOp > 0.5;
        el.style.visibility = visible ? "visible" : "hidden";
        el.style.opacity = clampedOp.toFixed(3);
        el.style.transform = `translate3d(0, ${((1 - clampedOp) * drift).toFixed(1)}px, 0)`;
        el.style.pointerEvents = active ? "auto" : "none";
        el.toggleAttribute("inert", !active);
        el.setAttribute("aria-hidden", String(!active));
      };

      setChapter(ch0Ref.current, p <= 0.12 ? 1 : easeSmooth(1 - (p - 0.12) / 0.10), -20);
      setChapter(ch1Ref.current, smoothWindow(p, 0.18, 0.10, 0.58, 0.10), 20);
      setChapter(ch2Ref.current, smoothWindow(p, 0.50, 0.10, 0.80, 0.08), 20);
      setChapter(ch3Ref.current, easeSmooth((p - 0.76) / 0.06), 16);

      rafId = requestAnimationFrame(tick);
    };

    readScroll();
    window.addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Interactive 3D skincare showcase"
      className="relative h-[280vh] w-full"
    >
      {/* Sticky viewport stage sized cleanly BELOW the 64px header */}
      <div
        className="sticky top-16 h-[calc(100svh-4rem)] w-full overflow-hidden transition-[background] duration-700 ease-out"
        style={{ background: variant.gradient }}
      >
        {/* Ambient radial rim glows (hidden when full-bleed video plays to save GPU fill rate) */}
        {!frameSequenceActive && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-24 top-1/4 h-[52vw] w-[52vw] rounded-full blur-[90px] transition-colors duration-700"
              style={{ background: variant.glowA }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 bottom-0 h-[48vw] w-[48vw] rounded-full blur-[100px] transition-colors duration-700"
              style={{ background: variant.glowB }}
            />
          </>
        )}

        {/* LAYER 1 (z-1): Full-bleed 3D campaign backdrop (hidden automatically once video frames play) */}
        <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden">
          <div
            ref={productLayerRef}
            className="relative h-full w-full transition-opacity duration-500 will-change-transform"
          >
            {variant.fullBleedImage && !(enableFrameSequence && variant.hasFrames) && (
              <div
                className="relative h-full w-full"
                style={{
                  maskImage:
                    "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 14%, black 34%, black 88%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 14%, black 34%, black 88%, transparent 100%)",
                }}
              >
                <Image
                  key={variant.id}
                  src={variant.fullBleedImage}
                  alt={product?.name || variant.label}
                  fill
                  priority
                  sizes="100vw"
                  className="animate-image-fade object-cover object-center"
                />
              </div>
            )}
          </div>
        </div>

        {/* LAYER 2 (z-3): Editorial serif wordmark (static 3D variants only — hidden over video so nothing clashes) */}
        <div
          ref={wordmarkRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-[14%] z-[3] select-none whitespace-nowrap text-center font-bold italic leading-[0.95] tracking-[-0.025em] text-ink/[0.22] transition-opacity duration-300 will-change-transform md:top-[12%] ${
            frameSequenceActive || (enableFrameSequence && variant.hasFrames)
              ? "invisible"
              : "visible"
          }`}
          style={{
            fontFamily: "var(--font-cormorant), Georgia, serif",
            fontSize: "clamp(5.2rem, 16vw, 15.5rem)",
          }}
        >
          {variant.wordmark}
        </div>

        {/* LAYER 3 (z-4): Pixel-aligned masked 3D object cutout — physically IN FRONT of the serif wordmark */}
        <div className="pointer-events-none absolute inset-0 z-[4] flex items-center justify-center overflow-hidden">
          <div
            ref={productFgRef}
            className="relative h-full w-full transition-opacity duration-500 will-change-transform"
          >
            {variant.fullBleedImage && variant.cutoutMask && !(enableFrameSequence && variant.hasFrames) && (
              <div
                className="relative h-full w-full"
                style={{
                  maskImage: `url(${variant.cutoutMask})`,
                  WebkitMaskImage: `url(${variant.cutoutMask})`,
                  maskSize: "cover",
                  WebkitMaskSize: "cover",
                  maskPosition: "center",
                  WebkitMaskPosition: "center",
                  maskRepeat: "no-repeat",
                  WebkitMaskRepeat: "no-repeat",
                }}
              >
                <Image
                  key={`${variant.id}-fg`}
                  src={variant.fullBleedImage}
                  alt=""
                  fill
                  priority
                  sizes="100vw"
                  className="animate-image-fade object-cover object-center"
                />
              </div>
            )}
          </div>
        </div>

        {/* LAYER 4: Real-time 60fps <canvas> (full-bleed video frames or floating droplet vortex) */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full will-change-transform ${
            frameSequenceActive ? "z-[2]" : "z-[5]"
          }`}
        />

        {/* Soft left-side warm scrim for Chapter 0 headline readability (no hard edge) */}
        <div
          ref={scrimRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[6] opacity-0 transition-opacity duration-300"
          style={{
            background: `linear-gradient(to right, rgba(${variant.scrimRGB ?? "242,228,203"},0.82) 0%, rgba(${variant.scrimRGB ?? "242,228,203"},0.42) 26%, transparent 52%)`,
          }}
        />

        {/* CHAPTER 0: Clean left-aligned hero keeping the floating 3D bottle unobstructed */}
        <div
          ref={ch0Ref}
          className="absolute inset-0 z-10 mx-auto flex max-w-7xl flex-col justify-end px-4 pb-20 pt-8 sm:px-8 md:justify-center md:pb-24 will-change-transform"
        >
          <div className="max-w-md rounded-3xl border border-white/60 bg-white/70 p-5 backdrop-blur-md sm:p-6 md:max-w-[400px] lg:max-w-[460px] md:border-transparent md:bg-transparent md:p-0 md:backdrop-blur-none">
            <p
              className="mb-2 text-lg font-medium italic tracking-[-0.01em] text-ink/65"
              style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
            >
              {variant.wordmark}
            </p>
            <h1 className="text-[length:var(--text-hero)] font-medium leading-[1.03] tracking-[-0.04em] text-ink">
              {variant.heroLine}
            </h1>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-ink-muted sm:text-lg">
              {variant.heroSub}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Magnetic>
                <Link
                  href="/shop"
                  className="btn-primary shadow-[0_8px_24px_rgba(20,20,19,0.16)]"
                >
                  Shop collection
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              </Magnetic>
              {product && (
                <Link
                  href={`/products/${product.slug}`}
                  className="btn-secondary"
                >
                  View {product.name.split(" ")[0]}
                </Link>
              )}
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted lg:hidden">
              <ArrowDown className="h-3.5 w-3.5 animate-bounce" strokeWidth={1.75} aria-hidden="true" />
              Scroll to explore
            </span>
          </div>
          <span className="pointer-events-none absolute bottom-8 right-8 hidden items-center gap-1.5 text-xs font-medium text-ink-muted lg:inline-flex">
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" strokeWidth={1.75} aria-hidden="true" />
            Scroll to explore
          </span>
        </div>

        {/* CHAPTER 1: Left narrative (crisp solid card — never washes out or lags over video) */}
        <div
          ref={ch1Ref}
          className="pointer-events-none absolute inset-0 z-10 mx-auto flex max-w-7xl items-center px-5 opacity-0 sm:px-8 will-change-transform"
        >
          <div className="max-w-sm rounded-3xl border border-black/[0.06] bg-[#FAF8F4]/[0.94] p-7 shadow-[0_18px_48px_-16px_rgba(20,20,19,0.18)] backdrop-blur-sm">
            <p
              className="text-[clamp(1.85rem,3.1vw,2.65rem)] font-medium leading-[1.06] tracking-[-0.03em] tabular-nums"
              style={{ color: variant.accent }}
            >
              {variant.chapter1Stat}
            </p>
            <h2 className="mt-2 text-xl font-medium tracking-[-0.02em] text-ink sm:text-2xl">
              {variant.chapter1Title}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
              {variant.chapter1Body}
            </p>
          </div>
        </div>

        {/* CHAPTER 2: Right narrative (crisp solid card — never washes out or lags over video) */}
        <div
          ref={ch2Ref}
          className="pointer-events-none absolute inset-0 z-10 mx-auto flex max-w-7xl items-center justify-end px-5 opacity-0 sm:px-8 will-change-transform"
        >
          <div className="max-w-sm rounded-3xl border border-black/[0.06] bg-[#FAF8F4]/[0.94] p-7 text-left shadow-[0_18px_48px_-16px_rgba(20,20,19,0.18)] backdrop-blur-sm">
            <p
              className="text-[clamp(1.85rem,3.1vw,2.65rem)] font-medium leading-[1.06] tracking-[-0.03em] tabular-nums"
              style={{ color: variant.accent }}
            >
              {variant.chapter2Stat}
            </p>
            <h2 className="mt-2 text-xl font-medium tracking-[-0.02em] text-ink sm:text-2xl">
              {variant.chapter2Title}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
              {variant.chapter2Body}
            </p>
          </div>
        </div>

        {/* CHAPTER 3: Settled purchase stage */}
        <div
          ref={ch3Ref}
          className="pointer-events-none absolute inset-0 z-10 mx-auto flex max-w-7xl items-center justify-end px-5 opacity-0 sm:px-8 will-change-transform"
        >
          {product && activeSize && (
            <div className="w-full max-w-sm rounded-3xl border border-black/[0.06] bg-[#FAF8F4]/[0.95] p-7 shadow-[0_22px_54px_-16px_rgba(20,20,19,0.2)] backdrop-blur-sm">
              <p className="text-xs font-medium text-ink-muted">
                {product.categoryLabel} · {product.stock > 0 ? "In stock" : "Out of stock"}
              </p>
              <h2 className="mt-1.5 text-2xl font-medium tracking-[-0.025em] text-ink sm:text-3xl">
                {product.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {product.shortTagline}
              </p>

              <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Choose bottle size">
                {product.sizes.map((s, idx) => {
                  const selected = selectedSizeIdx === idx;
                  return (
                    <button
                      key={s.label}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedSizeIdx(idx)}
                      className={`btn-press inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium tabular-nums ${
                        selected
                          ? "border-ink bg-ink text-white ring-2 ring-ink/15"
                          : "border-ink/25 bg-white text-ink hover:border-ink/60"
                      }`}
                    >
                      {selected && (
                        <Check className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
                      )}
                      {s.label} · {formatINR(s.price)}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Magnetic className="flex-1">
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() =>
                      addToCart({
                        productId: product.id,
                        slug: product.slug,
                        name: product.name,
                        size: activeSize.label,
                        price: activeSize.price,
                        image: product.images[0] || "/images/serum.jpg",
                        maxStock: product.stock,
                      })
                    }
                    className="btn-primary h-12 w-full shadow-[0_12px_28px_rgba(20,20,19,0.22)]"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.75} />
                    Add to bag · {formatINR(activeSize.price)}
                  </button>
                </Magnetic>
                <Link
                  href={`/products/${product.slug}`}
                  className="btn-secondary h-12"
                >
                  Details
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Floating Variant Theme Switcher Dock */}
        <div
          role="group"
          aria-label="Choose signature formula"
          className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-black/[0.08] bg-[#FAF8F4]/[0.94] p-1.5 shadow-[0_12px_32px_rgba(20,20,19,0.14)] backdrop-blur-sm"
        >
          {VARIANTS.map((v) => {
            const active = v.id === variant.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => selectVariant(v.id)}
                aria-pressed={active}
                aria-label={v.label}
                title={v.label}
                className={`btn-press flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:px-3.5 ${
                  active
                    ? "bg-ink text-white"
                    : "text-ink-muted hover:bg-white/80 hover:text-ink"
                }`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/15"
                  style={{ backgroundColor: v.swatch }}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{v.label}</span>
              </button>
            );
          })}
        </div>

        {/* Stage scroll hairline progress */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-black/5"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-ink/70"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </div>
    </section>
  );
}
