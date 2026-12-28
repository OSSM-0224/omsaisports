"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, BellRing, LogOut, RefreshCw, Shirt } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { cloudinaryThumbnail } from "@/lib/cloudinary";
import AdminGate from "./AdminGate";
import AdminNav from "./AdminNav";
import Pagination, { usePagination } from "@/components/Pagination";
import ThemeToggle from "@/components/theme/ThemeToggle";

const ORDERS_PAGE_SIZE = 10;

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

type LoadOptions = {
  quiet?: boolean;
  announce?: boolean;
  page?: number;
  poll?: boolean;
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
  const [total, setTotal] = useState(0);
  const [newCount, setNewCount] = useState(0);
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
  const pager = usePagination(total, ORDERS_PAGE_SIZE);
  const pageRef = useRef(pager.page);
  const lastLoadedPageRef = useRef(1);
  pageRef.current = pager.page;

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

  function announceOrders(nextOrders: Order[], announce: boolean) {
    const prevIds = knownIdsRef.current;
    const fresh = announce && initializedRef.current ? nextOrders.filter((o) => !prevIds.has(o.id)) : [];
    knownIdsRef.current = new Set(nextOrders.map((o) => o.id));
    initializedRef.current = true;
    if (fresh.length > 0) {
      setMessage("success", `${fresh.length} new order${fresh.length === 1 ? "" : "s"} received.`);
      showLocalNotification(fresh);
    }
  }

  async function load(options: LoadOptions = {}) {
    const { quiet = false, announce = false, poll = false, page = poll ? 1 : pageRef.current } = options;
    if (quiet) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch(`/api/admin/regular/orders?page=${page}&pageSize=${ORDERS_PAGE_SIZE}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load orders.");
      const nextOrders = (json.orders || []) as Order[];
      setTotal(Number(json.total ?? nextOrders.length));
      setNewCount(Number(json.newCount ?? nextOrders.filter((o) => o.status === "new").length));
      if (page === pageRef.current) {
        announceOrders(nextOrders, announce);
        setOrders(nextOrders);
      } else if (poll) {
        // Poll checks the newest page for alerts without replacing the page being viewed.
        announceOrders(nextOrders, announce);
      }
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
      if (document.visibilityState === "visible") void load({ quiet: true, announce: true, poll: true });
    }, 20000);

    const onWake = () => {
      if (document.visibilityState !== "visible") return;
      void load({ quiet: true, announce: true, poll: true });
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

  useEffect(() => {
    if (lastLoadedPageRef.current === pager.page) return;
    lastLoadedPageRef.current = pager.page;
    void load({ page: pager.page });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pager.page]);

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
      const previousStatus = orders.find((o) => o.id === id)?.status;
      if (previousStatus === "new" && status !== "new") setNewCount((count) => Math.max(0, count - 1));
      if (previousStatus !== "new" && status === "new") setNewCount((count) => count + 1);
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
    <main className="admin-shell">
      <div className="admin-shell-inner">
        <header className="admin-topbar">
          <div className="admin-brandmark">
            <span className="admin-eyebrow">Om Sai Sports</span>
            <p className="admin-brand-sub">Regular orders</p>
          </div>
          <div className="admin-topbar-actions">
            <Link className="admin-btn admin-btn-ghost" href="/">Website</Link>
            <button className="admin-btn admin-btn-ghost" onClick={logout}><LogOut size={16} /> Logout</button>
          </div>
        </header>

        <AdminNav />

        <div className="admin-bento">
          <section className="admin-tile admin-tile-hero">
            <div>
              <span className="admin-eyebrow">Orders</span>
              <h1 className="admin-hero-title">Regular Orders</h1>
              <p className="admin-hero-copy">New customer orders appear here automatically. Open an order to see jersey, pieces, and roster.</p>
            </div>
            <div className="admin-hero-meta">
              <div className="admin-meta-pill"><strong>{newCount}</strong> new</div>
              <div className="admin-meta-pill"><strong>{total}</strong> total</div>
            </div>
          </section>

          <section className="admin-tile admin-tile-stats">
            <div className="admin-stat">
              <span className="admin-stat-label">Order notifications</span>
              <span className="admin-stat-value" style={{ fontSize: 22 }}>{notifTitle}</span>
              <span className="admin-stat-note">{notifNote}</span>
              <div className="admin-inline-actions" style={{ marginTop: 4 }}>
                <button
                  className="admin-btn admin-btn-primary admin-btn-sm"
                  type="button"
                  onClick={enableNotifications}
                  disabled={notifBusy === "enable"}
                >
                  <Bell size={14} /> {notifBusy === "enable" ? "Enabling..." : deviceSubscribed ? "Re-enable" : "Enable notifications"}
                </button>
                {pushStatus?.configured && deviceSubscribed ? (
                  <button
                    className="admin-btn admin-btn-ghost admin-btn-sm"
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

          <section className="admin-tile admin-tile-library" style={{ gridColumn: "span 12" }}>
            <div className="admin-tile-head">
              <div><span className="admin-eyebrow">Inbox</span><h2 className="admin-tile-title">Latest orders</h2></div>
              <button
                className="admin-btn admin-btn-ghost"
                type="button"
                onClick={() => load({ quiet: true, announce: true })}
                disabled={loading || refreshing}
              >
                <RefreshCw size={16} /> {loading || refreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
            {msg ? <p className="admin-status" data-tone={msgTone} style={{ marginBottom: 12 }}>{msg}</p> : null}
            {newCount > 0 ? (
              <div className="admin-note-box" style={{ marginTop: 0, marginBottom: 12 }}>
                <strong>{newCount} new order{newCount === 1 ? "" : "s"}</strong> waiting for review.
              </div>
            ) : null}
            <div className="admin-list">
              {orders.slice(pager.start, pager.end).map((order) => (
                <article className="admin-card" key={order.id}>
                  <div className="admin-card-head">
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div className="admin-order-jersey-thumb">
                        {order.jersey?.image_url ? (
                          <img src={cloudinaryThumbnail(order.jersey.image_url)} alt={order.jersey.name} loading="lazy" decoding="async" />
                        ) : (
                          <div className="admin-order-jersey-empty"><Shirt size={22} /></div>
                        )}
                      </div>
                      <div>
                        <h3 className="admin-card-title">{order.customer?.name || "Customer"}</h3>
                        <p className="admin-card-sub">{order.jersey?.name || "Jersey"} • {fmtDate(order.created_at)}</p>
                      </div>
                    </div>
                    <span className={`admin-badge ${statusClass(order.status)}`}>{order.status.replace("_", " ")}</span>
                  </div>

                  <div className="admin-kv">
                    <div><span>Total pieces</span><strong>{order.total_pieces || order.players?.length || 0}</strong></div>
                    <div><span>Players</span><strong>{order.players?.length || 0}</strong></div>
                  </div>

                  {order.customer_note ? <div className="admin-note-box"><strong>Note:</strong> {order.customer_note}</div> : null}

                  {order.players && order.players.length > 0 ? (
                    <div className="admin-roster">
                      {order.players.map((p) => (
                        <div className="admin-roster-row" key={p.id}>
                          <span>{p.player_name || "—"}</span>
                          <span>{p.jersey_number || "—"}</span>
                          <span>{p.size || "—"}</span>
                        </div>
                      ))}
                    </div>
                  ) : order.roster_text ? (
                    <div className="admin-note-box" style={{ marginTop: 12 }}><strong>Roster text:</strong>{"\n"}{order.roster_text}</div>
                  ) : null}

                  <div className="admin-inline-actions">
                    <button className="admin-btn admin-btn-ghost admin-btn-sm" type="button" disabled={busy === order.id + "seen"} onClick={() => setStatus(order.id, "seen")}>Mark seen</button>
                    <button className="admin-btn admin-btn-ghost admin-btn-sm" type="button" disabled={busy === order.id + "in_progress"} onClick={() => setStatus(order.id, "in_progress")}>In progress</button>
                    <button className="admin-btn admin-btn-primary admin-btn-sm" type="button" disabled={busy === order.id + "completed"} onClick={() => setStatus(order.id, "completed")}>Completed</button>
                  </div>
                </article>
              ))}
              {loading && orders.slice(pager.start, pager.end).length === 0 ? <div className="admin-empty">Loading orders...</div> : null}
              {!loading && orders.length === 0 ? <div className="admin-empty">No orders yet. New orders from any customer link will appear here.</div> : null}
            </div>

            <Pagination
              page={pager.page}
              pageCount={pager.pageCount}
              onChange={pager.setPage}
              total={total}
              from={total === 0 ? 0 : pager.start + 1}
              to={pager.end}
              label="orders"
            />
          </section>
        </div>
      </div>
      <ThemeToggle floating />
    </main>
  );
}
