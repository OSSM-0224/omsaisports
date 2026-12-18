import * as webpush from "web-push";
import { getSupabaseServer } from "./supabaseServer";

function getVapidConfig() {
  return {
    publicKey: process.env.WEB_PUSH_PUBLIC_KEY || process.env.NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY || "",
    privateKey: process.env.WEB_PUSH_PRIVATE_KEY || "",
    subject: process.env.WEB_PUSH_SUBJECT || "mailto:omsaisports1975@gmail.com",
  };
}

let configuredSignature = "";

function ensureConfigured() {
  const { publicKey, privateKey, subject } = getVapidConfig();
  if (!publicKey || !privateKey) return false;
  const signature = `${subject}|${publicKey}|${privateKey}`;
  if (configuredSignature !== signature) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    configuredSignature = signature;
  }
  return true;
}

export function isPushConfigured() {
  const { publicKey, privateKey } = getVapidConfig();
  return Boolean(publicKey && privateKey);
}

export function getPushPublicKey() {
  return getVapidConfig().publicKey;
}

function isValidSubscription(value: unknown): value is webpush.PushSubscription {
  const sub = value as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  } | null;
  return Boolean(
    sub &&
      typeof sub.endpoint === "string" &&
      sub.endpoint.startsWith("https://") &&
      sub.keys &&
      typeof sub.keys.p256dh === "string" &&
      sub.keys.p256dh &&
      typeof sub.keys.auth === "string" &&
      sub.keys.auth,
  );
}

export async function savePushSubscription(subscription: unknown) {
  if (!isValidSubscription(subscription)) throw new Error("Invalid push subscription.");
  const db = getSupabaseServer();
  const { error } = await db.from("admin_push_subscriptions").upsert(
    {
      endpoint: subscription.endpoint,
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

export async function getPushStatus() {
  const db = getSupabaseServer();
  const { count, error } = await db
    .from("admin_push_subscriptions")
    .select("id", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  return {
    configured: isPushConfigured(),
    publicKey: getPushPublicKey(),
    subscriptions: count ?? 0,
  };
}

async function sendPushToAll(payload: Record<string, unknown>) {
  if (!ensureConfigured()) {
    return { configured: false, total: 0, sent: 0, failed: 0 };
  }
  const db = getSupabaseServer();
  const { data, error } = await db.from("admin_push_subscriptions").select("endpoint,subscription");
  if (error) throw new Error(error.message);
  const subs = (data as { endpoint: string; subscription: unknown }[] | null) ?? [];
  const body = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;

  await Promise.all(
    subs.map(async (row) => {
      if (!isValidSubscription(row.subscription)) {
        failed += 1;
        await db.from("admin_push_subscriptions").delete().eq("endpoint", row.endpoint);
        return;
      }
      try {
        await webpush.sendNotification(row.subscription, body, {
          TTL: 60 * 60 * 12,
          urgency: "high",
          timeout: 10000,
        });
        sent += 1;
      } catch (err: any) {
        failed += 1;
        const status = err?.statusCode;
        if (status === 404 || status === 410) {
          await db.from("admin_push_subscriptions").delete().eq("endpoint", row.endpoint);
        } else {
          console.warn("[push] send failed", status, err?.body || err?.message || err);
        }
      }
    }),
  );

  return { configured: true, total: subs.length, sent, failed };
}

export async function sendNewOrderPush(payload: {
  customerName: string;
  jerseyName: string;
  totalPieces: number;
  orderId: string;
}) {
  return sendPushToAll({
    title: "New jersey order",
    body: `${payload.customerName} ne ${payload.jerseyName} ka order bheja${payload.totalPieces ? ` — ${payload.totalPieces} pieces` : ""}.`,
    url: "/admin/regular-orders",
    icon: "/apple-touch-icon.png",
    badge: "/favicon.png",
    orderId: payload.orderId,
  });
}

export async function sendTestPush() {
  return sendPushToAll({
    title: "OM SAI SPORTS Admin",
    body: "Test notification — new order alerts are working on this device.",
    url: "/admin/regular-orders",
    icon: "/apple-touch-icon.png",
    badge: "/favicon.png",
    tag: "omsai-test-alert",
  });
}
