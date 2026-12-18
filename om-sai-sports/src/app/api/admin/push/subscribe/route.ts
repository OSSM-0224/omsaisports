import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/adminApiAuth";
import { getPushStatus, isPushConfigured, removePushSubscription, savePushSubscription } from "@/lib/push";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json(await getPushStatus());
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    if (!isPushConfigured()) {
      return NextResponse.json(
        {
          error:
            "Push notifications are not configured on the server. Add NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY, WEB_PUSH_PRIVATE_KEY and WEB_PUSH_SUBJECT in Vercel env, then redeploy.",
        },
        { status: 400 },
      );
    }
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
