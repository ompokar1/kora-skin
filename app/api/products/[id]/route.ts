import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  deleteProduct,
  getProductByIdOrSlug,
  listReviews,
  updateProduct,
} from "@/lib/db";
import type { CategorySlug } from "@/lib/types";

const CATEGORY_LABELS: Record<CategorySlug, string> = {
  cleansers: "Cleansers",
  serums: "Serums & oils",
  moisturizers: "Moisturizers",
  "sun-care": "Sun care",
  "mists-toners": "Mists",
  masks: "Masks",
  wellness: "Balms & care",
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const product = await getProductByIdOrSlug(id);
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  return NextResponse.json({ product, reviews: await listReviews(product.id) });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { id } = await context.params;
  const existing = await getProductByIdOrSlug(id);
  if (!existing) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  const body = await req.json();
  const nextCategory = (body.category || existing.category) as CategorySlug;
  const nextPrice =
    body.price !== undefined ? Math.max(1, Math.round(Number(body.price))) : existing.price;

  const updated = await updateProduct({
    ...existing,
    name: body.name !== undefined ? String(body.name).trim() : existing.name,
    shortTagline:
      body.shortTagline !== undefined ? String(body.shortTagline).trim() : existing.shortTagline,
    category: nextCategory in CATEGORY_LABELS ? nextCategory : existing.category,
    categoryLabel: CATEGORY_LABELS[nextCategory] || existing.categoryLabel,
    price: nextPrice,
    compareAtPrice:
      body.compareAtPrice !== undefined
        ? body.compareAtPrice
          ? Math.round(Number(body.compareAtPrice))
          : undefined
        : existing.compareAtPrice,
    stock:
      body.stock !== undefined ? Math.max(0, Math.round(Number(body.stock))) : existing.stock,
    featured: body.featured !== undefined ? Boolean(body.featured) : existing.featured,
    size: body.size !== undefined ? String(body.size).trim() : existing.size,
    sizes:
      existing.sizes.length === 1
        ? [{ label: body.size ? String(body.size).trim() : existing.size, price: nextPrice }]
        : existing.sizes.map((s, i) => (i === 0 ? { ...s, price: nextPrice } : s)),
    description:
      body.description !== undefined ? String(body.description).trim() : existing.description,
    images:
      body.image !== undefined && String(body.image).trim()
        ? [String(body.image).trim(), ...existing.images.slice(1)]
        : existing.images,
  });

  revalidatePath("/");
  revalidatePath(`/products/${updated.slug}`);
  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { id } = await context.params;
  if (!(await deleteProduct(id))) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  revalidatePath("/");
  revalidatePath("/products/[slug]", "page");
  return NextResponse.json({ ok: true });
}
