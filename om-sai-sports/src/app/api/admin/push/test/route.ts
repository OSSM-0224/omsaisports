import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/adminApiAuth";
import { isPushConfigured, sendTestPush } from "@/lib/push";

export const runtime = "nodejs";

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
    const result = await sendTestPush();
    if (result.total === 0) {
      return NextResponse.json(
        { error: "No subscribed devices yet. Tap Enable notifications on the phone first." },
        { status: 400 },
      );
    }
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed." }, { status: 500 });
  }
}
