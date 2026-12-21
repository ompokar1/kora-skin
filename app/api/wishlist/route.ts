import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserById, updateUser } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ wishlist: [] });
  const user = await getUserById(session.userId);
  return NextResponse.json({ wishlist: user?.wishlist || [] });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to sync wishlist." }, { status: 401 });
  }
  const body = await req.json();
  const productId = String(body.productId || "").trim();
  if (!productId) {
    return NextResponse.json({ error: "Product ID required." }, { status: 400 });
  }
  const user = await getUserById(session.userId);
  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
  const exists = user.wishlist.includes(productId);
  user.wishlist = exists
    ? user.wishlist.filter((id) => id !== productId)
    : [...user.wishlist, productId];
  await updateUser(user);
  return NextResponse.json({ wishlist: user.wishlist, saved: !exists });
}
