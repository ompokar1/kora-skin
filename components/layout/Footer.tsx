import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface/60">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link href="/" className="text-xl font-semibold tracking-[-0.03em] text-ink">
              kora.
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-muted">
              Fragrance-free daily skincare made in small batches in Bengaluru.
              Calm formulas, plain labels, tested for Indian humidity.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-ink">Shop</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link href="/shop" className="hover:text-ink">All essentials</Link>
              </li>
              <li>
                <Link href="/shop?category=cleansers" className="hover:text-ink">Cleansers</Link>
              </li>
              <li>
                <Link href="/shop?category=serums" className="hover:text-ink">Serums &amp; oils</Link>
              </li>
              <li>
                <Link href="/shop?category=moisturizers" className="hover:text-ink">Moisturizers</Link>
              </li>
              <li>
                <Link href="/shop?category=sun-care" className="hover:text-ink">Sun care</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-medium text-ink">Account &amp; orders</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link href="/account" className="hover:text-ink">Sign in &amp; orders</Link>
              </li>
              <li>
                <Link href="/account?tab=wishlist" className="hover:text-ink">Saved wishlist</Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-ink">Shopping bag</Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-ink">Admin panel</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-medium text-ink">Demo store notes</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Backed by libSQL / Turso (<code className="text-xs text-ink">@libsql/client</code>), with
              optional Razorpay &amp; Resend keys via{" "}
              <code className="text-xs text-ink">.env.local</code>. Try codes{" "}
              <span className="font-medium text-ink">KORA10</span>,{" "}
              <span className="font-medium text-ink">GLOW250</span>, or{" "}
              <span className="font-medium text-ink">FREESHIP</span> at checkout.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Kora Skin. Built with Next.js App Router &amp; Tailwind CSS.</p>
          <p>Prices in INR (₹), inclusive of GST.</p>
        </div>
      </div>
    </footer>
  );
}
