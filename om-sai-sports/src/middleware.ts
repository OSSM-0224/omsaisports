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
  // Regular order admin pages self-gate with AdminGate (Supabase session + PIN-free admin auth),
  // so middleware must not bounce them back to the login URL when the UI cookie has expired.
  const isAdminRoute = pathname.startsWith("/admin");
  const isLoginPage = pathname === "/admin/jersey-upload";
  const isSelfGatedPage =
    pathname.startsWith("/admin/regular-") ||
    pathname === "/admin/invoices" ||
    pathname.startsWith("/admin/invoices/");
  if (!isAdminRoute || isLoginPage || isSelfGatedPage) return NextResponse.next();

  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (token === "1") return NextResponse.next();

  const loginUrl = new URL("/admin/jersey-upload", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path*"],
};
