"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/format";
import type { Product } from "@/lib/types";

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/#ingredients", label: "Ingredients" },
  { href: "/#routines", label: "Routines" },
];

const RECENT_SEARCHES_KEY = "kora_recent_searches_v1";
const MAX_RECENT_SEARCHES = 6;
const POPULAR_SEARCHES = [
  "Vitamin C",
  "Ceramide",
  "SPF 50",
  "Cleanser",
  "Niacinamide",
];

function loadRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

function saveRecentSearches(items: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(items.slice(0, MAX_RECENT_SEARCHES))
    );
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

function scoreProduct(product: Product, normalizedQuery: string): number {
  const name = product.name.toLowerCase();
  const category = product.categoryLabel.toLowerCase();
  const tagline = product.shortTagline.toLowerCase();
  const actives = product.keyActives.join(" ").toLowerCase();
  const skinTypes = product.skinTypes.join(" ").toLowerCase();
  const desc = product.description.toLowerCase();

  if (name === normalizedQuery) return 100;
  if (name.startsWith(normalizedQuery)) return 90;
  if (name.includes(normalizedQuery)) return 80;
  if (actives.includes(normalizedQuery)) return 70;
  if (category.includes(normalizedQuery)) return 65;
  if (tagline.includes(normalizedQuery)) return 55;
  if (skinTypes.includes(normalizedQuery)) return 50;
  if (desc.includes(normalizedQuery)) return 35;

  // Multi-word AND fallback (e.g. "vitamin serum" or "dry skin")
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    const haystack = `${name} ${category} ${tagline} ${actives} ${skinTypes} ${desc}`;
    if (tokens.every((t) => haystack.includes(t))) return 40;
  }

  return 0;
}

function renderHighlightedText(text: string, rawQuery: string) {
  const trimmed = rawQuery.trim();
  if (!trimmed) return text;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "ig");
  const parts = text.split(regex);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark
        key={`${part}-${i}`}
        className="rounded-sm bg-sage/20 font-semibold text-ink"
      >
        {part}
      </mark>
    ) : (
      <span key={`${part}-${i}`}>{part}</span>
    )
  );
}

type NavigableItem =
  | { kind: "recent"; label: string }
  | { kind: "product"; product: Product }
  | { kind: "view-all"; query: string };

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, openCart, wishlist, user } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const progressRef = useRef<HTMLDivElement>(null);
  const searchPanelRef = useRef<HTMLDivElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const productsLoadedRef = useRef(false);

  // Scroll progress hairline + sticky backdrop
  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 24);
        const max =
          document.documentElement.scrollHeight - window.innerHeight;
        const pct = max > 0 ? Math.min(1, y / max) : 0;
        if (progressRef.current) {
          progressRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  // Hydrate recent searches & lazily fetch product catalog once search opens
  useEffect(() => {
    if (!searchOpen) return;
    setRecentSearches(loadRecentSearches());
    setActiveIndex(-1);

    if (!productsLoadedRef.current) {
      let cancelled = false;
      setProductsLoading(true);
      setProductsError(false);
      fetch("/api/products")
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load products");
          return res.json();
        })
        .then((data: { products?: Product[] }) => {
          if (cancelled) return;
          setProducts(Array.isArray(data.products) ? data.products : []);
          productsLoadedRef.current = true;
        })
        .catch(() => {
          if (!cancelled) setProductsError(true);
        })
        .finally(() => {
          if (!cancelled) setProductsLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }
  }, [searchOpen]);

  // Close search dropdown on outside click or Escape
  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        searchPanelRef.current?.contains(target) ||
        searchToggleRef.current?.contains(target)
      ) {
        return;
      }
      setSearchOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        searchToggleRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [searchOpen]);

  // Close search and reset query on route change
  useEffect(() => {
    setSearchOpen(false);
    setMenuOpen(false);
    setQuery("");
  }, [pathname]);

  const trimmedQuery = query.trim();
  const normalizedQuery = trimmedQuery.toLowerCase();

  const matchingProducts = useMemo(() => {
    if (!normalizedQuery) return [];
    return products
      .map((product) => ({ product, score: scoreProduct(product, normalizedQuery) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || b.product.rating - a.product.rating)
      .map((entry) => entry.product);
  }, [products, normalizedQuery]);

  const visibleMatches = useMemo(() => matchingProducts.slice(0, 6), [matchingProducts]);

  const featuredProducts = useMemo(() => {
    const featured = products.filter((p) => p.featured);
    return (featured.length > 0 ? featured : products).slice(0, 4);
  }, [products]);

  const navigableItems = useMemo<NavigableItem[]>(() => {
    if (trimmedQuery) {
      const items: NavigableItem[] = visibleMatches.map((product) => ({
        kind: "product",
        product,
      }));
      if (matchingProducts.length > 0) {
        items.push({ kind: "view-all", query: trimmedQuery });
      }
      return items;
    }
    return [
      ...recentSearches.map((label): NavigableItem => ({ kind: "recent", label })),
      ...featuredProducts.map((product): NavigableItem => ({ kind: "product", product })),
    ];
  }, [trimmedQuery, visibleMatches, matchingProducts.length, recentSearches, featuredProducts]);

  // Keep activeIndex in range when list changes
  useEffect(() => {
    setActiveIndex(-1);
  }, [normalizedQuery, searchOpen]);

  function addRecentSearch(term: string) {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [
        clean,
        ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, MAX_RECENT_SEARCHES);
      saveRecentSearches(next);
      return next;
    });
  }

  function removeRecentSearch(term: string) {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item.toLowerCase() !== term.toLowerCase());
      saveRecentSearches(next);
      return next;
    });
  }

  function clearAllRecentSearches() {
    setRecentSearches([]);
    saveRecentSearches([]);
  }

  function goToQuery(term: string) {
    const clean = term.trim();
    if (clean) addRecentSearch(clean);
    setQuery("");
    setSearchOpen(false);
    router.push(clean ? `/shop?q=${encodeURIComponent(clean)}` : "/shop");
  }

  function goToProduct(product: Product) {
    addRecentSearch(product.name);
    setQuery("");
    setSearchOpen(false);
    router.push(`/products/${product.slug}`);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (activeIndex >= 0 && activeIndex < navigableItems.length) {
      const selected = navigableItems[activeIndex];
      if (selected.kind === "product") {
        goToProduct(selected.product);
        return;
      }
      if (selected.kind === "recent") {
        goToQuery(selected.label);
        return;
      }
      goToQuery(selected.query);
      return;
    }
    goToQuery(query);
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (navigableItems.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % navigableItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? navigableItems.length - 1 : prev - 1
      );
    }
  }

  function handleNavClick(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
    setMenuOpen(false);
    if (!href.startsWith("/#") || pathname !== "/") return;
    const hash = href.slice(1); // "#ingredients" | "#routines"
    const target = document.querySelector(hash);
    if (!(target instanceof HTMLElement)) return;
    e.preventDefault();
    window.history.replaceState(null, "", href);
    if (window.__koraLenis) {
      window.__koraLenis.scrollTo(target, { offset: -64 });
    } else {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-250 ease-out backdrop-blur-md ${
        scrolled
          ? "border-border bg-bg/92 shadow-[0_4px_20px_rgba(20,20,19,0.04)]"
          : "border-border/70 bg-bg/85"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="text-xl font-semibold tracking-[-0.03em] text-ink transition-opacity hover:opacity-75"
          >
            kora.
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/shop" ? pathname.startsWith("/shop") : false;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className={`relative py-1 text-[14px] transition-colors after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:bg-ink after:transition-transform after:duration-250 after:ease-[cubic-bezier(0.23,1,0.32,1)] ${
                    active
                      ? "font-medium text-ink after:scale-x-100"
                      : "text-ink-muted hover:text-ink after:scale-x-0 hover:after:scale-x-100"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            ref={searchToggleRef}
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setSearchOpen((v) => !v);
            }}
            aria-label={searchOpen ? "Close search" : "Search products"}
            aria-expanded={searchOpen}
            className="btn-press flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface hover:text-ink"
          >
            {searchOpen ? (
              <X className="h-[18px] w-[18px]" strokeWidth={1.6} />
            ) : (
              <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
            )}
          </button>

          <Link
            href="/account?tab=wishlist"
            aria-label={`Saved items (${wishlist.length})`}
            className="btn-press relative flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <Heart className="h-[18px] w-[18px]" strokeWidth={1.6} />
            {wishlist.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-sage" />
            )}
          </Link>

          <Link
            href="/account"
            aria-label={user ? `Account (${user.name})` : "Sign in"}
            className="btn-press flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <User className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </Link>

          <button
            type="button"
            onClick={openCart}
            aria-label={`Open bag (${cartCount} items)`}
            className="btn-press inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[13px] font-medium text-white hover:bg-[#2a2a28]"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.7} />
            <span className="tabular-nums">{cartCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              setMenuOpen((v) => !v);
            }}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="btn-press flex h-9 w-9 items-center justify-center rounded-full text-ink md:hidden hover:bg-surface"
          >
            {menuOpen ? (
              <X className="h-5 w-5" strokeWidth={1.6} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.6} />
            )}
          </button>
        </div>
      </div>

      {/* Hairline scroll reading progress */}
      <div
        ref={progressRef}
        aria-hidden="true"
        className="pointer-events-none h-[1.5px] w-full origin-left bg-gradient-to-r from-sage/70 via-ink/75 to-ink"
        style={{ transform: "scaleX(0)" }}
      />

      {searchOpen && (
        <div
          ref={searchPanelRef}
          className="animate-fade-in absolute inset-x-0 top-full z-50 border-b border-border bg-bg/98 px-4 py-3.5 shadow-[0_20px_50px_rgba(20,20,19,0.1)] backdrop-blur-md sm:px-8"
        >
          <div className="relative mx-auto max-w-2xl">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2.5 sm:gap-3">
              <label htmlFor="header-search" className="sr-only">
                Search products
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                  strokeWidth={1.7}
                />
                <input
                  ref={searchInputRef}
                  id="header-search"
                  type="text"
                  role="combobox"
                  aria-expanded={true}
                  aria-controls="header-search-results"
                  aria-autocomplete="list"
                  aria-activedescendant={
                    activeIndex >= 0 ? `header-search-option-${activeIndex}` : undefined
                  }
                  autoComplete="off"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search cleansers, vitamin C, SPF, sensitive skin…"
                  className="h-11 w-full rounded-full border border-border bg-white pl-11 pr-10 text-sm text-ink placeholder:text-ink-subtle focus-visible:border-ink focus-visible:outline-none"
                />
                {query.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search query"
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-surface hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.9} />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="btn-press h-11 shrink-0 rounded-full bg-ink px-4 text-sm font-medium text-white hover:bg-[#2a2a28] sm:px-5"
              >
                Search
              </button>
            </form>

            {/* Browser-style instant dropdown */}
            <div
              id="header-search-results"
              role="listbox"
              aria-label="Search suggestions"
              data-lenis-prevent
              className="mt-2.5 max-h-[min(70vh,460px)] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-white p-2 shadow-[0_12px_36px_rgba(20,20,19,0.08)]"
            >
              {trimmedQuery ? (
                <>
                  {productsLoading && products.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-ink-muted">
                      Searching products…
                    </p>
                  ) : productsError && products.length === 0 ? (
                    <div className="px-3 py-5 text-center">
                      <p className="text-sm text-ink-muted">
                        Couldn’t load live suggestions right now.
                      </p>
                      <button
                        type="button"
                        onClick={() => goToQuery(trimmedQuery)}
                        className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-ink underline underline-offset-4 hover:opacity-75"
                      >
                        Search “{trimmedQuery}” in Shop
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : visibleMatches.length === 0 ? (
                    <div className="px-3 py-6 text-center">
                      <p className="text-sm font-medium text-ink">
                        No products match “{trimmedQuery}”
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        Try searching by ingredient like Vitamin C, Ceramide, or SPF.
                      </p>
                      <Link
                        href="/shop"
                        onClick={() => setSearchOpen(false)}
                        className="mt-3 inline-flex items-center gap-1 rounded-full bg-surface px-4 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-border/60"
                      >
                        Browse all products
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  ) : (
                    <>
                      <p className="px-3 pb-1.5 pt-1 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-subtle">
                        Products
                      </p>
                      <ul className="space-y-0.5">
                        {visibleMatches.map((product, idx) => {
                          const isSelected = activeIndex === idx;
                          return (
                            <li key={product.id}>
                              <button
                                id={`header-search-option-${idx}`}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() => setActiveIndex(idx)}
                                onClick={() => goToProduct(product)}
                                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                                  isSelected ? "bg-surface" : "hover:bg-surface/80"
                                }`}
                              >
                                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-surface">
                                  <Image
                                    src={product.images[0] || "/images/serum.jpg"}
                                    alt={product.name}
                                    width={44}
                                    height={44}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-medium text-ink">
                                    {renderHighlightedText(product.name, trimmedQuery)}
                                  </p>
                                  <p className="truncate text-xs text-ink-muted">
                                    {product.categoryLabel} · {product.size}
                                    {product.keyActives[0] ? ` · ${product.keyActives[0]}` : ""}
                                  </p>
                                </div>
                                <span className="shrink-0 text-sm font-medium tabular-nums text-ink">
                                  {formatINR(product.price)}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>

                      <div className="mt-1.5 border-t border-border/70 pt-1.5">
                        <button
                          id={`header-search-option-${visibleMatches.length}`}
                          type="button"
                          role="option"
                          aria-selected={activeIndex === visibleMatches.length}
                          onMouseEnter={() => setActiveIndex(visibleMatches.length)}
                          onClick={() => goToQuery(trimmedQuery)}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition-colors ${
                            activeIndex === visibleMatches.length
                              ? "bg-surface"
                              : "hover:bg-surface/80"
                          }`}
                        >
                          <span className="truncate">
                            View all {matchingProducts.length}{" "}
                            {matchingProducts.length === 1 ? "result" : "results"} for “
                            {trimmedQuery}”
                          </span>
                          <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted" />
                        </button>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  {/* Recent searches */}
                  {recentSearches.length > 0 && (
                    <div className="pb-2">
                      <div className="flex items-center justify-between px-3 pb-1.5 pt-1">
                        <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-subtle">
                          Recent searches
                        </span>
                        <button
                          type="button"
                          onClick={clearAllRecentSearches}
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-ink-muted transition-colors hover:bg-surface hover:text-ink"
                        >
                          <Trash2 className="h-3 w-3" />
                          Clear all
                        </button>
                      </div>
                      <ul className="space-y-0.5">
                        {recentSearches.map((term, idx) => {
                          const isSelected = activeIndex === idx;
                          return (
                            <li
                              key={term}
                              className={`flex items-center rounded-xl pr-1.5 transition-colors ${
                                isSelected ? "bg-surface" : "hover:bg-surface/80"
                              }`}
                            >
                              <button
                                id={`header-search-option-${idx}`}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() => setActiveIndex(idx)}
                                onClick={() => goToQuery(term)}
                                className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left text-sm text-ink"
                              >
                                <Clock
                                  className="h-3.5 w-3.5 shrink-0 text-ink-subtle"
                                  strokeWidth={1.7}
                                />
                                <span className="truncate">{term}</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeRecentSearch(term);
                                }}
                                aria-label={`Remove ${term} from recent searches`}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-white hover:text-ink"
                              >
                                <X className="h-3.5 w-3.5" strokeWidth={1.7} />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  {/* Quick popular chips */}
                  <div
                    className={`px-3 py-2 ${
                      recentSearches.length > 0 ? "border-t border-border/70" : ""
                    }`}
                  >
                    <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-subtle">
                      Popular searches
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {POPULAR_SEARCHES.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => goToQuery(chip)}
                          className="rounded-full border border-border bg-bg px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-white"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Featured products preview */}
                  {featuredProducts.length > 0 && (
                    <div className="mt-1 border-t border-border/70 pt-2">
                      <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-subtle">
                        Quick jump
                      </p>
                      <ul className="space-y-0.5">
                        {featuredProducts.map((product, offsetIdx) => {
                          const navIdx = recentSearches.length + offsetIdx;
                          const isSelected = activeIndex === navIdx;
                          return (
                            <li key={product.id}>
                              <button
                                id={`header-search-option-${navIdx}`}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() => setActiveIndex(navIdx)}
                                onClick={() => goToProduct(product)}
                                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                                  isSelected ? "bg-surface" : "hover:bg-surface/80"
                                }`}
                              >
                                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface">
                                  <Image
                                    src={product.images[0] || "/images/serum.jpg"}
                                    alt={product.name}
                                    width={40}
                                    height={40}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-medium text-ink">
                                    {product.name}
                                  </p>
                                  <p className="truncate text-xs text-ink-muted">
                                    {product.categoryLabel} · {product.size}
                                  </p>
                                </div>
                                <span className="shrink-0 text-sm font-medium tabular-nums text-ink">
                                  {formatINR(product.price)}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {menuOpen && (
        <nav
          aria-label="Mobile"
          className="animate-fade-in border-t border-border bg-bg px-5 py-4 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="block rounded-xl px-3 py-2.5 text-[15px] font-medium text-ink hover:bg-surface"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
