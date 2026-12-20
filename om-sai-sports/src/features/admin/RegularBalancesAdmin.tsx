"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, Save } from "lucide-react";
import { supabase } from "@/lib/supabase";
import AdminGate from "./AdminGate";
import AdminNav from "./AdminNav";
import ThemeToggle from "@/components/theme/ThemeToggle";
import styles from "./Admin.module.scss";

type BalanceRow = { customer_id: string; name: string; phone: string; amount: number; note: string };

export default function RegularBalancesAdmin() {
  return <AdminGate>{() => <BalancesScreen />}</AdminGate>;
}

function BalancesScreen() {
  const [rows, setRows] = useState<BalanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/regular/balances", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load balances.");
      setRows(json.balances || []);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not load balances.");
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => {});
    await supabase?.auth.signOut();
    window.location.href = "/admin/jersey-upload";
  }

  function updateRow(id: string, patch: Partial<BalanceRow>) {
    setRows((prev) => prev.map((r) => (r.customer_id === id ? { ...r, ...patch } : r)));
  }

  async function save(row: BalanceRow) {
    setBusy(row.customer_id);
    setMsg("");
    try {
      const res = await fetch("/api/admin/regular/balances", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer_id: row.customer_id, amount: row.amount, note: row.note }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save.");
      setMsg(`Saved balance for ${row.name}.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not save.");
    } finally { setBusy(null); }
  }

  const total = rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  return (
    <main className={styles["admin-shell"]}>
      <div className={styles["admin-shell-inner"]}>
        <header className={styles["admin-topbar"]}>
          <div className={styles["admin-brandmark"]}>
            <span className={styles["admin-eyebrow"]}>Om Sai Sports</span>
            <p className="admin-brand-sub">Customer balances</p>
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
              <span className={styles["admin-eyebrow"]}>Balance</span>
              <h1 className={styles["admin-hero-title"]}>Customer Udhaar</h1>
              <p className={styles["admin-hero-copy"]}>Manual balance only. Customer cannot see this.</p>
            </div>
            <div className={styles["admin-hero-meta"]}>
              <div className={styles["admin-meta-pill"]}><strong>₹{total.toLocaleString("en-IN")}</strong> total pending</div>
            </div>
          </section>

          <section className={`${styles["admin-tile"]} ${styles["admin-tile-library"]}`} style={{ gridColumn: "span 12" }}>
            <div className={styles["admin-tile-head"]}>
              <div><span className={styles["admin-eyebrow"]}>Customers</span><h2 className={styles["admin-tile-title"]}>Balance list</h2></div>
              <button className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]}`} onClick={load} disabled={loading}>{loading ? "Loading..." : "Refresh"}</button>
            </div>
            {msg ? <p className={styles["admin-status"]} data-tone="neutral" style={{ marginBottom: 12 }}>{msg}</p> : null}

            <div className={styles["admin-stack"]}>
              {rows.map((row) => (
                <div className={styles["admin-balance-row"]} key={row.customer_id}>
                  <div>
                    <div className={styles["admin-balance-name"]}>{row.name}</div>
                    <div className={styles["admin-balance-phone"]}>{row.phone || "—"}</div>
                  </div>
                  <label className={styles["admin-field"]}>
                    <span className={styles["admin-label"]}>Balance (₹)</span>
                    <input className={styles["admin-input"]} type="number" value={row.amount} onChange={(e) => updateRow(row.customer_id, { amount: Number(e.target.value) })} />
                  </label>
                  <label className={styles["admin-field"]}>
                    <span className={styles["admin-label"]}>Note</span>
                    <input className={styles["admin-input"]} value={row.note || ""} onChange={(e) => updateRow(row.customer_id, { note: e.target.value })} placeholder="Optional" />
                  </label>
                  <button className={`${styles["admin-btn"]} ${styles["admin-btn-primary"]} ${styles["admin-btn-sm"]}`} onClick={() => save(row)} disabled={busy === row.customer_id}>
                    <Save size={14} /> {busy === row.customer_id ? "Saving..." : "Save"}
                  </button>
                </div>
              ))}
              {!loading && rows.length === 0 ? <div className={styles["admin-empty"]}>No customers yet. Add customers first.</div> : null}
            </div>
          </section>
        </div>
      </div>
      <ThemeToggle floating />
    </main>
  );
}
