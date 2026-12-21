import type { MetadataRoute } from "next";
import { listProducts } from "@/lib/db";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://kora-skin-gamma.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  let productEntries: MetadataRoute.Sitemap = [];

  try {
    const products = await listProducts();
    productEntries = products.map((p) => ({
      url: `${SITE_URL}/products/${p.slug}`,
      lastModified: new Date(p.createdAt || now),
      changeFrequency: "weekly",
      priority: 0.8,
    }));
  } catch {
    // Allow build to continue if DB is unreachable
  }

  return [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${SITE_URL}/shop`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...productEntries,
  ];
}
