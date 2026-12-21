import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie, toPublicUser, verifyPassword } from "@/lib/auth";
import { getUserByEmail } from "@/lib/db";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const user = await getUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json(
      { error: "Incorrect email or password." },
      { status: 401 }
    );
  }
  await setSessionCookie(user);
  return NextResponse.json({ user: toPublicUser(user) });
}
