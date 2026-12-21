"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ChevronRight, Heart, Minus, Plus, ShieldCheck, Truck } from "lucide-react";
import { formatDate, formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import { StarPicker, StarRating } from "@/components/product/StarRating";
import { ProductCard } from "@/components/product/ProductCard";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import type { Product, Review } from "@/lib/types";

const PRODUCT_AURAS: Record<string, string> = {
  "c15-brightening-serum": "radial-gradient(ellipse 90% 80% at 50% 45%, #F9EFE0 0%, #EFE0C6 100%)",
  "ceramide-barrier-cream": "radial-gradient(ellipse 90% 80% at 50% 45%, #F9F7F3 0%, #EAE4DA 100%)",
  "mineral-shield-spf50": "radial-gradient(ellipse 90% 80% at 50% 45%, #F1F5F0 0%, #DAE4D9 100%)",
  "pink-kaolin-reset-mask": "radial-gradient(ellipse 90% 80% at 50% 45%, #F8EEEA 0%, #E7D0C7 100%)",
  "rosehip-recovery-oil": "radial-gradient(ellipse 90% 80% at 50% 45%, #F6F1E6 0%, #E2D9C2 100%)",
  "chamomile-hydro-mist": "radial-gradient(ellipse 90% 80% at 50% 45%, #F3F5F2 0%, #E1E5DC 100%)",
  "cloud-oat-gel-cleanser": "radial-gradient(ellipse 90% 80% at 50% 45%, #F7F5F0 0%, #E8E2D7 100%)",
  "peptide-lip-eye-balm": "radial-gradient(ellipse 90% 80% at 50% 45%, #F8F3EC 0%, #E8DCCB 100%)",
};

export function ProductDetailClient({
  product,
  initialReviews,
  relatedProducts,
}: {
  product: Product;
  initialReviews: Review[];
  relatedProducts: Product[];
}) {
  const { addToCart, isWishlisted, toggleWishlist, showToast, user } = useStore();
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [openTab, setOpenTab] = useState<"how" | "ingredients">("how");

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [ratingAvg, setRatingAvg] = useState(product.rating);
  const [reviewCount, setReviewCount] = useState(product.reviewCount);
  const [authorName, setAuthorName] = useState(user?.name || "");
  const [skinType, setSkinType] = useState("Combination");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const activeSize = product.sizes[selectedSizeIdx] || {
    label: product.size,
    price: product.price,
  };
  const saved = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 10;

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReviewError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          authorName: authorName.trim() || user?.name || "",
          skinType,
          rating: reviewRating,
          title: reviewTitle.trim(),
          comment: reviewComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error || "Could not submit review.");
        return;
      }
      setReviews((prev) => [data.review, ...prev]);
      setRatingAvg(data.rating);
      setReviewCount(data.reviewCount);
      setReviewTitle("");
      setReviewComment("");
      setReviewRating(5);
      showToast("Thanks for sharing your review.", "sage");
    } catch {
      setReviewError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-1.5 text-sm text-ink-muted">
        <Link href="/shop" className="hover:text-ink">
          Shop
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-ink-subtle" />
        <Link
          href={`/shop?category=${product.category}`}
          className="hover:text-ink"
        >
          {product.categoryLabel}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-ink-subtle" />
        <span className="truncate text-ink">{product.name}</span>
      </nav>

      {/* Main split */}
      <div className="grid gap-8 md:grid-cols-12 md:gap-10 lg:gap-14">
        {/* Gallery with tonal aura frame */}
        <div className="md:col-span-6 lg:col-span-7">
          <div
            className="relative aspect-square overflow-hidden rounded-[32px] border border-black/[0.04] shadow-[0_28px_60px_-28px_rgba(20,20,19,0.18)]"
            style={{
              background:
                PRODUCT_AURAS[product.slug] ||
                "radial-gradient(ellipse 90% 80% at 50% 45%, #F7F5F0 0%, #E8E2D7 100%)",
            }}
          >
            <Image
              src={product.images[selectedImage] || product.images[0] || "/images/serum.jpg"}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="animate-image-fade object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="mt-4 flex gap-3">
              {product.images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setSelectedImage(i)}
                  aria-label={`View image ${i + 1}`}
                  className={`btn-press relative h-20 w-20 overflow-hidden rounded-xl border-2 bg-surface ${
                    selectedImage === i ? "border-ink" : "border-transparent hover:border-border"
                  }`}
                >
                  <Image src={img} alt="" fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Buy box */}
        <div className="md:col-span-6 lg:col-span-5">
          <div className="flex items-center gap-3">
            <StarRating rating={ratingAvg} count={reviewCount} />
            <span className="text-border">·</span>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                outOfStock
                  ? "text-danger"
                  : lowStock
                  ? "text-[#8a5b14]"
                  : "text-sage"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  outOfStock
                    ? "bg-danger"
                    : lowStock
                    ? "bg-[#b07a24]"
                    : "bg-sage"
                }`}
              />
              {outOfStock
                ? "Out of stock"
                : lowStock
                ? `Low stock (${product.stock} left)`
                : "In stock"}
            </span>
          </div>

          <h1 className="mt-4 text-[clamp(1.85rem,3vw,2.4rem)] font-medium leading-[1.12] tracking-[-0.025em] text-ink">
            {product.name}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
            {product.shortTagline}
          </p>

          <div className="mt-5 flex items-baseline gap-2.5 tabular-nums">
            <span className="text-2xl font-medium text-ink">
              {formatINR(activeSize.price)}
            </span>
            {product.compareAtPrice &&
              activeSize.label === product.size &&
              product.compareAtPrice > activeSize.price && (
                <span className="text-base text-ink-subtle line-through">
                  {formatINR(product.compareAtPrice)}
                </span>
              )}
            <span className="text-xs text-ink-subtle">Incl. of GST</span>
          </div>

          {/* Size selector */}
          <div className="mt-7">
            <p className="text-sm font-medium text-ink">Size</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {product.sizes.map((size, idx) => (
                <button
                  key={size.label}
                  type="button"
                  onClick={() => setSelectedSizeIdx(idx)}
                  className={`btn-press rounded-full border px-4 py-2 text-sm font-medium ${
                    selectedSizeIdx === idx
                      ? "border-ink bg-ink text-white"
                      : "border-border bg-white text-ink hover:border-ink/40"
                  }`}
                >
                  {size.label} · {formatINR(size.price)}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity + Add to bag + Wishlist */}
          <div className="mt-7 flex items-center gap-3">
            <div className="inline-flex h-12 items-center rounded-full border border-border bg-white px-1">
              <button
                type="button"
                disabled={quantity <= 1 || outOfStock}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="btn-press flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:text-ink disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-8 text-center text-sm font-medium text-ink tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                disabled={quantity >= product.stock || outOfStock}
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                aria-label="Increase quantity"
                className="btn-press flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:text-ink disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() =>
                addToCart(
                  {
                    productId: product.id,
                    slug: product.slug,
                    name: product.name,
                    size: activeSize.label,
                    price: activeSize.price,
                    image: product.images[0] || "/images/serum.jpg",
                    maxStock: product.stock,
                  },
                  quantity
                )
              }
              className="btn-press flex h-12 flex-1 items-center justify-center rounded-full bg-ink px-6 text-[15px] font-medium text-white hover:bg-[#2a2a28] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {outOfStock ? "Out of stock" : `Add to bag · ${formatINR(activeSize.price * quantity)}`}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.name)}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              className="btn-press flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-white text-ink hover:border-ink"
            >
              <Heart className={`h-5 w-5 ${saved ? "fill-ink text-ink" : ""}`} strokeWidth={1.6} />
            </button>
          </div>

          <p className="mt-6 text-[15px] leading-relaxed text-ink-muted">
            {product.description}
          </p>

          {/* Key actives & skin types */}
          <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-border bg-surface/60 p-4 text-sm">
            <div>
              <p className="text-xs text-ink-subtle">Key actives</p>
              <ul className="mt-1.5 space-y-1 text-ink">
                {product.keyActives.map((active) => (
                  <li key={active}>{active}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs text-ink-subtle">Best for</p>
              <p className="mt-1.5 text-ink">{product.skinTypes.join(", ")}</p>
            </div>
          </div>

          {/* Info tabs */}
          <div className="mt-7 border-t border-border">
            <div className="flex gap-6 border-b border-border">
              <button
                type="button"
                onClick={() => setOpenTab("how")}
                className={`py-3 text-sm font-medium transition-colors ${
                  openTab === "how"
                    ? "border-b-2 border-ink text-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                How to use
              </button>
              <button
                type="button"
                onClick={() => setOpenTab("ingredients")}
                className={`py-3 text-sm font-medium transition-colors ${
                  openTab === "ingredients"
                    ? "border-b-2 border-ink text-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                Full ingredients
              </button>
            </div>
            <p className="pt-4 text-sm leading-relaxed text-ink-muted">
              {openTab === "how" ? product.howToUse : product.ingredients}
            </p>
          </div>

          <div className="mt-7 space-y-2.5 border-t border-border pt-6 text-sm text-ink-muted">
            <p className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 text-ink-subtle" strokeWidth={1.6} />
              Free standard shipping over ₹1,499 · Dispatches within 24 hours
            </p>
            <p className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-ink-subtle" strokeWidth={1.6} />
              Fragrance-free, dermatologist tested, 30-day return window
            </p>
          </div>
        </div>
      </div>

      {/* Reviews section */}
      <section className="mt-20 border-t border-border pt-16" id="reviews">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-2xl font-medium tracking-[-0.02em] text-ink">
              Customer reviews
            </h2>
            <p
              className="mt-0.5 text-sm italic text-ink-muted"
              style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
            >
              Real skin notes from daily use
            </p>
            <div className="mt-3 flex items-center gap-3">
              <span className="text-4xl font-medium tracking-[-0.03em] text-ink tabular-nums">
                {ratingAvg > 0 ? ratingAvg.toFixed(1) : "—"}
              </span>
              <div>
                <StarRating rating={ratingAvg} size={15} />
                <p className="mt-0.5 text-xs text-ink-muted">
                  Based on {reviewCount} review{reviewCount === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="mt-8 space-y-4 rounded-2xl border border-border bg-white p-6"
            >
              <h3 className="text-base font-medium text-ink">Write a review</h3>
              <div>
                <span className="block text-xs font-medium text-ink-muted">Rating</span>
                <div className="mt-1">
                  <StarPicker value={reviewRating} onChange={setReviewRating} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="rev-name" className="block text-xs font-medium text-ink-muted">
                    Your name
                  </label>
                  <input
                    id="rev-name"
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g. Rohan K."
                    className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="rev-skin" className="block text-xs font-medium text-ink-muted">
                    Skin type
                  </label>
                  <select
                    id="rev-skin"
                    value={skinType}
                    onChange={(e) => setSkinType(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
                  >
                    <option>Combination</option>
                    <option>Dry</option>
                    <option>Oily</option>
                    <option>Sensitive</option>
                    <option>Normal</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="rev-title" className="block text-xs font-medium text-ink-muted">
                  Short headline
                </label>
                <input
                  id="rev-title"
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="How does it feel on your skin?"
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="rev-body" className="block text-xs font-medium text-ink-muted">
                  Your review
                </label>
                <textarea
                  id="rev-body"
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share texture, scent, and results over time."
                  className="mt-1 w-full rounded-xl border border-border bg-bg p-3 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
              {reviewError && (
                <p className="text-xs text-danger">{reviewError}</p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="btn-press inline-flex h-10 items-center justify-center rounded-full bg-ink px-5 text-sm font-medium text-white hover:bg-[#2a2a28] disabled:opacity-50"
              >
                {submitting ? "Posting…" : "Post review"}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7">
            {reviews.length === 0 ? (
              <p className="rounded-2xl border border-border bg-white p-8 text-sm text-ink-muted">
                No reviews yet. Be the first to share how this formula works for you.
              </p>
            ) : (
              <ul className="space-y-4">
                {reviews.map((rev) => (
                  <li key={rev.id}>
                    <SpotlightCard
                      spotlightColor="rgba(181, 120, 53, 0.10)"
                      className="rounded-[24px] border border-border bg-white p-6 transition-[border-color,box-shadow] duration-250 hover:border-ink/20 hover:shadow-[0_14px_32px_-16px_rgba(20,20,19,0.1)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StarRating rating={rev.rating} size={13} />
                        <span className="text-xs text-ink-subtle">
                          {formatDate(rev.createdAt)}
                        </span>
                      </div>
                      <h4 className="mt-2.5 text-[15px] font-medium text-ink">{rev.title}</h4>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                        {rev.comment}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                        <span className="font-medium text-ink">{rev.authorName}</span>
                        <span>· {rev.skinType} skin</span>
                        {rev.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-2 py-0.5 text-[11px] font-medium text-sage">
                            <Check className="h-3 w-3" />
                            Verified buyer
                          </span>
                        )}
                      </div>
                    </SpotlightCard>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Related products */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 border-t border-border pt-16">
          <h2 className="text-2xl font-medium tracking-[-0.02em] text-ink">
            Pairs well with
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
