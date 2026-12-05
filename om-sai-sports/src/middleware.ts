import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ADMIN_COOKIE = "oss_admin";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect admin routes except the main /admin login page.
  const isAdminRoute = pathname.startsWith("/admin");
  const isAdminLoginPage = pathname === "/admin";
  if (!isAdminRoute || isAdminLoginPage) return NextResponse.next();

  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (token === "1") return NextResponse.next();

  const loginUrl = new URL("/admin", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path*"],
};
