import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { deleteCoupon, setCouponActive } from "@/lib/db";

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
  const coupon = await setCouponActive(id, Boolean(body.active));
  if (!coupon) {
    return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  }
  return NextResponse.json({ coupon });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { id } = await context.params;
  await deleteCoupon(id);
  return NextResponse.json({ ok: true });
}
