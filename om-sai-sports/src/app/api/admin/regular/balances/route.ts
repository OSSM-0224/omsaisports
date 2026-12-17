import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/adminApiAuth";
import { listBalances, upsertBalance } from "@/lib/regularServer";

export async function GET(request: Request) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const balances = await listBalances();
    return NextResponse.json({ balances });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const body = await request.json();
    const balance = await upsertBalance(body);
    return NextResponse.json({ balance });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed." }, { status: 400 });
  }
}
