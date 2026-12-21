import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient, type Client, type InArgs, type Row } from "@libsql/client";
import { hashPassword } from "./auth";
import { buildOrderConfirmationEmail } from "./email-template";
import type {
  CategorySlug,
  Coupon,
  EmailStatus,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  Review,
  ShippingAddress,
  User,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const SQLITE_PATH = path.join(DATA_DIR, "kora.sqlite");

let clientInstance: Client | null = null;
let initPromise: Promise<Client> | null = null;

function isRemoteTurso(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL?.trim());
}

function getClient(): Client {
  if (clientInstance) return clientInstance;

  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  if (tursoUrl) {
    clientInstance = createClient({
      url: tursoUrl,
      authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
    });
    return clientInstance;
  }

  if (process.env.VERCEL) {
    throw new Error(
      "TURSO_DATABASE_URL is missing. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel Environment Variables."
    );
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const normalizedPath = SQLITE_PATH.replace(/\\/g, "/");
  clientInstance = createClient({
    url: `file:${normalizedPath}`,
  });
  return clientInstance;
}

function mapProduct(row: Row): Product {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    shortTagline: String(row.short_tagline),
    category: String(row.category) as CategorySlug,
    categoryLabel: String(row.category_label),
    price: Number(row.price),
    compareAtPrice:
      row.compare_at_price === null || row.compare_at_price === undefined
        ? undefined
        : Number(row.compare_at_price),
    size: String(row.size),
    sizes: JSON.parse(String(row.sizes_json)),
    stock: Number(row.stock),
    featured: Boolean(row.featured),
    skinTypes: JSON.parse(String(row.skin_types_json)),
    keyActives: JSON.parse(String(row.key_actives_json)),
    ingredients: String(row.ingredients),
    howToUse: String(row.how_to_use),
    description: String(row.description),
    images: JSON.parse(String(row.images_json)),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    createdAt: String(row.created_at),
  };
}

function mapReview(row: Row): Review {
  return {
    id: String(row.id),
    productId: String(row.product_id),
    authorName: String(row.author_name),
    skinType: String(row.skin_type),
    rating: Number(row.rating),
    title: String(row.title),
    comment: String(row.comment),
    verifiedPurchase: Boolean(row.verified_purchase),
    createdAt: String(row.created_at),
  };
}

function mapCoupon(row: Row): Coupon {
  return {
    id: String(row.id),
    code: String(row.code),
    type: String(row.type) as Coupon["type"],
    value: Number(row.value),
    minSubtotal: Number(row.min_subtotal),
    description: String(row.description),
    active: Boolean(row.active),
    createdAt: String(row.created_at),
  };
}

function mapUser(row: Row): User {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    role: String(row.role) as User["role"],
    phone: row.phone ? String(row.phone) : undefined,
    savedAddress: row.saved_address_json
      ? JSON.parse(String(row.saved_address_json))
      : undefined,
    wishlist: JSON.parse(String(row.wishlist_json || "[]")),
    createdAt: String(row.created_at),
  };
}

function mapOrder(row: Row): Order {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: row.user_id ? String(row.user_id) : null,
    items: JSON.parse(String(row.items_json)),
    address: JSON.parse(String(row.address_json)),
    deliveryMethod: String(row.delivery_method) as Order["deliveryMethod"],
    paymentMethod: String(row.payment_method) as PaymentMethod,
    paymentStatus: String(row.payment_status) as PaymentStatus,
    paymentReference: String(row.payment_reference),
    razorpayOrderId: row.razorpay_order_id ? String(row.razorpay_order_id) : null,
    razorpayPaymentId: row.razorpay_payment_id ? String(row.razorpay_payment_id) : null,
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    shipping: Number(row.shipping),
    tax: Number(row.tax),
    total: Number(row.total),
    status: String(row.status) as OrderStatus,
    emailHtml: String(row.email_html),
    emailStatus: String(row.email_status) as EmailStatus,
    emailProviderId: row.email_provider_id ? String(row.email_provider_id) : null,
    createdAt: String(row.created_at),
  };
}

async function seedDatabase(db: Client): Promise<void> {
  const daysAgo = (d: number) =>
    new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();

  const products: Product[] = [
    {
      id: "prod_oat_cleanser",
      slug: "cloud-oat-gel-cleanser",
      name: "Cloud Oat Gel Cleanser",
      shortTagline: "Low-foam daily wash that leaves skin calm and soft",
      category: "cleansers",
      categoryLabel: "Cleansers",
      price: 690,
      size: "150 ml",
      sizes: [
        { label: "150 ml", price: 690 },
        { label: "300 ml", price: 1180 },
      ],
      stock: 42,
      featured: true,
      skinTypes: ["Dry", "Sensitive", "Combination"],
      keyActives: ["Colloidal oat 2%", "Glycerin", "Panthenol"],
      ingredients:
        "Aqua, Glycerin, Sodium Cocoyl Isethionate, Avena Sativa (Oat) Kernel Flour, Coco-Glucoside, Panthenol, Centella Asiatica Extract, Allantoin, Citric Acid, Phenoxyethanol, Ethylhexylglycerin.",
      howToUse:
        "Massage two pumps onto damp skin for 45 seconds morning and evening. Rinse with lukewarm water and pat dry.",
      description:
        "A pH-balanced gel cleanser built around finely milled colloidal oat and humectants. It lifts daily sunscreen, sweat, and city dust without that tight, squeaky feeling afterwards. Fragrance-free and safe around the eyes.",
      images: ["/images/cleanser.jpg", "/images/editorial-shelf.jpg"],
      rating: 4.9,
      reviewCount: 3,
      createdAt: daysAgo(45),
    },
    {
      id: "prod_vit_c",
      slug: "c15-brightening-serum",
      name: "C15 Vitamin C Serum",
      shortTagline: "15% L-ascorbic acid with ferulic for even, rested tone",
      category: "serums",
      categoryLabel: "Serums & oils",
      price: 1450,
      compareAtPrice: 1650,
      size: "30 ml",
      sizes: [
        { label: "15 ml", price: 890 },
        { label: "30 ml", price: 1450 },
      ],
      stock: 28,
      featured: true,
      skinTypes: ["All skin types", "Dull", "Uneven tone"],
      keyActives: ["L-ascorbic acid 15%", "Vitamin E 1%", "Ferulic acid 0.5%"],
      ingredients:
        "Aqua, Ethoxydiglycol, Ascorbic Acid, Propylene Glycol, Glycerin, Tocopherol, Ferulic Acid, Sodium Hyaluronate, Panthenol, Sodium Metabisulfite.",
      howToUse:
        "Apply 3–4 drops to clean, dry skin every morning before moisturizer and sunscreen. Store away from direct sunlight and close the dropper tightly.",
      description:
        "A lightweight water-light morning serum that fades post-breakout marks and helps defend skin against UV dullness. Bottled in UV-filtering amber glass in small monthly batches so it arrives fresh and pale straw in color.",
      images: ["/images/serum.jpg", "/images/ritual-texture.jpg"],
      rating: 4.8,
      reviewCount: 2,
      createdAt: daysAgo(40),
    },
    {
      id: "prod_ceramide_cream",
      slug: "ceramide-barrier-cream",
      name: "Ceramide Barrier Cream",
      shortTagline: "Five ceramides and squalane for steady, cushioned hydration",
      category: "moisturizers",
      categoryLabel: "Moisturizers",
      price: 1290,
      size: "50 ml",
      sizes: [
        { label: "50 ml", price: 1290 },
        { label: "100 ml", price: 2190 },
      ],
      stock: 19,
      featured: true,
      skinTypes: ["Dry", "Sensitive", "Dehydrated"],
      keyActives: ["5-Ceramide complex", "Squalane 6%", "Cholesterol"],
      ingredients:
        "Aqua, Squalane, Caprylic/Capric Triglyceride, Glycerin, Butyrospermum Parkii Butter, Cetearyl Alcohol, Ceramide NP, Ceramide AP, Ceramide EOP, Ceramide NS, Ceramide AS, Cholesterol, Phytosphingosine, Madecassoside, Dimethicone.",
      howToUse:
        "Warm a pea-sized scoop between fingertips and press over damp skin or serum, morning and night.",
      description:
        "A rich yet breathable daily moisturizer that mimics the skin's own lipid structure. It calms windburn, flaking, and retinol dryness with a soft satin finish that wears cleanly under sunscreen.",
      images: ["/images/moisturizer.jpg", "/images/ritual-texture.jpg"],
      rating: 4.9,
      reviewCount: 2,
      createdAt: daysAgo(35),
    },
    {
      id: "prod_mineral_spf",
      slug: "mineral-shield-spf50",
      name: "Mineral Shield SPF 50",
      shortTagline: "Daily zinc oxide PA++++ lotion with a sheer matte finish",
      category: "sun-care",
      categoryLabel: "Sun care",
      price: 980,
      size: "50 ml",
      sizes: [
        { label: "50 ml", price: 980 },
        { label: "100 ml", price: 1690 },
      ],
      stock: 34,
      featured: true,
      skinTypes: ["All skin types", "Oily", "Sensitive"],
      keyActives: ["Non-nano zinc oxide 20%", "Niacinamide 2%", "Rice bran"],
      ingredients:
        "Aqua, Zinc Oxide, Coco-Caprylate/Caprate, Caprylic/Capric Triglyceride, Niacinamide, Oryza Sativa Bran Extract, Glycerin, Polyglyceryl-3 Polyricinoleate, Bisabolol, Tocopherol.",
      howToUse:
        "Smooth two finger-lengths generously over face, ears, and neck 15 minutes before sun exposure. Reapply every 2–3 hours outdoors.",
      description:
        "Tested across deeper Indian skin tones for minimal cast and zero stinging around the eyes. Sets to a natural skin-like finish that holds up well in humid weather.",
      images: ["/images/spf.jpg", "/images/editorial-shelf.jpg"],
      rating: 4.7,
      reviewCount: 1,
      createdAt: daysAgo(30),
    },
    {
      id: "prod_rosehip_oil",
      slug: "rosehip-recovery-oil",
      name: "Rosehip Recovery Oil",
      shortTagline: "Cold-pressed rosehip and sea buckthorn for overnight repair",
      category: "serums",
      categoryLabel: "Serums & oils",
      price: 1590,
      size: "30 ml",
      sizes: [{ label: "30 ml", price: 1590 }],
      stock: 15,
      featured: false,
      skinTypes: ["Dry", "Normal", "Mature"],
      keyActives: ["Rosehip seed oil 80%", "Sea buckthorn 15%", "Vitamin E"],
      ingredients:
        "Rosa Canina Seed Oil, Hippophae Rhamnoides Fruit Oil, Simmondsia Chinensis (Jojoba) Seed Oil, Tocopherol, Rosmarinus Officinalis Leaf Extract.",
      howToUse:
        "Press 2–3 drops as the final step of your evening routine, or blend one drop into your moisturizer on dry days.",
      description:
        "Unrefined, cold-pressed botanical oil rich in essential fatty acids and natural trans-retinoic acid. Seals in water overnight without feeling heavy on the pillow.",
      images: ["/images/night-oil.jpg", "/images/ritual-texture.jpg"],
      rating: 4.8,
      reviewCount: 1,
      createdAt: daysAgo(24),
    },
    {
      id: "prod_chamomile_mist",
      slug: "chamomile-hydro-mist",
      name: "Chamomile Hydro Mist",
      shortTagline: "Micro-fine botanical mist to hydrate and calm midday heat",
      category: "mists-toners",
      categoryLabel: "Mists",
      price: 580,
      size: "100 ml",
      sizes: [{ label: "100 ml", price: 580 }],
      stock: 50,
      featured: false,
      skinTypes: ["All skin types", "Sensitive", "Redness-prone"],
      keyActives: ["Chamomile hydrosol 72%", "Betaine", "Aloe"],
      ingredients:
        "Anthemis Nobilis Flower Water, Aqua, Betaine, Aloe Barbadensis Leaf Juice, Glycerin, Sodium PCA, Gluconolactone.",
      howToUse:
        "Mist 2–3 times onto clean skin before serums so actives glide on evenly, or spritz throughout the day to cool and refresh.",
      description:
        "Distilled Roman chamomile flower water paired with plant betaine in a fine, cloud-like pump. Alcohol-free and gentle enough for reactive skin.",
      images: ["/images/mist.jpg", "/images/editorial-shelf.jpg"],
      rating: 4.6,
      reviewCount: 1,
      createdAt: daysAgo(20),
    },
    {
      id: "prod_kaolin_mask",
      slug: "pink-kaolin-reset-mask",
      name: "Pink Kaolin Reset Mask",
      shortTagline: "Soft mineral clay mask that clears pores without cracking",
      category: "masks",
      categoryLabel: "Masks",
      price: 890,
      size: "75 g",
      sizes: [{ label: "75 g", price: 890 }],
      stock: 8,
      featured: false,
      skinTypes: ["Combination", "Oily", "Congested"],
      keyActives: ["Pink kaolin clay", "PHA 3%", "Calendula"],
      ingredients:
        "Aqua, Kaolin, Illite, Glycerin, Gluconolactone, Cetearyl Olivate, Sorbitan Olivate, Calendula Officinalis Flower Extract, Squalane, Zinc PCA.",
      howToUse:
        "Spread an even layer on clean skin once or twice a week. Rinse after 8–10 minutes while still slightly damp.",
      description:
        "Most clay masks leave skin papery and stripped. We whipped soft French pink kaolin with gentle PHA and squalane so it rinses clean with a calm, even texture.",
      images: ["/images/mask.jpg", "/images/ritual-texture.jpg"],
      rating: 4.7,
      reviewCount: 1,
      createdAt: daysAgo(15),
    },
    {
      id: "prod_lip_balm",
      slug: "peptide-lip-eye-balm",
      name: "Peptide Lip & Eye Balm",
      shortTagline: "Rich shea and tripeptide salve for dry lips and cuticles",
      category: "wellness",
      categoryLabel: "Balms & care",
      price: 540,
      size: "15 ml",
      sizes: [{ label: "15 ml", price: 540 }],
      stock: 64,
      featured: false,
      skinTypes: ["All skin types", "Dry", "Chapped"],
      keyActives: ["Palmitoyl tripeptide-1", "Shea butter", "Kokum butter"],
      ingredients:
        "Butyrospermum Parkii Butter, Garcinia Indica Seed Butter, Simmondsia Chinensis Seed Oil, Ricinus Communis Seed Oil, Palmitoyl Tripeptide-1, Tocopherol.",
      howToUse:
        "Smooth a thin layer over lips, under eyes, or any dry patches day or night. Doubles as an overnight lip mask.",
      description:
        "An unscented pocket balm formulated with Indian kokum butter and firming peptides. Zero gloss stickiness, zero synthetic flavoring, just lasting moisture.",
      images: ["/images/balm.jpg", "/images/hero.jpg"],
      rating: 4.9,
      reviewCount: 1,
      createdAt: daysAgo(10),
    },
  ];

  const reviews = [
    ["rev_1", "prod_oat_cleanser", "Ananya R.", "Sensitive", 5, "First cleanser that never stings my cheeks", "I used to dread washing my face in winter. This leaves zero tightness and actually takes off mineral sunscreen on the first rinse.", 1, daysAgo(18)],
    ["rev_2", "prod_oat_cleanser", "Rohan K.", "Combination", 5, "Simple and reliable", "No strong perfume, pumps smoothly, and lasts nearly three months with twice-daily use.", 1, daysAgo(11)],
    ["rev_3", "prod_oat_cleanser", "Meera S.", "Dry", 5, "Quietly became my everyday staple", "Bought the 150 ml first, switching to the 300 ml refill size next.", 0, daysAgo(6)],
    ["rev_4", "prod_vit_c", "Priya N.", "Combination", 5, "Visible brightening by week four", "Pale amber liquid, absorbs immediately, and my stubborn chin marks softened noticeably without any breakouts.", 1, daysAgo(16)],
    ["rev_5", "prod_vit_c", "Kabir M.", "Oily", 5, "Not sticky at all", "Layers cleanly under SPF even in Mumbai humidity.", 1, daysAgo(9)],
    ["rev_6", "prod_ceramide_cream", "Divya T.", "Dry", 5, "Saved my barrier after tretinoin", "Rich texture that sinks in smoothly within a minute. Waking up without flaking around my nose finally.", 1, daysAgo(14)],
    ["rev_7", "prod_ceramide_cream", "Sana P.", "Sensitive", 5, "Feels genuinely calming", "Zero fragrance and the ceramic-feel jar looks peaceful on the shelf.", 1, daysAgo(4)],
    ["rev_8", "prod_mineral_spf", "Aarav D.", "Oily", 5, "No grey cast once rubbed in", "Takes 15 seconds to blend in and stays satin-matte all afternoon.", 1, daysAgo(12)],
    ["rev_9", "prod_rosehip_oil", "Neha G.", "Dry", 5, "Two drops is plenty", "Gives skin a rested morning sheen without clogging pores.", 1, daysAgo(8)],
    ["rev_10", "prod_chamomile_mist", "Isha V.", "Sensitive", 5, "Super fine spray nozzle", "Doesn't blast droplets at your face—just a soft cool cloud.", 1, daysAgo(7)],
    ["rev_11", "prod_kaolin_mask", "Tanya B.", "Combination", 5, "Never feels cracking tight", "Pores look quieter after ten minutes and rinsing takes zero effort.", 1, daysAgo(5)],
    ["rev_12", "prod_lip_balm", "Vikram J.", "Normal", 5, "Actually repairs dry lips", "No shine, no fake vanilla smell, lasts hours.", 1, daysAgo(3)],
  ] as const;

  const coupons = [
    ["cpn_kora10", "KORA10", "percent", 10, 999, "10% off orders ₹999 and above", 1, daysAgo(30)],
    ["cpn_glow250", "GLOW250", "fixed", 250, 1999, "₹250 off orders ₹1,999 and above", 1, daysAgo(20)],
    ["cpn_freeship", "FREESHIP", "shipping", 0, 0, "Free standard shipping on any order", 1, daysAgo(15)],
  ] as const;

  const addr: ShippingAddress = {
    fullName: "Ananya Rao",
    email: "ananya@koraskin.in",
    phone: "9845012345",
    line1: "42 Indiranagar 12th Main",
    line2: "Apartment 3B",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "560038",
    country: "India",
  };

  const seedOrders: Omit<Order, "emailHtml" | "emailStatus" | "emailProviderId">[] = [
    {
      id: "ord_seed_1",
      orderNumber: "KRA-2026-1042",
      userId: "usr_demo_customer",
      items: [
        {
          productId: "prod_oat_cleanser",
          slug: "cloud-oat-gel-cleanser",
          name: "Cloud Oat Gel Cleanser",
          size: "150 ml",
          price: 690,
          quantity: 1,
          image: "/images/cleanser.jpg",
        },
        {
          productId: "prod_ceramide_cream",
          slug: "ceramide-barrier-cream",
          name: "Ceramide Barrier Cream",
          size: "50 ml",
          price: 1290,
          quantity: 1,
          image: "/images/moisturizer.jpg",
        },
      ],
      address: addr,
      deliveryMethod: "standard",
      paymentMethod: "upi",
      paymentStatus: "demo_paid",
      paymentReference: "pay_demo_UPI88412",
      razorpayOrderId: null,
      razorpayPaymentId: null,
      couponCode: "KORA10",
      subtotal: 1980,
      discount: 198,
      shipping: 0,
      tax: 191,
      total: 1782,
      status: "Delivered",
      createdAt: daysAgo(12),
    },
    {
      id: "ord_seed_2",
      orderNumber: "KRA-2026-1058",
      userId: "usr_demo_customer",
      items: [
        {
          productId: "prod_vit_c",
          slug: "c15-brightening-serum",
          name: "C15 Vitamin C Serum",
          size: "30 ml",
          price: 1450,
          quantity: 1,
          image: "/images/serum.jpg",
        },
        {
          productId: "prod_mineral_spf",
          slug: "mineral-shield-spf50",
          name: "Mineral Shield SPF 50",
          size: "50 ml",
          price: 980,
          quantity: 1,
          image: "/images/spf.jpg",
        },
      ],
      address: addr,
      deliveryMethod: "express",
      paymentMethod: "card",
      paymentStatus: "demo_paid",
      paymentReference: "pay_demo_CRD44109",
      razorpayOrderId: null,
      razorpayPaymentId: null,
      couponCode: null,
      subtotal: 2430,
      discount: 0,
      shipping: 199,
      tax: 260,
      total: 2629,
      status: "Packed",
      createdAt: daysAgo(2),
    },
  ];

  const statements: { sql: string; args: InArgs }[] = [];

  for (const p of products) {
    statements.push({
      sql: `
        INSERT OR IGNORE INTO products (
          id, slug, name, short_tagline, category, category_label, price, compare_at_price,
          size, sizes_json, stock, featured, skin_types_json, key_actives_json,
          ingredients, how_to_use, description, images_json, rating, review_count, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        p.id,
        p.slug,
        p.name,
        p.shortTagline,
        p.category,
        p.categoryLabel,
        p.price,
        p.compareAtPrice ?? null,
        p.size,
        JSON.stringify(p.sizes),
        p.stock,
        p.featured ? 1 : 0,
        JSON.stringify(p.skinTypes),
        JSON.stringify(p.keyActives),
        p.ingredients,
        p.howToUse,
        p.description,
        JSON.stringify(p.images),
        p.rating,
        p.reviewCount,
        p.createdAt,
      ],
    });
  }

  for (const r of reviews) {
    statements.push({
      sql: `
        INSERT OR IGNORE INTO reviews (
          id, product_id, author_name, skin_type, rating, title, comment, verified_purchase, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [...r],
    });
  }

  for (const c of coupons) {
    statements.push({
      sql: `
        INSERT OR IGNORE INTO coupons (id, code, type, value, min_subtotal, description, active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [...c],
    });
  }

  statements.push({
    sql: `
      INSERT OR IGNORE INTO users (
        id, name, email, password_hash, role, phone, saved_address_json, wishlist_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      "usr_demo_customer",
      "Ananya Rao",
      "ananya@koraskin.in",
      hashPassword("kora1234"),
      "customer",
      "9845012345",
      JSON.stringify({
        line1: "42 Indiranagar 12th Main",
        line2: "Apartment 3B",
        city: "Bengaluru",
        state: "Karnataka",
        postalCode: "560038",
        country: "India",
      }),
      JSON.stringify(["prod_vit_c", "prod_ceramide_cream"]),
      daysAgo(60),
    ],
  });

  statements.push({
    sql: `
      INSERT OR IGNORE INTO users (
        id, name, email, password_hash, role, phone, saved_address_json, wishlist_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      "usr_admin",
      "Kora Studio Admin",
      "admin@koraskin.in",
      hashPassword("admin1234"),
      "admin",
      "9845000001",
      null,
      JSON.stringify([]),
      daysAgo(90),
    ],
  });

  for (const o of seedOrders) {
    const html = buildOrderConfirmationEmail(o);
    statements.push({
      sql: `
        INSERT OR IGNORE INTO orders (
          id, order_number, user_id, items_json, address_json, delivery_method, payment_method,
          payment_status, payment_reference, razorpay_order_id, razorpay_payment_id, coupon_code,
          subtotal, discount, shipping, tax, total, status, email_html, email_status, email_provider_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        o.id,
        o.orderNumber,
        o.userId,
        JSON.stringify(o.items),
        JSON.stringify(o.address),
        o.deliveryMethod,
        o.paymentMethod,
        o.paymentStatus,
        o.paymentReference,
        o.razorpayOrderId ?? null,
        o.razorpayPaymentId ?? null,
        o.couponCode,
        o.subtotal,
        o.discount,
        o.shipping,
        o.tax,
        o.total,
        o.status,
        html,
        "demo_preview",
        null,
        o.createdAt,
      ],
    });
  }

  await db.batch(statements, "write");
}

export async function getDb(): Promise<Client> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const db = getClient();

    if (!isRemoteTurso()) {
      await db.execute("PRAGMA journal_mode = WAL;");
      await db.execute("PRAGMA foreign_keys = ON;");
    }

    // Fast path: if already initialized & seeded, skip DDL round-trip completely
    try {
      const quickCheck = await db.execute("SELECT COUNT(*) as count FROM products");
      if (Number(quickCheck.rows[0]?.count ?? 0) > 0) {
        return db;
      }
    } catch {
      // Table doesn't exist yet — fall through to schema creation & seed
    }

    await db.executeMultiple(`
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        short_tagline TEXT NOT NULL,
        category TEXT NOT NULL,
        category_label TEXT NOT NULL,
        price INTEGER NOT NULL,
        compare_at_price INTEGER,
        size TEXT NOT NULL,
        sizes_json TEXT NOT NULL,
        stock INTEGER NOT NULL DEFAULT 0,
        featured INTEGER NOT NULL DEFAULT 0,
        skin_types_json TEXT NOT NULL,
        key_actives_json TEXT NOT NULL,
        ingredients TEXT NOT NULL,
        how_to_use TEXT NOT NULL,
        description TEXT NOT NULL,
        images_json TEXT NOT NULL,
        rating REAL NOT NULL DEFAULT 0,
        review_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS reviews (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        author_name TEXT NOT NULL,
        skin_type TEXT NOT NULL,
        rating INTEGER NOT NULL,
        title TEXT NOT NULL,
        comment TEXT NOT NULL,
        verified_purchase INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS coupons (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        type TEXT NOT NULL,
        value REAL NOT NULL,
        min_subtotal INTEGER NOT NULL DEFAULT 0,
        description TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'customer',
        phone TEXT,
        saved_address_json TEXT,
        wishlist_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        order_number TEXT UNIQUE NOT NULL,
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        items_json TEXT NOT NULL,
        address_json TEXT NOT NULL,
        delivery_method TEXT NOT NULL,
        payment_method TEXT NOT NULL,
        payment_status TEXT NOT NULL,
        payment_reference TEXT NOT NULL,
        razorpay_order_id TEXT,
        razorpay_payment_id TEXT,
        coupon_code TEXT,
        subtotal INTEGER NOT NULL,
        discount INTEGER NOT NULL,
        shipping INTEGER NOT NULL,
        tax INTEGER NOT NULL,
        total INTEGER NOT NULL,
        status TEXT NOT NULL,
        email_html TEXT NOT NULL,
        email_status TEXT NOT NULL DEFAULT 'demo_preview',
        email_provider_id TEXT,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
      CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
      CREATE INDEX IF NOT EXISTS idx_orders_rzp ON orders(razorpay_order_id);
    `);

    const countRes = await db.execute("SELECT COUNT(*) as count FROM products");
    const count = Number(countRes.rows[0]?.count ?? 0);
    if (count === 0) {
      await seedDatabase(db);
    }

    return db;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

export async function generateOrderNumber(): Promise<string> {
  const db = await getDb();
  const res = await db.execute("SELECT COUNT(*) as count FROM orders");
  const count = Number(res.rows[0]?.count ?? 0);
  const year = new Date().getFullYear();
  return `KRA-${year}-${1060 + count + Math.floor(Math.random() * 9)}`;
}

// ---------- Products ----------
export async function listProducts(filters?: {
  q?: string;
  category?: string;
  sort?: string;
  featured?: boolean;
  inStockOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
}): Promise<Product[]> {
  const db = await getDb();
  const res = await db.execute("SELECT * FROM products");
  let items = res.rows.map(mapProduct);

  if (filters?.featured) items = items.filter((p) => p.featured);
  if (filters?.category && filters.category !== "all") {
    items = items.filter((p) => p.category === filters.category);
  }
  if (filters?.inStockOnly) items = items.filter((p) => p.stock > 0);
  if (filters?.minPrice && filters.minPrice > 0) {
    items = items.filter((p) => p.price >= filters.minPrice!);
  }
  if (filters?.maxPrice && filters.maxPrice > 0) {
    items = items.filter((p) => p.price <= filters.maxPrice!);
  }
  if (filters?.q) {
    const q = filters.q.toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.shortTagline.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.keyActives.some((a) => a.toLowerCase().includes(q)) ||
        p.skinTypes.some((s) => s.toLowerCase().includes(q))
    );
  }

  switch (filters?.sort) {
    case "price-asc":
      items.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      items.sort((a, b) => b.price - a.price);
      break;
    case "rating":
      items.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case "newest":
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    default:
      items.sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
  }
  return items;
}

export async function getProductByIdOrSlug(idOrSlug: string): Promise<Product | null> {
  const db = await getDb();
  const res = await db.execute({
    sql: "SELECT * FROM products WHERE id = ? OR slug = ? LIMIT 1",
    args: [idOrSlug, idOrSlug],
  });
  const row = res.rows[0];
  return row ? mapProduct(row) : null;
}

export async function createProduct(product: Product): Promise<Product> {
  const db = await getDb();
  await db.execute({
    sql: `
      INSERT INTO products (
        id, slug, name, short_tagline, category, category_label, price, compare_at_price,
        size, sizes_json, stock, featured, skin_types_json, key_actives_json,
        ingredients, how_to_use, description, images_json, rating, review_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      product.id,
      product.slug,
      product.name,
      product.shortTagline,
      product.category,
      product.categoryLabel,
      product.price,
      product.compareAtPrice ?? null,
      product.size,
      JSON.stringify(product.sizes),
      product.stock,
      product.featured ? 1 : 0,
      JSON.stringify(product.skinTypes),
      JSON.stringify(product.keyActives),
      product.ingredients,
      product.howToUse,
      product.description,
      JSON.stringify(product.images),
      product.rating,
      product.reviewCount,
      product.createdAt,
    ],
  });
  return product;
}

export async function updateProduct(product: Product): Promise<Product> {
  const db = await getDb();
  await db.execute({
    sql: `
      UPDATE products SET
        name = ?, short_tagline = ?, category = ?, category_label = ?, price = ?,
        compare_at_price = ?, size = ?, sizes_json = ?, stock = ?, featured = ?,
        description = ?, images_json = ?
      WHERE id = ?
    `,
    args: [
      product.name,
      product.shortTagline,
      product.category,
      product.categoryLabel,
      product.price,
      product.compareAtPrice ?? null,
      product.size,
      JSON.stringify(product.sizes),
      product.stock,
      product.featured ? 1 : 0,
      product.description,
      JSON.stringify(product.images),
      product.id,
    ],
  });
  return product;
}

export async function deleteProduct(idOrSlug: string): Promise<boolean> {
  const db = await getDb();
  const res = await db.execute({
    sql: "DELETE FROM products WHERE id = ? OR slug = ?",
    args: [idOrSlug, idOrSlug],
  });
  return res.rowsAffected > 0;
}

// ---------- Reviews ----------
export async function listReviews(productId?: string): Promise<Review[]> {
  const db = await getDb();
  const res = productId
    ? await db.execute({
        sql: "SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC",
        args: [productId],
      })
    : await db.execute("SELECT * FROM reviews ORDER BY created_at DESC");
  return res.rows.map(mapReview);
}

export async function addReview(
  review: Review
): Promise<{ rating: number; reviewCount: number }> {
  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    await tx.execute({
      sql: `
        INSERT INTO reviews (
          id, product_id, author_name, skin_type, rating, title, comment, verified_purchase, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        review.id,
        review.productId,
        review.authorName,
        review.skinType,
        review.rating,
        review.title,
        review.comment,
        review.verifiedPurchase ? 1 : 0,
        review.createdAt,
      ],
    });

    const statsRes = await tx.execute({
      sql: "SELECT AVG(rating) as avg_rating, COUNT(*) as count FROM reviews WHERE product_id = ?",
      args: [review.productId],
    });
    const avg = Math.round(Number(statsRes.rows[0]?.avg_rating ?? 0) * 10) / 10;
    const count = Number(statsRes.rows[0]?.count ?? 0);

    await tx.execute({
      sql: "UPDATE products SET rating = ?, review_count = ? WHERE id = ?",
      args: [avg, count, review.productId],
    });

    await tx.commit();
    return { rating: avg, reviewCount: count };
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

// ---------- Coupons ----------
export async function listCoupons(): Promise<Coupon[]> {
  const db = await getDb();
  const res = await db.execute("SELECT * FROM coupons ORDER BY created_at DESC");
  return res.rows.map(mapCoupon);
}

export async function getCouponByCode(code: string): Promise<Coupon | null> {
  const db = await getDb();
  const res = await db.execute({
    sql: "SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) LIMIT 1",
    args: [code.trim()],
  });
  const row = res.rows[0];
  return row ? mapCoupon(row) : null;
}

export async function createCoupon(coupon: Coupon): Promise<Coupon> {
  const db = await getDb();
  await db.execute({
    sql: `
      INSERT INTO coupons (id, code, type, value, min_subtotal, description, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      coupon.id,
      coupon.code.toUpperCase(),
      coupon.type,
      coupon.value,
      coupon.minSubtotal,
      coupon.description,
      coupon.active ? 1 : 0,
      coupon.createdAt,
    ],
  });
  return coupon;
}

export async function setCouponActive(id: string, active: boolean): Promise<Coupon | null> {
  const db = await getDb();
  const res = await db.execute({
    sql: "UPDATE coupons SET active = ? WHERE id = ?",
    args: [active ? 1 : 0, id],
  });
  if (res.rowsAffected === 0) return null;
  const rowRes = await db.execute({
    sql: "SELECT * FROM coupons WHERE id = ?",
    args: [id],
  });
  const row = rowRes.rows[0];
  return row ? mapCoupon(row) : null;
}

export async function deleteCoupon(id: string): Promise<boolean> {
  const db = await getDb();
  const res = await db.execute({
    sql: "DELETE FROM coupons WHERE id = ?",
    args: [id],
  });
  return res.rowsAffected > 0;
}

// ---------- Users ----------
export async function getUserById(id: string): Promise<User | null> {
  const db = await getDb();
  const res = await db.execute({
    sql: "SELECT * FROM users WHERE id = ? LIMIT 1",
    args: [id],
  });
  const row = res.rows[0];
  return row ? mapUser(row) : null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const db = await getDb();
  const res = await db.execute({
    sql: "SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1",
    args: [email.trim()],
  });
  const row = res.rows[0];
  return row ? mapUser(row) : null;
}

export async function createUser(user: User): Promise<User> {
  const db = await getDb();
  await db.execute({
    sql: `
      INSERT INTO users (
        id, name, email, password_hash, role, phone, saved_address_json, wishlist_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      user.id,
      user.name,
      user.email.toLowerCase(),
      user.passwordHash,
      user.role,
      user.phone ?? null,
      user.savedAddress ? JSON.stringify(user.savedAddress) : null,
      JSON.stringify(user.wishlist),
      user.createdAt,
    ],
  });
  return user;
}

export async function updateUser(user: User): Promise<User> {
  const db = await getDb();
  await db.execute({
    sql: `
      UPDATE users SET name = ?, phone = ?, saved_address_json = ?, wishlist_json = ?
      WHERE id = ?
    `,
    args: [
      user.name,
      user.phone ?? null,
      user.savedAddress ? JSON.stringify(user.savedAddress) : null,
      JSON.stringify(user.wishlist),
      user.id,
    ],
  });
  return user;
}

// ---------- Orders ----------
export async function listOrders(userId?: string): Promise<Order[]> {
  const db = await getDb();
  const res = userId
    ? await db.execute({
        sql: "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC",
        args: [userId],
      })
    : await db.execute("SELECT * FROM orders ORDER BY created_at DESC");
  return res.rows.map(mapOrder);
}

export async function getOrderByIdOrNumber(idOrNum: string): Promise<Order | null> {
  const db = await getDb();
  const res = await db.execute({
    sql: "SELECT * FROM orders WHERE id = ? OR LOWER(order_number) = LOWER(?) LIMIT 1",
    args: [idOrNum, idOrNum],
  });
  const row = res.rows[0];
  return row ? mapOrder(row) : null;
}

export async function createOrderAtomic(
  order: Order,
  stockDecrements: { productId: string; quantity: number }[]
): Promise<Order> {
  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    for (const dec of stockDecrements) {
      const res = await tx.execute({
        sql: "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
        args: [dec.quantity, dec.productId, dec.quantity],
      });
      if (res.rowsAffected === 0) {
        throw new Error(`Insufficient stock for product ${dec.productId}`);
      }
    }

    await tx.execute({
      sql: `
        INSERT INTO orders (
          id, order_number, user_id, items_json, address_json, delivery_method, payment_method,
          payment_status, payment_reference, razorpay_order_id, razorpay_payment_id, coupon_code,
          subtotal, discount, shipping, tax, total, status, email_html, email_status, email_provider_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        order.id,
        order.orderNumber,
        order.userId,
        JSON.stringify(order.items),
        JSON.stringify(order.address),
        order.deliveryMethod,
        order.paymentMethod,
        order.paymentStatus,
        order.paymentReference,
        order.razorpayOrderId ?? null,
        order.razorpayPaymentId ?? null,
        order.couponCode,
        order.subtotal,
        order.discount,
        order.shipping,
        order.tax,
        order.total,
        order.status,
        order.emailHtml,
        order.emailStatus,
        order.emailProviderId ?? null,
        order.createdAt,
      ],
    });

    if (order.userId) {
      const userRes = await tx.execute({
        sql: "SELECT id FROM users WHERE id = ? LIMIT 1",
        args: [order.userId],
      });
      if (userRes.rows[0]) {
        const saved = {
          line1: order.address.line1,
          line2: order.address.line2,
          city: order.address.city,
          state: order.address.state,
          postalCode: order.address.postalCode,
          country: order.address.country,
        };
        await tx.execute({
          sql: "UPDATE users SET phone = COALESCE(NULLIF(phone, ''), ?), saved_address_json = ? WHERE id = ?",
          args: [order.address.phone, JSON.stringify(saved), order.userId],
        });
      }
    }

    await tx.commit();
    return order;
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

export async function updateOrderStatus(
  idOrNum: string,
  status: OrderStatus
): Promise<Order | null> {
  const db = await getDb();
  const res = await db.execute({
    sql: "UPDATE orders SET status = ? WHERE id = ? OR LOWER(order_number) = LOWER(?)",
    args: [status, idOrNum, idOrNum],
  });
  if (res.rowsAffected === 0) return null;
  return getOrderByIdOrNumber(idOrNum);
}

export async function markOrderPaidByRazorpayOrder(
  razorpayOrderId: string,
  razorpayPaymentId: string
): Promise<Order | null> {
  const db = await getDb();
  const res = await db.execute({
    sql: "UPDATE orders SET payment_status = 'paid', razorpay_payment_id = ?, payment_reference = ? WHERE razorpay_order_id = ?",
    args: [razorpayPaymentId, razorpayPaymentId, razorpayOrderId],
  });
  if (res.rowsAffected === 0) return null;
  const rowRes = await db.execute({
    sql: "SELECT * FROM orders WHERE razorpay_order_id = ? LIMIT 1",
    args: [razorpayOrderId],
  });
  const row = rowRes.rows[0];
  return row ? mapOrder(row) : null;
}

export async function updateOrderEmailMeta(
  orderId: string,
  emailStatus: EmailStatus,
  providerId: string | null
): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: "UPDATE orders SET email_status = ?, email_provider_id = ? WHERE id = ?",
    args: [emailStatus, providerId, orderId],
  });
}

export async function userHasPurchasedProduct(
  userId: string,
  productId: string
): Promise<boolean> {
  const orders = await listOrders(userId);
  return orders.some((o) =>
    o.items.some((item: OrderItem) => item.productId === productId)
  );
}
