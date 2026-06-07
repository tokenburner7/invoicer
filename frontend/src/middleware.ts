import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isSessionCookieUsable } from "@/lib/token";

const PROTECTED = ["/invoices", "/clients", "/settings"];

export function middleware(request: NextRequest) {
  const token = request.cookies.get("invoicer_token")?.value;
  const sessionActive = isSessionCookieUsable(token);
  const { pathname, search } = request.nextUrl;

  if (pathname === "/documents" || pathname.startsWith("/documents/")) {
    return NextResponse.redirect(new URL("/invoices", request.url));
  }

  if (pathname === "/" && sessionActive) {
    return NextResponse.redirect(new URL("/invoices", request.url));
  }

  const isProtected = PROTECTED.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (isProtected && !sessionActive) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }

  const authPages = ["/login", "/signup", "/forgot-password"];
  if (authPages.includes(pathname) && sessionActive) {
    return NextResponse.redirect(new URL("/invoices", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/documents/:path*",
    "/invoices/:path*",
    "/clients/:path*",
    "/settings/:path*",
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
  ],
};