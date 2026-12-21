import { NextRequest, NextResponse } from "next/server";
import { verifyRazorpayPaymentSignature } from "@/lib/razorpay";
import { createOrderViewToken, getSession } from "@/lib/auth";
import {
  createOrderAtomic,
  generateOrderNumber,
  getCouponByCode,
  getProductByIdOrSlug,
  makeId,
  updateOrderEmailMeta,
} from "@/lib/db";
import { buildOrderConfirmationEmail } from "@/lib/email-template";
import { calculateTotals } from "@/lib/format";
import { sendOrderEmail } from "@/lib/mailer";
import type { Order, OrderItem, ShippingAddress } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const razorpayOrderId = String(body.razorpay_order_id || "").trim();
  const razorpayPaymentId = String(body.razorpay_payment_id || "").trim();
  const razorpaySignature = String(body.razorpay_signature || "").trim();

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return NextResponse.json(
      { error: "Missing Razorpay payment verification fields." },
      { status: 400 }
    );
  }

  const valid = verifyRazorpayPaymentSignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });

  if (!valid) {
    return NextResponse.json(
      { error: "Payment signature verification failed." },
      { status: 400 }
    );
  }

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) {
    return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });
  }

  const addr: ShippingAddress = {
    fullName: String(body.address?.fullName || "").trim(),
    email: String(body.address?.email || "").trim(),
    phone: String(body.address?.phone || "").trim(),
    line1: String(body.address?.line1 || "").trim(),
    line2: String(body.address?.line2 || "").trim(),
    city: String(body.address?.city || "").trim(),
    state: String(body.address?.state || "").trim(),
    postalCode: String(body.address?.postalCode || "").trim(),
    country: String(body.address?.country || "India").trim(),
  };

  const verifiedItems: OrderItem[] = [];
  let subtotal = 0;
  for (const item of rawItems) {
    const product = await getProductByIdOrSlug(String(item.productId || ""));
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 400 });
    }
    const qty = Math.max(1, Math.round(Number(item.quantity || 1)));
    const matchedSize =
      product.sizes.find((s) => s.label === item.size) || {
        label: product.size,
        price: product.price,
      };
    subtotal += matchedSize.price * qty;
    verifiedItems.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      size: matchedSize.label,
      price: matchedSize.price,
      quantity: qty,
      image: product.images[0] || "/images/serum.jpg",
    });
  }

  const couponCode = body.couponCode ? String(body.couponCode).trim().toUpperCase() : "";
  const coupon = couponCode ? await getCouponByCode(couponCode) : null;
  const deliveryMethod = body.deliveryMethod === "express" ? "express" : "standard";
  const breakdown = calculateTotals({ subtotal, deliveryMethod, coupon });

  const session = await getSession();
  const baseOrder: Omit<Order, "emailHtml" | "emailStatus" | "emailProviderId"> = {
    id: makeId("ord"),
    orderNumber: await generateOrderNumber(),
    userId: session?.userId || null,
    items: verifiedItems,
    address: addr,
    deliveryMethod,
    paymentMethod: body.paymentMethod === "card" ? "card" : "upi",
    paymentStatus: "paid",
    paymentReference: razorpayPaymentId,
    razorpayOrderId,
    razorpayPaymentId,
    couponCode: coupon ? coupon.code : null,
    subtotal: breakdown.subtotal,
    discount: breakdown.discount,
    shipping: breakdown.shipping,
    tax: breakdown.tax,
    total: breakdown.total,
    status: "Pending",
    createdAt: new Date().toISOString(),
  };

  const emailHtml = buildOrderConfirmationEmail(baseOrder);
  const order: Order = {
    ...baseOrder,
    emailHtml,
    emailStatus: "demo_preview",
    emailProviderId: null,
  };

  try {
    await createOrderAtomic(
      order,
      verifiedItems.map((i) => ({ productId: i.productId, quantity: i.quantity }))
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not record order." },
      { status: 409 }
    );
  }

  const emailResult = await sendOrderEmail({
    to: addr.email,
    subject: `Order confirmed — ${order.orderNumber} | Kora Skin`,
    html: emailHtml,
  });
  order.emailStatus = emailResult.status;
  order.emailProviderId = emailResult.providerId;
  await updateOrderEmailMeta(order.id, emailResult.status, emailResult.providerId);

  const viewToken = createOrderViewToken(order.id, order.orderNumber);
  return NextResponse.json({ order, viewToken }, { status: 201 });
}
