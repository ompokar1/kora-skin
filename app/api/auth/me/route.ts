import { NextRequest, NextResponse } from "next/server";
import { getSession, toPublicUser } from "@/lib/auth";
import { getUserById, updateUser } from "@/lib/db";

export async function GET() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
  const session = await getSession();
  if (!session) return NextResponse.json({ user: null, googleEnabled });
  const user = await getUserById(session.userId);
  return NextResponse.json({
    user: user ? toPublicUser(user) : null,
    googleEnabled,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const user = await getUserById(session.userId);
  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
  const body = await req.json();
  if (body.name !== undefined) user.name = String(body.name).trim() || user.name;
  if (body.phone !== undefined) user.phone = String(body.phone).trim();
  if (body.savedAddress) {
    user.savedAddress = {
      line1: String(body.savedAddress.line1 || "").trim(),
      line2: String(body.savedAddress.line2 || "").trim(),
      city: String(body.savedAddress.city || "").trim(),
      state: String(body.savedAddress.state || "").trim(),
      postalCode: String(body.savedAddress.postalCode || "").trim(),
      country: String(body.savedAddress.country || "India").trim(),
    };
  }
  await updateUser(user);
  return NextResponse.json({ user: toPublicUser(user) });
}
