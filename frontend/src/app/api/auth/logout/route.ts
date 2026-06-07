import { NextResponse } from "next/server";

const BACKEND = process.env.API_URL ?? "http://127.0.0.1:8000";
const COOKIE_SECURE = process.env.COOKIE_SECURE === "true";

export async function POST(request: Request) {
  const cookie = request.headers.get("cookie");
  try {
    await fetch(`${BACKEND}/api/auth/logout`, {
      method: "POST",
      headers: cookie ? { cookie } : {},
    });
  } catch {
    // Backend may be unavailable; still clear the browser cookie.
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set("invoicer_token", "", {
    httpOnly: true,
    sameSite: "lax",
    secure: COOKIE_SECURE,
    path: "/",
    maxAge: 0,
  });
  return response;
}