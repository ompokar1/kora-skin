import { NextRequest, NextResponse } from "next/server";
import { getCouponByCode } from "@/lib/db";
import { calculateTotals } from "@/lib/format";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const code = String(body.code || "").trim().toUpperCase();
  const subtotal = Math.max(0, Number(body.subtotal || 0));
  const deliveryMethod = body.deliveryMethod === "express" ? "express" : "standard";

  if (!code) {
    return NextResponse.json({ error: "Enter a discount code." }, { status: 400 });
  }
  const coupon = await getCouponByCode(code);
  if (!coupon) {
    return NextResponse.json(
      { error: "That code wasn't found. Try KORA10, GLOW250, or FREESHIP." },
      { status: 404 }
    );
  }
  const breakdown = calculateTotals({ subtotal, deliveryMethod, coupon });
  if (breakdown.couponError) {
    return NextResponse.json({ error: breakdown.couponError }, { status: 400 });
  }
  return NextResponse.json({ coupon, breakdown });
}
