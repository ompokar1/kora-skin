import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Kora Skin collects, uses, and protects your account and order information.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <p
        className="text-sm italic text-ink-muted"
        style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
      >
        Legal &amp; privacy
      </p>
      <h1 className="mt-2 text-[clamp(2rem,3.4vw,2.75rem)] font-medium tracking-[-0.03em] text-ink">
        Privacy Policy
      </h1>
      <p className="mt-3 text-sm text-ink-subtle">Last updated: 21 December 2026</p>

      <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-ink-muted">
        <section>
          <h2 className="text-lg font-medium text-ink">1. Information we collect</h2>
          <p className="mt-2">
            When you create an account, sign in with Google, save a wishlist, or place an
            order on Kora Skin, we collect your name, email address, phone number, shipping
            address, and order history. If you choose <strong>Continue with Google</strong>,
            we only request your basic profile name and verified email address.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-ink">2. How we use your information</h2>
          <p className="mt-2">
            We use your information strictly to authenticate your account, process orders
            and deliveries, send order confirmation emails, display your past orders and
            saved wishlist, and provide customer support. We never sell or rent your
            personal data to third parties.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-ink">3. Payments &amp; third-party services</h2>
          <p className="mt-2">
            Online payments are processed securely by <strong>Razorpay</strong>; Kora Skin
            does not store your card, UPI PIN, or banking credentials. Order confirmation
            emails are sent via <strong>Resend</strong>, and account/order records are stored
            in our encrypted cloud database.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-ink">4. Cookies &amp; sessions</h2>
          <p className="mt-2">
            We use essential, HTTP-only signed cookies solely to keep you signed in securely
            and protect OAuth sign-in requests against tampering. Shopping bag and local
            wishlist items are stored in your browser&apos;s local storage until you sign in.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-ink">5. Data deletion &amp; contact</h2>
          <p className="mt-2">
            You can request access to, correction of, or deletion of your account data at
            any time by contacting the store administrator from your{" "}
            <Link href="/account" className="text-ink underline underline-offset-4">
              Account page
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
