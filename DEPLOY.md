# Deploying Kora Skin to Production (Vercel + Turso)

This storefront is a full-stack **Next.js App Router** application powered by **`@libsql/client` (Turso cloud SQLite in production, local `data/kora.sqlite` in dev)**, signed HTTP-only cookie auth, **Razorpay** payments, and **Resend** emails.

---

## 1. Create a Free Turso Database (~2 minutes)

1. Sign in at **https://turso.tech** (you can sign in with GitHub).
2. Click **Create Database** → name it `kora-skin` (pick the closest region, e.g. `Mumbai / ap-south-1` or `Singapore / ap-southeast-1`).
3. Open the database and copy:
   - **`TURSO_DATABASE_URL`** (starts with `libsql://...`)
   - **`TURSO_AUTH_TOKEN`** (click **Create Token** → copy once)

On first request, Kora Skin automatically creates all 5 tables (`products`, `reviews`, `coupons`, `users`, `orders`) and seeds the 8 products, 12 reviews, 3 coupons, and demo accounts using `INSERT OR IGNORE`.

---

## 2. Deploy to Vercel (~3 minutes)

1. Sign in at **https://vercel.com** with GitHub.
2. Click **Add New → Project** and import **`ompokar1/kora-skin`**.
3. Before clicking **Deploy**, open **Environment Variables** and add:

| Variable | Required? | Value / Where to get it |
| --- | --- | --- |
| `SESSION_SECRET` | **Yes** | Any long random hex string (64+ chars) |
| `TURSO_DATABASE_URL` | **Yes** | `libsql://...` from Turso |
| `TURSO_AUTH_TOKEN` | **Yes** | Auth token from Turso |
| `RAZORPAY_KEY_ID` | Optional | Razorpay Dashboard → Account & Settings → API Keys (Test mode) |
| `RAZORPAY_KEY_SECRET` | Optional | Paired with `RAZORPAY_KEY_ID` |
| `RAZORPAY_WEBHOOK_SECRET` | Optional | Razorpay Dashboard → Webhooks → `https://your-domain/api/webhooks/razorpay` (`payment.captured`) |
| `RESEND_API_KEY` | Optional | Resend Dashboard → API Keys |
| `EMAIL_FROM` | Optional | e.g. `"Kora Skin <orders@your-verified-domain.com>"` |

4. Click **Deploy**.

Without `RAZORPAY_*` or `RESEND_API_KEY`, the store stays fully functional in **Demo fallback** / **Local email preview** mode.

---

## 3. Adding Real 250-Frame Veo / Flow / Kling Scroll Videos (Optional)

Once you have an `.mp4` assembly video for any variant, extract frames and generate `manifest.json` in one command:

```powershell
node scripts/import-frames.mjs ./path-to-video.mp4 c15-amber
```

Supported variants: `c15-amber`, `ceramide-ivory`, `mineral-sage`, `kaolin-blush`.  
Then set `enableFrameSequence={true}` on `<AppleScrollStage>` in `app/page.tsx`.
