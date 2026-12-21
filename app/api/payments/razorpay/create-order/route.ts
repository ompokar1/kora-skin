import { NextRequest, NextResponse } from "next/server";
import { generateOrderNumber, getCouponByCode, getProductByIdOrSlug } from "@/lib/db";
import { calculateTotals } from "@/lib/format";
import { createRazorpayOrder, getRazorpayConfig } from "@/lib/razorpay";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) {
    return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });
  }

  let subtotal = 0;
  for (const item of rawItems) {
    const product = await getProductByIdOrSlug(String(item.productId || ""));
    if (!product) {
      return NextResponse.json(
        { error: "One of the items in your bag is no longer available." },
        { status: 400 }
      );
    }
    const qty = Math.max(1, Math.round(Number(item.quantity || 1)));
    if (product.stock < qty) {
      return NextResponse.json(
        { error: `Only ${product.stock} left of ${product.name}.` },
        { status: 400 }
      );
    }
    const matchedSize =
      product.sizes.find((s) => s.label === item.size) || {
        label: product.size,
        price: product.price,
      };
    subtotal += matchedSize.price * qty;
  }

  const couponCode = body.couponCode ? String(body.couponCode).trim().toUpperCase() : "";
  const coupon = couponCode ? await getCouponByCode(couponCode) : null;
  const deliveryMethod = body.deliveryMethod === "express" ? "express" : "standard";
  const totals = calculateTotals({ subtotal, deliveryMethod, coupon });

  if (coupon && totals.couponError) {
    return NextResponse.json({ error: totals.couponError }, { status: 400 });
  }

  const rzp = getRazorpayConfig();
  if (!rzp.enabled) {
    return NextResponse.json({
      mode: "demo",
      amount: totals.total,
      currency: "INR",
    });
  }

  try {
    const receipt = await generateOrderNumber();
    const razorpayOrder = await createRazorpayOrder({
      amountInINR: totals.total,
      receipt,
      notes: { couponCode: coupon?.code || "" },
    });
    return NextResponse.json({
      mode: "live",
      keyId: rzp.keyId,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      receipt,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not initialize Razorpay." },
      { status: 502 }
    );
  }
}
