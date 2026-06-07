import { NextResponse } from "next/server";

const BACKEND = process.env.API_URL ?? "http://127.0.0.1:8000";
const COOKIE_SECURE = process.env.COOKIE_SECURE === "true";
const MAX_AGE = Number(process.env.JWT_EXPIRE_MINUTES ?? "10080") * 60;

type AuthUpstream = {
  user?: unknown;
  access_token?: string;
  detail?: string;
};

export async function proxyAuth(
  request: Request,
  path: "login" | "register",
  successStatus = 200,
) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ detail: "Invalid JSON body" }, { status: 400 });
    }

    const upstream = await fetch(`${BACKEND}/api/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const text = await upstream.text();
    let data: AuthUpstream;
    try {
      data = JSON.parse(text) as AuthUpstream;
    } catch {
      return NextResponse.json({ detail: "Auth service unavailable" }, { status: 502 });
    }

    if (!upstream.ok) {
      return NextResponse.json(data, { status: upstream.status });
    }

    if (!data.access_token || !data.user) {
      return NextResponse.json({ detail: "Invalid auth response" }, { status: 502 });
    }

    const response = NextResponse.json({ user: data.user }, { status: successStatus });
    response.cookies.set("invoicer_token", data.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: COOKIE_SECURE,
      path: "/",
      maxAge: MAX_AGE,
    });
    return response;
  } catch {
    return NextResponse.json({ detail: "Auth service unavailable" }, { status: 502 });
  }
}