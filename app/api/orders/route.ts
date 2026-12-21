import { NextRequest, NextResponse } from "next/server";
import { createOrderViewToken, getSession } from "@/lib/auth";
import {
  createOrderAtomic,
  generateOrderNumber,
  getCouponByCode,
  getProductByIdOrSlug,
  listOrders,
  makeId,
  updateOrderEmailMeta,
} from "@/lib/db";
import { buildOrderConfirmationEmail } from "@/lib/email-template";
import { calculateTotals } from "@/lib/format";
import { sendOrderEmail } from "@/lib/mailer";
import type { Order, OrderItem, PaymentMethod, ShippingAddress } from "@/lib/types";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to view orders." }, { status: 401 });
  }
  const orders =
    session.role === "admin" ? await listOrders() : await listOrders(session.userId);
  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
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

  if (
    !addr.fullName ||
    !addr.email ||
    !addr.phone ||
    !addr.line1 ||
    !addr.city ||
    !addr.state ||
    !addr.postalCode
  ) {
    return NextResponse.json(
      { error: "Please complete all required shipping fields." },
      { status: 400 }
    );
  }

  const verifiedItems: OrderItem[] = [];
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

  const couponCodeRaw = body.couponCode ? String(body.couponCode).trim().toUpperCase() : "";
  const coupon = couponCodeRaw ? await getCouponByCode(couponCodeRaw) : null;
  const deliveryMethod = body.deliveryMethod === "express" ? "express" : "standard";
  const paymentMethod: PaymentMethod =
    body.paymentMethod === "card" || body.paymentMethod === "cod"
      ? body.paymentMethod
      : "upi";

  const breakdown = calculateTotals({ subtotal, deliveryMethod, coupon });
  if (coupon && breakdown.couponError) {
    return NextResponse.json({ error: breakdown.couponError }, { status: 400 });
  }

  const session = await getSession();
  const paymentPrefix =
    paymentMethod === "upi" ? "UPI" : paymentMethod === "card" ? "CRD" : "COD";
  const paymentReference = `pay_demo_${paymentPrefix}${Math.floor(10000 + Math.random() * 89999)}`;

  const baseOrder: Omit<Order, "emailHtml" | "emailStatus" | "emailProviderId"> = {
    id: makeId("ord"),
    orderNumber: await generateOrderNumber(),
    userId: session?.userId || null,
    items: verifiedItems,
    address: addr,
    deliveryMethod,
    paymentMethod,
    paymentStatus: paymentMethod === "cod" ? "cod_pending" : "demo_paid",
    paymentReference,
    razorpayOrderId: null,
    razorpayPaymentId: null,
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
      { error: err instanceof Error ? err.message : "Insufficient stock." },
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
