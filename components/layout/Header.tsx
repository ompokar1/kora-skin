"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/#ingredients", label: "Ingredients" },
  { href: "/#routines", label: "Routines" },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, openCart, wishlist, user } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);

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

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : "/shop");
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
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label={searchOpen ? "Close search" : "Search products"}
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
            onClick={() => setMenuOpen((v) => !v)}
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
        <div className="animate-fade-in border-t border-border bg-bg px-5 py-3.5 sm:px-8">
          <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-2xl items-center gap-3">
            <label htmlFor="header-search" className="sr-only">
              Search products
            </label>
            <input
              id="header-search"
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search cleansers, vitamin C, SPF, sensitive skin…"
              className="h-11 flex-1 rounded-full border border-border bg-white px-5 text-sm text-ink placeholder:text-ink-subtle focus-visible:border-ink focus-visible:outline-none"
            />
            <button
              type="submit"
              className="btn-press h-11 rounded-full bg-ink px-5 text-sm font-medium text-white hover:bg-[#2a2a28]"
            >
              Search
            </button>
          </form>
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
