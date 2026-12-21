import { notFound } from "next/navigation";
import { getProductByIdOrSlug, listProducts, listReviews } from "@/lib/db";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export const revalidate = 60;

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
