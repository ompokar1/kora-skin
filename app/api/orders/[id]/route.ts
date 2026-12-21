import { NextRequest, NextResponse } from "next/server";
import { getSession, verifyOrderViewToken } from "@/lib/auth";
import { getOrderByIdOrNumber, updateOrderStatus } from "@/lib/db";
import type { OrderStatus } from "@/lib/types";

const ALLOWED_STATUSES: OrderStatus[] = [
  "Pending",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await getOrderByIdOrNumber(id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const session = await getSession();
  const token = req.nextUrl.searchParams.get("token");
  const isAdmin = session?.role === "admin";
  const isOwner = Boolean(session && order.userId && order.userId === session.userId);
  const hasValidToken = verifyOrderViewToken(token, order.id, order.orderNumber);

  if (!isAdmin && !isOwner && !hasValidToken) {
    return NextResponse.json(
      { error: "Sign in or use your order confirmation link to view this order." },
      { status: 403 }
    );
  }

  return NextResponse.json({ order });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { id } = await context.params;
  const body = await req.json();
  const status = String(body.status || "") as OrderStatus;
  if (!ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
  }
  const order = await updateOrderStatus(id, status);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  return NextResponse.json({ order });
}
