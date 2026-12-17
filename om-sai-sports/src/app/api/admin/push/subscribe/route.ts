import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/adminApiAuth";
import { removePushSubscription, savePushSubscription } from "@/lib/push";

export async function POST(request: Request) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const body = await request.json();
    await savePushSubscription(body.subscription ?? body);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed." }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const body = await request.json();
    const endpoint = String(body.endpoint || "");
    if (!endpoint) return NextResponse.json({ error: "Endpoint required." }, { status: 400 });
    await removePushSubscription(endpoint);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed." }, { status: 400 });
  }
}
