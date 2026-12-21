import { NextResponse } from "next/server";
import { isEmailConfigured } from "@/lib/mailer";
import { getRazorpayConfig } from "@/lib/razorpay";

export async function GET() {
  const rzp = getRazorpayConfig();
  return NextResponse.json({
    razorpayEnabled: rzp.enabled,
    razorpayKeyId: rzp.enabled ? rzp.keyId : null,
    emailEnabled: isEmailConfigured(),
  });
}
