import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED = ["/invoices", "/clients", "/settings"];

export function middleware(request: NextRequest) {
  const token = request.cookies.get("invoicer_token")?.value;
  const { pathname } = request.nextUrl;

  if (pathname === "/documents" || pathname.startsWith("/documents/")) {
    return NextResponse.redirect(new URL("/invoices", request.url));
  }

  if (pathname === "/" && token) {
    return NextResponse.redirect(new URL("/invoices", request.url));
  }

  const isProtected = PROTECTED.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (isProtected && !token) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  const authPages = ["/login", "/signup", "/forgot-password", "/reset-password"];
  if (authPages.includes(pathname) && token) {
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