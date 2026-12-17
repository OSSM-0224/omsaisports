"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, LogOut, RefreshCw, Shirt } from "lucide-react";
import { supabase } from "@/lib/supabase";
import AdminGate from "./AdminGate";
import AdminNav from "./AdminNav";
import ThemeToggle from "@/components/theme/ThemeToggle";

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

export default function RegularOrdersAdmin() {
  return <AdminGate>{() => <OrdersScreen />}</AdminGate>;
}

function OrdersScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/regular/orders", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load orders.");
      setOrders(json.orders || []);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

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
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not update.");
    } finally { setBusy(null); }
  }

  async function enableNotifications() {
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        setMsg("Push notifications are not supported on this browser/device.");
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMsg("Notification permission was not granted.");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const key = process.env.NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY;
      if (!key) {
        setMsg("VAPID public key is missing. Add NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY in env.");
        return;
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: await urlBase64ToUint8Array(key),
      });
      const res = await fetch("/api/admin/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save subscription.");
      setMsg("Notifications enabled on this device.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not enable notifications.");
    }
  }

  const newCount = orders.filter((o) => o.status === "new").length;

  return (
    <main className="admin-shell">
      <div className="admin-shell-inner">
        <header className="admin-topbar">
          <div className="admin-brandmark">
            <span className="admin-eyebrow">Om Sai Sports</span>
            <p className="admin-brand-sub">Regular orders</p>
          </div>
          <div className="admin-topbar-actions">
            <button className="admin-btn admin-btn-ghost" onClick={enableNotifications}><Bell size={16} /> Enable notifications</button>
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
              <p className="admin-hero-copy">New customer orders appear here. Open an order to see jersey, pieces, and roster.</p>
            </div>
            <div className="admin-hero-meta">
              <div className="admin-meta-pill"><strong>{newCount}</strong> new</div>
              <div className="admin-meta-pill"><strong>{orders.length}</strong> total</div>
            </div>
          </section>

          <section className="admin-tile admin-tile-stats">
            <div className="admin-stat">
              <span className="admin-stat-label">Notifications</span>
              <span className="admin-stat-value" style={{ fontSize: 22 }}>Android PWA</span>
              <span className="admin-stat-note">Install this admin page on papa&apos;s phone, then tap Enable notifications.</span>
            </div>
          </section>

          <section className="admin-tile admin-tile-library" style={{ gridColumn: "span 12" }}>
            <div className="admin-tile-head">
              <div><span className="admin-eyebrow">Inbox</span><h2 className="admin-tile-title">Latest orders</h2></div>
              <button className="admin-btn admin-btn-ghost" onClick={load} disabled={loading}><RefreshCw size={16} /> {loading ? "Loading..." : "Refresh"}</button>
            </div>
            {msg ? <p className="admin-status" data-tone="neutral" style={{ marginBottom: 12 }}>{msg}</p> : null}
            <div className="admin-list">
              {orders.map((order) => (
                <article className="admin-card" key={order.id}>
                  <div className="admin-card-head">
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div className="admin-order-jersey-thumb">
                        {order.jersey?.image_url ? (
                          <img src={order.jersey.image_url} alt={order.jersey.name} loading="lazy" />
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
                    <div><span>Half sleeve</span><strong>{order.half_sleeve_count}</strong></div>
                    <div><span>Full sleeve</span><strong>{order.full_sleeve_count}</strong></div>
                    <div><span>Total pieces</span><strong>{order.total_pieces}</strong></div>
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
                    <button className="admin-btn admin-btn-ghost admin-btn-sm" disabled={busy === order.id + "seen"} onClick={() => setStatus(order.id, "seen")}>Mark seen</button>
                    <button className="admin-btn admin-btn-ghost admin-btn-sm" disabled={busy === order.id + "in_progress"} onClick={() => setStatus(order.id, "in_progress")}>In progress</button>
                    <button className="admin-btn admin-btn-primary admin-btn-sm" disabled={busy === order.id + "completed"} onClick={() => setStatus(order.id, "completed")}>Completed</button>
                  </div>
                </article>
              ))}
              {!loading && orders.length === 0 ? <div className="admin-empty">No orders yet.</div> : null}
            </div>
          </section>
        </div>
      </div>
      <ThemeToggle floating />
    </main>
  );
}
