import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { createUser, getUserByEmail, makeId } from "@/lib/db";

const STATE_COOKIE = "kora_oauth_state";

function getOrigin(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (process.env.VERCEL && configured) {
    return configured.replace(/\/$/, "");
  }
  return req.nextUrl.origin;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function redirectWithError(origin: string, code: string) {
  const res = NextResponse.redirect(
    new URL(`/account?authError=${encodeURIComponent(code)}`, origin)
  );
  res.cookies.delete(STATE_COOKIE);
  return res;
}

export async function GET(req: NextRequest) {
  const origin = getOrigin(req);
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    return redirectWithError(origin, "google_not_configured");
  }

  const errorParam = req.nextUrl.searchParams.get("error");
  if (errorParam) {
    return redirectWithError(origin, "google_cancelled");
  }

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const savedState = req.cookies.get(STATE_COOKIE)?.value;

  if (!code || !state || !savedState || !safeEqual(state, savedState)) {
    return redirectWithError(origin, "google_state_invalid");
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return redirectWithError(origin, "google_token_failed");
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return redirectWithError(origin, "google_token_failed");
    }

    const userRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      }
    );

    if (!userRes.ok) {
      return redirectWithError(origin, "google_profile_failed");
    }

    const profile = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    const email = String(profile.email || "").trim().toLowerCase();
    if (!email || !profile.email_verified) {
      return redirectWithError(origin, "google_email_unverified");
    }

    let user = await getUserByEmail(email);
    if (!user) {
      const displayName =
        String(profile.name || "").trim() || email.split("@")[0];
      user = await createUser({
        id: makeId("usr"),
        name: displayName,
        email,
        passwordHash: hashPassword(crypto.randomBytes(32).toString("hex")),
        role: "customer",
        wishlist: [],
        createdAt: new Date().toISOString(),
      });
    }

    await setSessionCookie(user);
    const res = NextResponse.redirect(new URL("/account", origin));
    res.cookies.delete(STATE_COOKIE);
    return res;
  } catch {
    return redirectWithError(origin, "google_failed");
  }
}
