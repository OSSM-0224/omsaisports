"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, Save } from "lucide-react";
import { supabase } from "@/lib/supabase";
import AdminGate from "./AdminGate";
import AdminNav from "./AdminNav";
import Pagination, { usePagination } from "@/components/Pagination";
import ThemeToggle from "@/components/theme/ThemeToggle";

type BalanceRow = { customer_id: string; name: string; phone: string; amount: number; note: string };

const BALANCES_PAGE_SIZE = 10;

export default function RegularBalancesAdmin() {
  return <AdminGate>{() => <BalancesScreen />}</AdminGate>;
}

function BalancesScreen() {
  const [rows, setRows] = useState<BalanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const pager = usePagination(rows.length, BALANCES_PAGE_SIZE);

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
    <main className="admin-shell">
      <div className="admin-shell-inner">
        <header className="admin-topbar">
          <div className="admin-brandmark">
            <span className="admin-eyebrow">Om Sai Sports</span>
            <p className="admin-brand-sub">Customer balances</p>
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
              <span className="admin-eyebrow">Balance</span>
              <h1 className="admin-hero-title">Customer Udhaar</h1>
              <p className="admin-hero-copy">Manual balance only. Customer cannot see this.</p>
            </div>
            <div className="admin-hero-meta">
              <div className="admin-meta-pill"><strong>₹{total.toLocaleString("en-IN")}</strong> total pending</div>
            </div>
          </section>

          <section className="admin-tile admin-tile-library" style={{ gridColumn: "span 12" }}>
            <div className="admin-tile-head">
              <div><span className="admin-eyebrow">Customers</span><h2 className="admin-tile-title">Balance list</h2></div>
              <button className="admin-btn admin-btn-ghost" onClick={load} disabled={loading}>{loading ? "Loading..." : "Refresh"}</button>
            </div>
            {msg ? <p className="admin-status" data-tone="neutral" style={{ marginBottom: 12 }}>{msg}</p> : null}

            <div className="admin-stack">
              {rows.slice(pager.start, pager.end).map((row) => (
                <div className="admin-balance-row" key={row.customer_id}>
                  <div>
                    <div className="admin-balance-name">{row.name}</div>
                    <div className="admin-balance-phone">{row.phone || "—"}</div>
                  </div>
                  <label className="admin-field">
                    <span className="admin-label">Balance (₹)</span>
                    <input className="admin-input" type="number" value={row.amount} onChange={(e) => updateRow(row.customer_id, { amount: Number(e.target.value) })} />
                  </label>
                  <label className="admin-field">
                    <span className="admin-label">Note</span>
                    <input className="admin-input" value={row.note || ""} onChange={(e) => updateRow(row.customer_id, { note: e.target.value })} placeholder="Optional" />
                  </label>
                  <button className="admin-btn admin-btn-primary admin-btn-sm" onClick={() => save(row)} disabled={busy === row.customer_id}>
                    <Save size={14} /> {busy === row.customer_id ? "Saving..." : "Save"}
                  </button>
                </div>
              ))}
              {!loading && rows.length === 0 ? <div className="admin-empty">No customers yet. Add customers first.</div> : null}
            </div>

            <Pagination
              page={pager.page}
              pageCount={pager.pageCount}
              onChange={pager.setPage}
              total={rows.length}
              from={rows.length === 0 ? 0 : pager.start + 1}
              to={pager.end}
              label="customers"
            />
          </section>
        </div>
      </div>
      <ThemeToggle floating />
    </main>
  );
}
