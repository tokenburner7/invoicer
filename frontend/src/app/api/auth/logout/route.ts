import { NextResponse } from "next/server";
import { authCookieOptions } from "@/lib/cookie-options";

const BACKEND = process.env.API_URL ?? "http://127.0.0.1:8000";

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
  response.cookies.set("invoicer_token", "", { ...authCookieOptions(0), maxAge: 0 });
  return response;
}