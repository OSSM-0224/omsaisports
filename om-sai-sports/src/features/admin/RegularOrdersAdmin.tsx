"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, BellRing, LogOut, RefreshCw, Shirt } from "lucide-react";
import { supabase } from "@/lib/supabase";
import AdminGate from "./AdminGate";
import AdminNav from "./AdminNav";
import ThemeToggle from "@/components/theme/ThemeToggle";
import styles from "./Admin.module.scss";

type Order = {
  id: string;
  status: "new" | "seen" | "in_progress" | "completed" | "cancelled";
  half_sleeve_count: number;
  full_sleeve_count: number;
  total_pieces: number;
  roster_text: string;
  customer_note: string;
  admin_note: string;
  created_at: string;
  customer?: { id: string; name: string; phone: string } | null;
  jersey?: { id: string; name: string; image_url: string; model: string } | null;
  players?: { id: string; player_name: string; jersey_number: string; size: string }[];
};

type PushStatus = {
  configured: boolean;
  publicKey: string;
  subscriptions: number;
};

type MsgTone = "neutral" | "success" | "error";

function statusClass(status: string) {
  if (status === "new") return "is-new";
  if (status === "seen") return "is-seen";
  if (status === "in_progress") return "is-progress";
  if (status === "completed") return "is-done";
  return "";
}

function fmtDate(iso: string) {
  try { return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }); } catch { return iso; }
}

async function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

function sameApplicationServerKey(existing: ArrayBufferView | ArrayBuffer | null | undefined, expected: Uint8Array) {
  if (!existing) return true;
  try {
    const bytes =
      existing instanceof ArrayBuffer
        ? new Uint8Array(existing)
        : new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength);
    if (bytes.length !== expected.length) return false;
    for (let i = 0; i < bytes.length; i += 1) {
      if (bytes[i] !== expected[i]) return false;
    }
    return true;
  } catch {
    return true;
  }
}

export default function RegularOrdersAdmin() {
  return <AdminGate>{() => <OrdersScreen />}</AdminGate>;
}

function OrdersScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [msg, setMsg] = useState("");
  const [msgTone, setMsgTone] = useState<MsgTone>("neutral");
  const [busy, setBusy] = useState<string | null>(null);
  const [pushStatus, setPushStatus] = useState<PushStatus | null>(null);
  const [deviceSubscribed, setDeviceSubscribed] = useState(false);
  const [notifBusy, setNotifBusy] = useState<string | null>(null);
  const knownIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);
  const deviceSubscribedRef = useRef(false);

  function setMessage(tone: MsgTone, text: string) {
    setMsgTone(tone);
    setMsg(text);
  }

  function showLocalNotification(fresh: Order[]) {
    if (deviceSubscribedRef.current) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    try {
      const first = fresh[0];
      const title = fresh.length === 1 ? "New jersey order" : `${fresh.length} new jersey orders`;
      const body = `${first.customer?.name || "Customer"} ne ${first.jersey?.name || "jersey"} ka order bheja${first.total_pieces ? ` — ${first.total_pieces} pieces` : ""}.`;
      const notification = new Notification(title, {
        body,
        icon: "/apple-touch-icon.png",
        tag: first.id ? `order-${first.id}` : "regular-order",
      });
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    } catch {
      // Ignore local notification failures.
    }
  }

  function applyOrders(nextOrders: Order[], announce: boolean) {
    const prevIds = knownIdsRef.current;
    const fresh = announce && initializedRef.current ? nextOrders.filter((o) => !prevIds.has(o.id)) : [];
    knownIdsRef.current = new Set(nextOrders.map((o) => o.id));
    initializedRef.current = true;
    setOrders(nextOrders);
    if (fresh.length > 0) {
      setMessage("success", `${fresh.length} new order${fresh.length === 1 ? "" : "s"} received.`);
      showLocalNotification(fresh);
    }
  }

  async function load(options: { quiet?: boolean; announce?: boolean } = {}) {
    const { quiet = false, announce = false } = options;
    if (quiet) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch("/api/admin/regular/orders", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load orders.");
      applyOrders((json.orders || []) as Order[], announce);
    } catch (err) {
      if (!quiet) setMessage("error", err instanceof Error ? err.message : "Could not load orders.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function syncPushState() {
    let configured = false;
    try {
      const res = await fetch("/api/admin/push/subscribe", { cache: "no-store" });
      if (res.ok) {
        const status = (await res.json()) as PushStatus;
        configured = Boolean(status.configured);
        setPushStatus(status);
      }
    } catch {
      // Status check is best effort.
    }
    try {
      if ("serviceWorker" in navigator && "PushManager" in window) {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        const permissionGranted = typeof Notification === "undefined" || Notification.permission === "granted";
        const active = Boolean(sub && configured && permissionGranted);
        deviceSubscribedRef.current = active;
        setDeviceSubscribed(active);
      }
    } catch {
      // Ignore subscription check failures.
    }
  }

  useEffect(() => {
    void load();
    void syncPushState();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void load({ quiet: true, announce: true });
    }, 20000);

    const onWake = () => {
      if (document.visibilityState !== "visible") return;
      void load({ quiet: true, announce: true });
      void syncPushState();
    };

    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("focus", onWake);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", onWake);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const newCount = orders.filter((o) => o.status === "new").length;

  useEffect(() => {
    document.title =
      newCount > 0 ? `(${newCount}) Regular Orders | OM SAI SPORTS Admin` : "Regular Orders | OM SAI SPORTS Admin";
  }, [newCount]);

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => {});
    await supabase?.auth.signOut();
    window.location.href = "/admin/jersey-upload";
  }

  async function setStatus(id: string, status: Order["status"]) {
    setBusy(id + status);
    try {
      const res = await fetch(`/api/admin/regular/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not update.");
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      setMessage("success", "Order status updated.");
    } catch (err) {
      setMessage("error", err instanceof Error ? err.message : "Could not update.");
    } finally {
      setBusy(null);
    }
  }

  async function enableNotifications() {
    setNotifBusy("enable");
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        throw new Error("Push notifications are not supported on this browser/device.");
      }
      if (!window.isSecureContext) throw new Error("Push notifications need HTTPS.");
      if (typeof Notification === "undefined") throw new Error("Notifications are not supported on this browser.");

      let permission = Notification.permission;
      if (permission !== "granted") permission = await Notification.requestPermission();
      if (permission !== "granted") {
        throw new Error("Notification permission was not granted. Allow notifications in browser/app settings and try again.");
      }

      const statusRes = await fetch("/api/admin/push/subscribe", { cache: "no-store" });
      const status = (await statusRes.json().catch(() => ({}))) as Partial<PushStatus> & { error?: string };
      if (!statusRes.ok) throw new Error(status.error || "Could not check notification setup.");
      if (!status.configured) {
        throw new Error(
          "Push keys are missing on the server. Add NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY, WEB_PUSH_PRIVATE_KEY and WEB_PUSH_SUBJECT in Vercel env, then redeploy.",
        );
      }
      setPushStatus({
        configured: true,
        publicKey: String(status.publicKey || ""),
        subscriptions: Number(status.subscriptions || 0),
      });

      const key = status.publicKey || process.env.NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY;
      if (!key) throw new Error("Push public key is missing. Add NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY in env.");
      const applicationServerKey = await urlBase64ToUint8Array(key);

      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (sub && !sameApplicationServerKey(sub.options.applicationServerKey, applicationServerKey)) {
        await sub.unsubscribe();
        sub = null;
      }
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });
      }

      const payload = typeof sub.toJSON === "function" ? sub.toJSON() : sub;
      const res = await fetch("/api/admin/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: payload }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save subscription.");

      deviceSubscribedRef.current = true;
      setDeviceSubscribed(true);
      setMessage("success", "Notifications enabled on this device.");
      await syncPushState();
    } catch (err) {
      setMessage("error", err instanceof Error ? err.message : "Could not enable notifications.");
    } finally {
      setNotifBusy(null);
    }
  }

  async function sendTestNotification() {
    setNotifBusy("test");
    try {
      const res = await fetch("/api/admin/push/test", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not send test notification.");
      const failed = Number(json.failed || 0);
      setMessage(
        "success",
        `Test notification sent to ${json.sent} device${json.sent === 1 ? "" : "s"}${failed ? ` (${failed} failed)` : ""}.`,
      );
    } catch (err) {
      setMessage("error", err instanceof Error ? err.message : "Could not send test notification.");
    } finally {
      setNotifBusy(null);
    }
  }

  const notifTitle = !pushStatus
    ? "Checking..."
    : !pushStatus.configured
      ? "Keys missing"
      : deviceSubscribed
        ? "On for this device"
        : "Not enabled";

  const notifNote = !pushStatus
    ? "Checking notification setup..."
    : !pushStatus.configured
      ? "Add NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY, WEB_PUSH_PRIVATE_KEY and WEB_PUSH_SUBJECT in Vercel env, then redeploy."
      : deviceSubscribed
        ? `This device gets an alert for every new order. Active devices: ${pushStatus.subscriptions}.`
        : "Install the admin app on the phone, then tap Enable notifications and allow permission.";

  return (
    <main className={styles["admin-shell"]}>
      <div className={styles["admin-shell-inner"]}>
        <header className={styles["admin-topbar"]}>
          <div className={styles["admin-brandmark"]}>
            <span className={styles["admin-eyebrow"]}>Om Sai Sports</span>
            <p className="admin-brand-sub">Regular orders</p>
          </div>
          <div className={styles["admin-topbar-actions"]}>
            <Link className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]}`} href="/">Website</Link>
            <button className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]}`} onClick={logout}><LogOut size={16} /> Logout</button>
          </div>
        </header>

        <AdminNav />

        <div className={styles["admin-bento"]}>
          <section className={`${styles["admin-tile"]} ${styles["admin-tile-hero"]}`}>
            <div>
              <span className={styles["admin-eyebrow"]}>Orders</span>
              <h1 className={styles["admin-hero-title"]}>Regular Orders</h1>
              <p className={styles["admin-hero-copy"]}>New customer orders appear here automatically. Open an order to see jersey, pieces, and roster.</p>
            </div>
            <div className={styles["admin-hero-meta"]}>
              <div className={styles["admin-meta-pill"]}><strong>{newCount}</strong> new</div>
              <div className={styles["admin-meta-pill"]}><strong>{orders.length}</strong> total</div>
            </div>
          </section>

          <section className={`${styles["admin-tile"]} ${styles["admin-tile-stats"]}`}>
            <div className={styles["admin-stat"]}>
              <span className={styles["admin-stat-label"]}>Order notifications</span>
              <span className={styles["admin-stat-value"]} style={{ fontSize: 22 }}>{notifTitle}</span>
              <span className="admin-stat-note">{notifNote}</span>
              <div className={styles["admin-inline-actions"]} style={{ marginTop: 4 }}>
                <button
                  className={`${styles["admin-btn"]} ${styles["admin-btn-primary"]} ${styles["admin-btn-sm"]}`}
                  type="button"
                  onClick={enableNotifications}
                  disabled={notifBusy === "enable"}
                >
                  <Bell size={14} /> {notifBusy === "enable" ? "Enabling..." : deviceSubscribed ? "Re-enable" : "Enable notifications"}
                </button>
                {pushStatus?.configured && deviceSubscribed ? (
                  <button
                    className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]} ${styles["admin-btn-sm"]}`}
                    type="button"
                    onClick={sendTestNotification}
                    disabled={notifBusy === "test"}
                  >
                    <BellRing size={14} /> {notifBusy === "test" ? "Sending..." : "Test alert"}
                  </button>
                ) : null}
              </div>
            </div>
          </section>

          <section className={`${styles["admin-tile"]} ${styles["admin-tile-library"]}`} style={{ gridColumn: "span 12" }}>
            <div className={styles["admin-tile-head"]}>
              <div><span className={styles["admin-eyebrow"]}>Inbox</span><h2 className={styles["admin-tile-title"]}>Latest orders</h2></div>
              <button
                className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]}`}
                type="button"
                onClick={() => load({ quiet: true, announce: true })}
                disabled={loading || refreshing}
              >
                <RefreshCw size={16} /> {loading || refreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
            {msg ? <p className={styles["admin-status"]} data-tone={msgTone} style={{ marginBottom: 12 }}>{msg}</p> : null}
            {newCount > 0 ? (
              <div className={styles["admin-note-box"]} style={{ marginTop: 0, marginBottom: 12 }}>
                <strong>{newCount} new order{newCount === 1 ? "" : "s"}</strong> waiting for review.
              </div>
            ) : null}
            <div className={styles["admin-list"]}>
              {orders.map((order) => (
                <article className={styles["admin-card"]} key={order.id}>
                  <div className={styles["admin-card-head"]}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div className={styles["admin-order-jersey-thumb"]}>
                        {order.jersey?.image_url ? (
                          <img src={order.jersey.image_url} alt={order.jersey.name} loading="lazy" />
                        ) : (
                          <div className={styles["admin-order-jersey-empty"]}><Shirt size={22} /></div>
                        )}
                      </div>
                      <div>
                        <h3 className={styles["admin-card-title"]}>{order.customer?.name || "Customer"}</h3>
                        <p className={styles["admin-card-sub"]}>{order.jersey?.name || "Jersey"} • {fmtDate(order.created_at)}</p>
                      </div>
                    </div>
                    <span className={`${styles["admin-badge"]} ${statusClass(order.status)}`}>{order.status.replace("_", " ")}</span>
                  </div>

                  <div className={styles["admin-kv"]}>
                    <div><span>Total pieces</span><strong>{order.total_pieces || order.players?.length || 0}</strong></div>
                    <div><span>Players</span><strong>{order.players?.length || 0}</strong></div>
                  </div>

                  {order.customer_note ? <div className={styles["admin-note-box"]}><strong>Note:</strong> {order.customer_note}</div> : null}

                  {order.players && order.players.length > 0 ? (
                    <div className={styles["admin-roster"]}>
                      {order.players.map((p) => (
                        <div className={styles["admin-roster-row"]} key={p.id}>
                          <span>{p.player_name || "—"}</span>
                          <span>{p.jersey_number || "—"}</span>
                          <span>{p.size || "—"}</span>
                        </div>
                      ))}
                    </div>
                  ) : order.roster_text ? (
                    <div className={styles["admin-note-box"]} style={{ marginTop: 12 }}><strong>Roster text:</strong>{"\n"}{order.roster_text}</div>
                  ) : null}

                  <div className={styles["admin-inline-actions"]}>
                    <button className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]} ${styles["admin-btn-sm"]}`} type="button" disabled={busy === order.id + "seen"} onClick={() => setStatus(order.id, "seen")}>Mark seen</button>
                    <button className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]} ${styles["admin-btn-sm"]}`} type="button" disabled={busy === order.id + "in_progress"} onClick={() => setStatus(order.id, "in_progress")}>In progress</button>
                    <button className={`${styles["admin-btn"]} ${styles["admin-btn-primary"]} ${styles["admin-btn-sm"]}`} type="button" disabled={busy === order.id + "completed"} onClick={() => setStatus(order.id, "completed")}>Completed</button>
                  </div>
                </article>
              ))}
              {loading && orders.length === 0 ? <div className={styles["admin-empty"]}>Loading orders...</div> : null}
              {!loading && orders.length === 0 ? <div className={styles["admin-empty"]}>No orders yet. New orders from any customer link will appear here.</div> : null}
            </div>
          </section>
        </div>
      </div>
      <ThemeToggle floating />
    </main>
  );
}
