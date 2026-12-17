import * as webpush from "web-push";
import { getSupabaseServer } from "./supabaseServer";

const publicKey = process.env.NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY;
const privateKey = process.env.WEB_PUSH_PRIVATE_KEY;
const subject = process.env.WEB_PUSH_SUBJECT || "mailto:omsaisports1975@gmail.com";

let configured = false;
function ensureConfigured() {
  if (configured) return true;
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
  return true;
}

export function isPushConfigured() {
  return Boolean(publicKey && privateKey);
}

export async function savePushSubscription(subscription: unknown) {
  const db = getSupabaseServer();
  const sub = subscription as { endpoint?: string };
  if (!sub?.endpoint) throw new Error("Invalid subscription.");
  const { error } = await db.from("admin_push_subscriptions").upsert(
    {
      endpoint: sub.endpoint,
      subscription,
      last_seen: new Date().toISOString(),
    },
    { onConflict: "endpoint" },
  );
  if (error) throw new Error(error.message);
}

export async function removePushSubscription(endpoint: string) {
  const db = getSupabaseServer();
  const { error } = await db.from("admin_push_subscriptions").delete().eq("endpoint", endpoint);
  if (error) throw new Error(error.message);
}

export async function sendNewOrderPush(payload: {
  customerName: string;
  jerseyName: string;
  totalPieces: number;
  orderId: string;
}) {
  if (!ensureConfigured()) return { sent: 0, skipped: true };
  const db = getSupabaseServer();
  const { data, error } = await db.from("admin_push_subscriptions").select("endpoint,subscription");
  if (error) throw new Error(error.message);
  const subs = (data as { endpoint: string; subscription: webpush.PushSubscription }[] | null) ?? [];
  if (subs.length === 0) return { sent: 0, skipped: false };

  const body = JSON.stringify({
    title: "New jersey order",
    body: `${payload.customerName} ne ${payload.jerseyName} ka order bheja${payload.totalPieces ? ` — ${payload.totalPieces} pieces` : ""}.`,
    url: "/admin/regular-orders",
    orderId: payload.orderId,
  });

  let sent = 0;
  await Promise.all(
    subs.map(async (row) => {
      try {
        await webpush.sendNotification(row.subscription, body);
        sent += 1;
      } catch (err: any) {
        const status = err?.statusCode;
        if (status === 404 || status === 410) {
          await db.from("admin_push_subscriptions").delete().eq("endpoint", row.endpoint);
        } else {
          console.warn("[push] send failed", status, err?.message || err);
        }
      }
    }),
  );

  return { sent, skipped: false };
}
