import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms for browsing, ordering, shipping, and returns at Kora Skin.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <p
        className="text-sm italic text-ink-muted"
        style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
      >
        Legal &amp; orders
      </p>
      <h1 className="mt-2 text-[clamp(2rem,3.4vw,2.75rem)] font-medium tracking-[-0.03em] text-ink">
        Terms of Service
      </h1>
      <p className="mt-3 text-sm text-ink-subtle">Last updated: 21 December 2026</p>

      <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-ink-muted">
        <section>
          <h2 className="text-lg font-medium text-ink">1. Orders &amp; pricing</h2>
          <p className="mt-2">
            All prices on Kora Skin are listed in Indian Rupees (INR, ₹) and include 12%
            GST. Orders are confirmed once payment is verified or Cash on Delivery is
            accepted.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-ink">2. Shipping &amp; returns</h2>
          <p className="mt-2">
            Standard delivery takes 3–5 business days (free on orders ₹1,499 and above);
            express air takes 1–2 business days. Unused or gently tried essentials are
            eligible for return within 30 days of delivery.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-ink">3. Accounts</h2>
          <p className="mt-2">
            You are responsible for keeping your account credentials secure. Kora Skin may
            suspend accounts used for fraudulent orders or abuse.
          </p>
        </section>
      </div>
    </div>
  );
}
