import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  createProduct,
  getProductByIdOrSlug,
  listProducts,
  makeId,
  slugify,
} from "@/lib/db";
import type { CategorySlug, Product } from "@/lib/types";

const CATEGORY_LABELS: Record<CategorySlug, string> = {
  cleansers: "Cleansers",
  serums: "Serums & oils",
  moisturizers: "Moisturizers",
  "sun-care": "Sun care",
  "mists-toners": "Mists",
  masks: "Masks",
  wellness: "Balms & care",
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const items = await listProducts({
    q: (searchParams.get("q") || "").trim(),
    category: (searchParams.get("category") || "all").toLowerCase(),
    sort: searchParams.get("sort") || "featured",
    featured: searchParams.get("featured") === "true",
    inStockOnly: searchParams.get("inStock") === "true",
    minPrice: Number(searchParams.get("minPrice") || 0),
    maxPrice: Number(searchParams.get("maxPrice") || 0),
  });
  return NextResponse.json({ products: items, total: items.length });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await req.json();
  const name = String(body.name || "").trim();
  const category = String(body.category || "serums") as CategorySlug;
  const price = Number(body.price);
  const stock = Number(body.stock ?? 0);
  const size = String(body.size || "50 ml").trim();

  if (!name || !Number.isFinite(price) || price <= 0) {
    return NextResponse.json(
      { error: "Product name and a positive price are required." },
      { status: 400 }
    );
  }

  const baseSlug = slugify(name);
  let slug = baseSlug;
  let n = 2;
  while (await getProductByIdOrSlug(slug)) {
    slug = `${baseSlug}-${n++}`;
  }

  const product: Product = {
    id: makeId("prod"),
    slug,
    name,
    shortTagline: String(body.shortTagline || "Gentle daily skincare essential").trim(),
    category: category in CATEGORY_LABELS ? category : "serums",
    categoryLabel: CATEGORY_LABELS[category] || "Serums & oils",
    price: Math.round(price),
    compareAtPrice: body.compareAtPrice ? Math.round(Number(body.compareAtPrice)) : undefined,
    size,
    sizes:
      Array.isArray(body.sizes) && body.sizes.length > 0
        ? body.sizes
        : [{ label: size, price: Math.round(price) }],
    stock: Math.max(0, Math.round(stock)),
    featured: Boolean(body.featured),
    skinTypes:
      typeof body.skinTypes === "string"
        ? body.skinTypes.split(",").map((s: string) => s.trim()).filter(Boolean)
        : Array.isArray(body.skinTypes)
        ? body.skinTypes
        : ["All skin types"],
    keyActives:
      typeof body.keyActives === "string"
        ? body.keyActives.split(",").map((s: string) => s.trim()).filter(Boolean)
        : Array.isArray(body.keyActives)
        ? body.keyActives
        : [],
    ingredients: String(body.ingredients || "Full INCI list available on carton.").trim(),
    howToUse: String(body.howToUse || "Apply gently to clean skin daily.").trim(),
    description: String(
      body.description || "Small-batch botanical formulation made in Bengaluru."
    ).trim(),
    images:
      Array.isArray(body.images) && body.images.length > 0
        ? body.images
        : [String(body.image || "/images/serum.jpg")],
    rating: 0,
    reviewCount: 0,
    createdAt: new Date().toISOString(),
  };

  await createProduct(product);
  revalidatePath("/");
  revalidatePath(`/products/${product.slug}`);
  return NextResponse.json({ product }, { status: 201 });
}
