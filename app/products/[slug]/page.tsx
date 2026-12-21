import { notFound } from "next/navigation";
import { getProductByIdOrSlug, listProducts, listReviews } from "@/lib/db";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProductByIdOrSlug(slug);
  if (!product) notFound();

  const reviews = listReviews(product.id);
  const relatedProducts = listProducts()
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
