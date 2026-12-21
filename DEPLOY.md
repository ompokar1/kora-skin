# Deploying Kora Skin to Production

This storefront is a full-stack **Next.js App Router** application with real API routes, signed HTTP-only cookie auth, **SQLite (`node:sqlite`)**, **Razorpay** payments, and **Resend** emails.

Because it runs server-side API routes and a database, deploy it to a **Next.js server runtime** (rather than dragging a static `out/` folder to Netlify).

---

## 1. Environment Variables (`.env.local` locally, host dashboard in production)

`.env.local` is already created in this project with a secure random `SESSION_SECRET`. Fill in the optional keys when ready:

| Variable | Required? | Where to get it |
| --- | --- | --- |
| `SESSION_SECRET` | Yes | Already generated in `.env.local` |
| `RAZORPAY_KEY_ID` | Optional | Razorpay Dashboard → Account & Settings → API Keys (Test mode) |
| `RAZORPAY_KEY_SECRET` | Optional | Paired with `RAZORPAY_KEY_ID` |
| `RAZORPAY_WEBHOOK_SECRET` | Optional | Razorpay Dashboard → Webhooks → `https://your-domain/api/webhooks/razorpay` (`payment.captured`) |
| `RESEND_API_KEY` | Optional | Resend Dashboard → API Keys |
| `EMAIL_FROM` | Optional | e.g. `"Kora Skin <orders@your-verified-domain.com>"` |

Without `RAZORPAY_*` or `RESEND_API_KEY`, the store stays fully functional in **Demo fallback** / **Local email preview** mode.

---

## 2. Hosting Options

### Option A: Railway / Render / Fly.io (Zero code changes, keeps SQLite)
- Attach a **persistent volume** mounted at `/app/data` so `data/kora.sqlite` persists across deploys.
- Build command: `npm run build`
- Start command: `npm run start`
- Add the environment variables from Section 1.

### Option B: Vercel or Netlify Next.js Runtime (Recommended for scale)
Serverless functions have ephemeral disks, so **swap `lib/db.ts`** from local `data/kora.sqlite` to a hosted database before deploying:
- **Fastest 1-to-1 SQLite swap — Turso (`@libsql/client`):**
  1. Create a database at https://turso.tech and set `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`.
  2. Replace `new DatabaseSync(SQLITE_PATH)` in `lib/db.ts` with `createClient(...)`—all 5 tables (`products`, `reviews`, `coupons`, `users`, `orders`) and SQL queries carry over almost identically.
- **Postgres option — Supabase / Neon + Drizzle or Prisma:**
  Port the 5 tables from `getDb()` in `lib/db.ts`; every API route imports only the repository functions exported from `lib/db.ts`, so no UI or route changes are required.

---

## 3. Adding Real 250-Frame Veo / Flow / Kling Scroll Videos

Once you have an `.mp4` assembly video for any variant, extract frames and generate `manifest.json` in one command:

```powershell
node scripts/import-frames.mjs ./path-to-video.mp4 c15-amber
```

Supported variants: `c15-amber`, `ceramide-ivory`, `mineral-sage`, `kaolin-blush`.  
Then set `enableFrameSequence={true}` on `<AppleScrollStage>` in `app/page.tsx`.

---

## 4. Matching 16:9 3D Hero Prompts (Google Whisk / Nano Banana / Flow)

Save generated renders into `public/images/` to upgrade the remaining 3 medallions to full-bleed 3D liquid-swirl stages:

- **`public/images/hero-ceramide-3d.jpg`:**  
  `16:9 ultra-luxury 3D commercial product campaign render. Unbranded squat matte warm-ceramic 50ml moisturizer cream jar with rounded matte beige stone lid levitating at center at a slight 6-degree angle. Sculptural glossy silk ribbon swirl of pale ivory ceramide cream orbiting in zero gravity. Seamless warm alabaster porcelain to soft travertine stone gradient background (#F6F3EE to #DFD7C8). No text, no labels, no watermarks, photorealistic Octane render.`
- **`public/images/hero-mineral-3d.jpg`:**  
  `16:9 ultra-luxury 3D commercial product campaign render. Unbranded matte pale-sage 50ml mineral SPF 50 squeeze tube with flat matte white cap levitating at center at a slight 6-degree angle. Crystal-clear dew water droplets and translucent pale-sage mist splash swirling in zero gravity. Seamless airy dew-mist white to soft sage gradient background (#EFF3EE to #C8D5C9). No text, no labels, no watermarks, photorealistic Octane render.`
- **`public/images/hero-kaolin-3d.jpg`:**  
  `16:9 ultra-luxury 3D commercial product campaign render. Unbranded matte soft-terracotta blush stoneware 75g clay mask jar with flat matte ivory lid levitating at center at a slight 6-degree angle. Silky sculptural swirl of pastel pink kaolin clay and fine glistening micro-droplets in zero gravity. Seamless soft blush-porcelain to muted dusty-clay gradient background (#F6ECE8 to #DCC0B7). No text, no labels, no watermarks, photorealistic Octane render.`
