import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createCoupon, getCouponByCode, listCoupons, makeId } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  return NextResponse.json({ coupons: await listCoupons() });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const body = await req.json();
  const code = String(body.code || "").trim().toUpperCase();
  const type = body.type === "fixed" || body.type === "shipping" ? body.type : "percent";
  const value = type === "shipping" ? 0 : Math.max(1, Number(body.value || 10));
  const minSubtotal = Math.max(0, Number(body.minSubtotal || 0));

  if (!code || code.length < 3) {
    return NextResponse.json({ error: "Code must be at least 3 characters." }, { status: 400 });
  }
  if (await getCouponByCode(code)) {
    return NextResponse.json({ error: "That code already exists." }, { status: 409 });
  }

  const description =
    String(body.description || "").trim() ||
    (type === "percent"
      ? `${value}% off${minSubtotal > 0 ? ` orders ₹${minSubtotal}+` : ""}`
      : type === "fixed"
      ? `₹${value} off${minSubtotal > 0 ? ` orders ₹${minSubtotal}+` : ""}`
      : "Free standard shipping");

  const coupon = await createCoupon({
    id: makeId("cpn"),
    code,
    type,
    value,
    minSubtotal,
    description,
    active: true,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ coupon }, { status: 201 });
}
