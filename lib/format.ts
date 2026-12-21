import type { Coupon } from "./types";

export const FREE_SHIPPING_THRESHOLD = 1499;
export const STANDARD_SHIPPING_FEE = 99;
export const EXPRESS_SHIPPING_FEE = 199;
export const GST_RATE = 0.12; // 12% GST included/displayed clearly

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export interface TotalsBreakdown {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  couponError?: string;
}

export function calculateTotals(params: {
  subtotal: number;
  deliveryMethod?: "standard" | "express";
  coupon?: Coupon | null;
}): TotalsBreakdown {
  const { subtotal, deliveryMethod = "standard", coupon } = params;
  let discount = 0;
  let freeShipByCoupon = false;
  let couponError: string | undefined;

  if (coupon) {
    if (!coupon.active) {
      couponError = "This code is no longer active.";
    } else if (subtotal < coupon.minSubtotal) {
      couponError = `Add ${formatINR(coupon.minSubtotal - subtotal)} more to use ${coupon.code}.`;
    } else if (coupon.type === "percent") {
      discount = Math.round((subtotal * coupon.value) / 100);
    } else if (coupon.type === "fixed") {
      discount = Math.min(coupon.value, subtotal);
    } else if (coupon.type === "shipping") {
      freeShipByCoupon = true;
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const qualifiesForFreeStandard =
    discountedSubtotal >= FREE_SHIPPING_THRESHOLD || freeShipByCoupon || subtotal === 0;

  let shipping = 0;
  if (subtotal > 0) {
    if (deliveryMethod === "express") {
      shipping = freeShipByCoupon ? 99 : EXPRESS_SHIPPING_FEE;
    } else {
      shipping = qualifiesForFreeStandard ? 0 : STANDARD_SHIPPING_FEE;
    }
  }

  // Transparent tax calculation shown at checkout (inclusive-style summary)
  const tax = Math.round(discountedSubtotal - discountedSubtotal / (1 + GST_RATE));
  const total = Math.max(0, discountedSubtotal + shipping);

  return { subtotal, discount, shipping, tax, total, couponError };
}

export const CATEGORIES = [
  { slug: "all", label: "All essentials" },
  { slug: "cleansers", label: "Cleansers" },
  { slug: "serums", label: "Serums & oils" },
  { slug: "moisturizers", label: "Moisturizers" },
  { slug: "sun-care", label: "Sun care" },
  { slug: "mists-toners", label: "Mists" },
  { slug: "masks", label: "Masks" },
  { slug: "wellness", label: "Balms & care" },
] as const;

export const ORDER_STATUS_STEPS = [
  "Pending",
  "Packed",
  "Shipped",
  "Delivered",
] as const;
