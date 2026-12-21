import { NextRequest, NextResponse } from "next/server";
import { hashPassword, setSessionCookie, toPublicUser } from "@/lib/auth";
import { createUser, getUserByEmail, makeId } from "@/lib/db";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!name || !email.includes("@") || password.length < 6) {
    return NextResponse.json(
      { error: "Enter your name, a valid email, and a password of at least 6 characters." },
      { status: 400 }
    );
  }
  if (await getUserByEmail(email)) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }
  const user = await createUser({
    id: makeId("usr"),
    name,
    email,
    passwordHash: hashPassword(password),
    role: "customer",
    wishlist: [],
    createdAt: new Date().toISOString(),
  });
  await setSessionCookie(user);
  return NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
}
