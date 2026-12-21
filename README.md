# Kora Skin

A full-stack botanical skincare storefront built with **Next.js App Router**, **Tailwind CSS v4**, **Turso / libSQL (`@libsql/client`)**, **Lenis**, custom **WebGL `<GradientWaves>` shaders**, **Razorpay** test-mode checkout, and **Resend** email confirmations.

## Features

- **Interactive 3D Scroll Showcase (`/`)** — 4 live-morphing hero worlds (**C15 Amber**, **Ceramide Ivory**, **Mineral Sage**, **Kaolin Blush**) with full-bleed 3D liquid-swirl renders, RGBA alpha behind-the-object serif wordmarks (`Cormorant Garamond`), scroll-pinned chapters, and real-time `<canvas>` droplet physics.
- **Full Editorial Storefront** — filterable **Collection** grid with tonal aura cards, **Formula Inspector** with animated active benefit bars, asymmetric **Shop by step** bento, **Morning / Evening** routine switcher, dark obsidian **After-hours** gallery with WebGL waves, and spotlight review cards.
- **Core E-Commerce Flow** — `/shop` (search, category, price, stock, sort), `/products/[slug]` (gallery, sizes, ingredients, live reviews, wishlist), `/cart` + slide-over drawer, `/checkout` (coupons, GST, UPI/Razorpay, Card, COD), `/order-confirmation/[orderNumber]` (HTML email preview modal), `/account` (scrypt auth, order history, synced wishlist, saved address), and `/admin` (products, orders, coupons CRUD).
- **Drop-In Video Frame Scrub** — convert any Veo / Flow / Kling `.mp4` into 25fps JPG frames with `node scripts/import-frames.mjs ./video.mp4 <variant>`.

## Quick Start

```powershell
npm install
npm run dev
```

Open http://localhost:3000. On first request, SQLite (`data/kora.sqlite`) is automatically created and seeded.

### Demo Credentials & Codes
- **Customer:** `ananya@koraskin.in` / `kora1234`
- **Admin:** `admin@koraskin.in` / `admin1234`
- **Discount codes:** `KORA10` (10% off ₹999+), `GLOW250` (₹250 off ₹1,999+), `FREESHIP` (free standard shipping)

## Environment Variables

Copy `.env.example` to `.env.local` (already created locally with a random `SESSION_SECRET`). Fill in optional keys when ready:

- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- `RESEND_API_KEY`, `EMAIL_FROM`

Without them, the storefront runs seamlessly in local **Demo checkout** and **Email preview** mode.

## Deployment

See [DEPLOY.md](./DEPLOY.md) for Railway / Render / Fly.io (persistent SQLite) and Vercel / Netlify Next.js runtime (Turso/libSQL or Postgres swap) instructions.
