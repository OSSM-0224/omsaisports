import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ADMIN_COOKIE = "oss_admin";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin") {
    const url = new URL("/admin/jersey-upload", request.url);
    url.search = request.nextUrl.search;
    return NextResponse.redirect(url);
  }

  // Protect admin routes. /admin/jersey-upload is the login + dashboard page.
  const isAdminRoute = pathname.startsWith("/admin");
  const isLoginPage = pathname === "/admin/jersey-upload";
  if (!isAdminRoute || isLoginPage) return NextResponse.next();

  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (token === "1") return NextResponse.next();

  const loginUrl = new URL("/admin/jersey-upload", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path*"],
};
