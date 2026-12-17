import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/adminApiAuth";
import { createAdminCustomer, listAdminCustomers } from "@/lib/regularServer";

export async function GET(request: Request) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const customers = await listAdminCustomers();
    return NextResponse.json({ customers });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const body = await request.json();
    const customer = await createAdminCustomer(body);
    return NextResponse.json({ customer });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed." }, { status: 400 });
  }
}
