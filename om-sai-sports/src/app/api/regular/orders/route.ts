import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { REGULAR_PORTAL_COOKIE, readPortalSessionValue } from "@/lib/regularPortal";
import { createRegularOrder } from "@/lib/regularServer";
import { sendNewOrderPush } from "@/lib/push";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      token?: string;
      jersey_id?: string;
      pieces?: number | string;
      half_sleeve_count?: number | string;
      full_sleeve_count?: number | string;
      roster_text?: string;
      customer_note?: string;
      players?: { player_name: string; jersey_number: string; size: string }[];
    };
    const token = String(body.token || "").trim();
    const cookieStore = await cookies();
    const session = readPortalSessionValue(cookieStore.get(REGULAR_PORTAL_COOKIE)?.value);
    if (!token || !session || session.token !== token) {
      return NextResponse.json({ error: "Please login again." }, { status: 401 });
    }

    const pieces = body.pieces ?? body.half_sleeve_count ?? 0;
    const result = await createRegularOrder({
      token,
      jersey_id: String(body.jersey_id || ""),
      half_sleeve_count: pieces,
      full_sleeve_count: body.full_sleeve_count ?? 0,
      roster_text: String(body.roster_text || ""),
      customer_note: String(body.customer_note || ""),
      players: Array.isArray(body.players) ? body.players : [],
    });

    // Best-effort push to admin devices.
    try {
      const push = await sendNewOrderPush({
        customerName: result.customer.name,
        jerseyName: result.jersey.name,
        totalPieces: result.order.total_pieces,
        orderId: result.order.id,
      });
      if (!push.configured) {
        console.warn("[push] New order push skipped: VAPID keys are not configured.");
      }
    } catch (pushErr) {
      console.warn("[push] Failed to send new order push:", pushErr);
    }

    return NextResponse.json({
      ok: true,
      order: { id: result.order.id, status: result.order.status, total_pieces: result.order.total_pieces },
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not place order." }, { status: 400 });
  }
}
