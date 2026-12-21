import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  addReview,
  getProductByIdOrSlug,
  listReviews,
  makeId,
  userHasPurchasedProduct,
} from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get("productId") || undefined;
  return NextResponse.json({ reviews: await listReviews(productId) });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const productId = String(body.productId || "").trim();
  const authorName = String(body.authorName || "").trim();
  const skinType = String(body.skinType || "Normal").trim();
  const title = String(body.title || "").trim();
  const comment = String(body.comment || "").trim();
  const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating || 5))));

  if (!productId || !authorName || !title || !comment) {
    return NextResponse.json(
      { error: "Please fill in your name, headline, and review." },
      { status: 400 }
    );
  }

  const product = await getProductByIdOrSlug(productId);
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const session = await getSession();
  const verifiedPurchase = Boolean(
    session && (await userHasPurchasedProduct(session.userId, product.id))
  );

  const review = {
    id: makeId("rev"),
    productId: product.id,
    authorName,
    skinType,
    rating,
    title,
    comment,
    verifiedPurchase,
    createdAt: new Date().toISOString(),
  };

  const stats = await addReview(review);
  revalidatePath("/");
  revalidatePath(`/products/${product.slug}`);
  return NextResponse.json(
    { review, rating: stats.rating, reviewCount: stats.reviewCount },
    { status: 201 }
  );
}
