import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  REGULAR_PORTAL_COOKIE,
  createPortalSessionValue,
  portalCookieOptions,
  readPortalSessionValue,
} from "@/lib/regularPortal";
import { getPortalCustomerData, verifyCustomerPin } from "@/lib/regularServer";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = String(searchParams.get("token") || "").trim();
    const cookieStore = await cookies();
    const session = readPortalSessionValue(cookieStore.get(REGULAR_PORTAL_COOKIE)?.value);
    if (!token || !session || session.token !== token) {
      return NextResponse.json({ authenticated: false });
    }
    const data = await getPortalCustomerData(token);
    if (!data) return NextResponse.json({ authenticated: false });
    return NextResponse.json({ authenticated: true, ...data });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { token?: string; pin?: string };
    const token = String(body.token || "").trim();
    const pin = String(body.pin || "").trim();
    if (!token || !pin) {
      return NextResponse.json({ error: "Link and PIN are required." }, { status: 400 });
    }
    const result = await verifyCustomerPin(token, pin);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }
    const data = await getPortalCustomerData(token);
    if (!data) return NextResponse.json({ error: "Customer not found." }, { status: 404 });

    const res = NextResponse.json({ ok: true, ...data });
    res.cookies.set(REGULAR_PORTAL_COOKIE, createPortalSessionValue({ cid: result.customer.id, token }), portalCookieOptions());
    return res;
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Login failed." }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(REGULAR_PORTAL_COOKIE, "", { ...portalCookieOptions(), maxAge: 0 });
  return res;
}
