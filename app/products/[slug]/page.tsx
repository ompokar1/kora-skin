import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductByIdOrSlug, listProducts, listReviews } from "@/lib/db";
import { formatINR } from "@/lib/format";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductByIdOrSlug(slug);
  if (!product) return { title: "Product not found" };

  const primaryImage = product.images[0] || "/images/hero-c15-3d.jpg";
  const desc = `${product.shortTagline} — ${formatINR(product.price)} (${product.size}). ${product.description.slice(0, 110)}`;
  return {
    title: product.name,
    description: desc,
    openGraph: {
      title: `${product.name} | Kora Skin`,
      description: desc,
      images: [{ url: primaryImage, alt: product.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | Kora Skin`,
      description: desc,
      images: [primaryImage],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductByIdOrSlug(slug);
  if (!product) notFound();

  const [reviews, allProducts] = await Promise.all([
    listReviews(product.id),
    listProducts(),
  ]);
  const relatedProducts = allProducts
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  return (
    <ProductDetailClient
      product={product}
      initialReviews={reviews}
      relatedProducts={relatedProducts}
    />
  );
}
