"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, KeyRound, Link2, LogOut, Plus, Save, Shirt, Trash2, UserPlus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import AdminGate from "./AdminGate";
import AdminNav from "./AdminNav";
import ThemeToggle from "@/components/theme/ThemeToggle";
import styles from "./Admin.module.scss";

type Jersey = { id: string; customer_id: string; name: string; image_url: string; model: "collar" | "round"; notes: string };
type Customer = {
  id: string; name: string; phone: string; portal_token: string; is_active: boolean; notes: string;
  jerseys: Jersey[]; balance: { amount: number; note: string } | null;
};

type Draft = { name: string; phone: string; notes: string; pin: string };

const emptyDraft: Draft = { name: "", phone: "", notes: "", pin: "" };

export default function RegularCustomersAdmin() {
  return <AdminGate>{() => <CustomersScreen />}</AdminGate>;
}

function CustomersScreen() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState<string | null>(null);
  const [jerseyDrafts, setJerseyDrafts] = useState<Record<string, { name: string; model: "collar" | "round"; image_url: string; notes: string }>>({});
  const [pinDrafts, setPinDrafts] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/regular/customers", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load customers.");
      setCustomers(json.customers || []);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not load customers.");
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

  async function createCustomer(e: React.FormEvent) {
    e.preventDefault();
    setBusy("create");
    setMsg("");
    try {
      const res = await fetch("/api/admin/regular/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not create customer.");
      setDraft(emptyDraft);
      setMsg(`Customer "${json.customer?.name}" created.`);
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not create customer.");
    } finally {
      setBusy(null);
    }
  }

  function jerseyDraft(customerId: string) {
    return jerseyDrafts[customerId] || { name: "", model: "collar" as const, image_url: "", notes: "" };
  }
  function setJerseyDraft(customerId: string, patch: Partial<{ name: string; model: "collar" | "round"; image_url: string; notes: string }>) {
    setJerseyDrafts((prev) => ({ ...prev, [customerId]: { ...jerseyDraft(customerId), ...patch } }));
  }

  async function uploadJerseyImage(customerId: string, file: File) {
    setBusy(`upload-${customerId}`);
    setMsg("");
    try {
      const url = await uploadImageToCloudinary(file, { folder: "om-sai-sports/regular-customer-jerseys" });
      setJerseyDraft(customerId, { image_url: url });
      setMsg("Jersey image uploaded.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(null);
    }
  }

  async function addJersey(customerId: string) {
    const d = jerseyDraft(customerId);
    if (!d.name.trim()) { setMsg("Jersey name is required."); return; }
    setBusy(`jersey-${customerId}`);
    setMsg("");
    try {
      const res = await fetch("/api/admin/regular/jerseys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer_id: customerId, ...d }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not add jersey.");
      setJerseyDrafts((prev) => ({ ...prev, [customerId]: { name: "", model: "collar", image_url: "", notes: "" } }));
      setMsg("Jersey saved.");
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not add jersey.");
    } finally {
      setBusy(null);
    }
  }

  async function removeJersey(id: string) {
    if (!confirm("Delete this jersey?")) return;
    setBusy(`del-jersey-${id}`);
    try {
      const res = await fetch(`/api/admin/regular/jerseys/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not delete jersey.");
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not delete jersey.");
    } finally { setBusy(null); }
  }

  async function savePin(customerId: string) {
    const pin = (pinDrafts[customerId] || "").trim();
    if (!/^\d{4}$/.test(pin)) { setMsg("PIN must be 4 digits."); return; }
    setBusy(`pin-${customerId}`);
    try {
      const res = await fetch(`/api/admin/regular/customers/${customerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not update PIN.");
      setPinDrafts((prev) => ({ ...prev, [customerId]: "" }));
      setMsg("PIN updated.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not update PIN.");
    } finally { setBusy(null); }
  }

  async function toggleActive(customer: Customer) {
    setBusy(`active-${customer.id}`);
    try {
      const res = await fetch(`/api/admin/regular/customers/${customer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !customer.is_active }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not update customer.");
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not update customer.");
    } finally { setBusy(null); }
  }

  async function removeCustomer(id: string) {
    if (!confirm("Delete this customer and all their jerseys/orders?")) return;
    setBusy(`del-${id}`);
    try {
      const res = await fetch(`/api/admin/regular/customers/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not delete customer.");
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not delete customer.");
    } finally { setBusy(null); }
  }

  function copyLink(token: string) {
    const url = `${window.location.origin}/order/${token}`;
    navigator.clipboard.writeText(url).then(() => setMsg("Permanent link copied.")).catch(() => setMsg(url));
  }

  return (
    <main className={styles["admin-shell"]}>
      <div className={styles["admin-shell-inner"]}>
        <header className={styles["admin-topbar"]}>
          <div className={styles["admin-brandmark"]}>
            <div className={styles["admin-brandmark-meta"]}>
              <span className={styles["admin-eyebrow"]}>Om Sai Sports</span>
              <p className="admin-brand-sub">Regular customer portal</p>
            </div>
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
              <span className={styles["admin-eyebrow"]}>Regular customers</span>
              <h1 className={styles["admin-hero-title"]}>Customers & Permanent Jerseys</h1>
              <p className={styles["admin-hero-copy"]}>Add a customer once, assign permanent jerseys, and share the permanent link + 4-digit PIN.</p>
            </div>
            <div className={styles["admin-hero-meta"]}>
              <div className={styles["admin-meta-pill"]}><strong>{customers.length}</strong> customers</div>
            </div>
          </section>

          <section className={`${styles["admin-tile"]} ${styles["admin-tile-stats"]}`}>
            <div className={styles["admin-stat"]}>
              <span className={styles["admin-stat-label"]}>Portal</span>
              <span className={styles["admin-stat-value"]}>Permanent link + PIN</span>
              <span className="admin-stat-note">No balance. No order history shown to customer.</span>
            </div>
          </section>

          <section className={`${styles["admin-tile"]} ${styles["admin-tile-form"]}`} style={{ gridColumn: "span 12" }}>
            <div className={styles["admin-tile-head"]}>
              <div><span className={styles["admin-eyebrow"]}>Add customer</span><h2 className={styles["admin-tile-title"]}>New regular customer</h2></div>
            </div>
            <form className={styles["admin-form-grid"]} onSubmit={createCustomer}>
              <label className={styles["admin-field"]}><span className={styles["admin-label"]}>Customer name</span><input className={styles["admin-input"]} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Kazim Sir / Kickstart Academy" required /></label>
              <label className={styles["admin-field"]}><span className={styles["admin-label"]}>Phone (optional)</span><input className={styles["admin-input"]} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="WhatsApp number" /></label>
              <label className={styles["admin-field"]}><span className={styles["admin-label"]}>4-digit PIN</span><input className={styles["admin-input"]} value={draft.pin} onChange={(e) => setDraft({ ...draft, pin: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="1234" inputMode="numeric" maxLength={4} required /></label>
              <label className={`${styles["admin-field"]} ${styles["admin-field-full"]}`}><span className={styles["admin-label"]}>Note (optional)</span><input className={styles["admin-input"]} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Kickstart Academy + Apeejay School orders" /></label>
              <div className={`${styles["admin-form-actions"]} ${styles["admin-field-full"]}`}>
                <button className={`${styles["admin-btn"]} ${styles["admin-btn-primary"]}`} type="submit" disabled={busy === "create"}><UserPlus size={16} /> {busy === "create" ? "Creating..." : "Create customer"}</button>
                {msg ? <p className={styles["admin-status"]} data-tone="neutral">{msg}</p> : null}
              </div>
            </form>
          </section>

          <section className={`${styles["admin-tile"]} ${styles["admin-tile-library"]}`} style={{ gridColumn: "span 12" }}>
            <div className={styles["admin-tile-head"]}>
              <div><span className={styles["admin-eyebrow"]}>Saved customers</span><h2 className={styles["admin-tile-title"]}>Manage access & jerseys</h2></div>
              <button className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]}`} onClick={load} disabled={loading}>{loading ? "Loading..." : "Refresh"}</button>
            </div>

            <div className={styles["admin-list"]}>
              {customers.map((customer) => {
                const link = typeof window !== "undefined" ? `${window.location.origin}/order/${customer.portal_token}` : `/order/${customer.portal_token}`;
                const jd = jerseyDraft(customer.id);
                return (
                  <article className={styles["admin-card"]} key={customer.id}>
                    <div className={styles["admin-card-head"]}>
                      <div>
                        <h3 className={styles["admin-card-title"]}>{customer.name}</h3>
                        <p className={styles["admin-card-sub"]}>{customer.phone || "No phone"} {customer.notes ? `• ${customer.notes}` : ""}</p>
                      </div>
                      <span className={`${styles["admin-badge"]} ${customer.is_active ? "is-done" : ""}`}>{customer.is_active ? "Active" : "Disabled"}</span>
                    </div>

                    <div className={styles["admin-kv"]}>
                      <div><span>Permanent link</span><a className={styles["admin-link"]} href={link} target="_blank" rel="noreferrer">{link}</a></div>
                      <div><span>Balance (admin only)</span><strong>₹{Number(customer.balance?.amount || 0).toLocaleString("en-IN")}</strong></div>
                    </div>

                    <div className={styles["admin-inline-actions"]}>
                      <button className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]} ${styles["admin-btn-sm"]}`} onClick={() => copyLink(customer.portal_token)}><Copy size={14} /> Copy link</button>
                      <button className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]} ${styles["admin-btn-sm"]}`} onClick={() => toggleActive(customer)} disabled={busy === `active-${customer.id}`}>{customer.is_active ? "Disable" : "Enable"}</button>
                      <button className={`${styles["admin-btn"]} ${styles["admin-btn-danger"]} ${styles["admin-btn-sm"]}`} onClick={() => removeCustomer(customer.id)} disabled={busy === `del-${customer.id}`}><Trash2 size={14} /> Delete</button>
                    </div>

                    <div className={styles["admin-inline-actions"]} style={{ alignItems: "end" }}>
                      <label className={styles["admin-field"]} style={{ minWidth: 180 }}>
                        <span className={styles["admin-label"]}>Reset PIN</span>
                        <input className={styles["admin-input"]} value={pinDrafts[customer.id] || ""} onChange={(e) => setPinDrafts((p) => ({ ...p, [customer.id]: e.target.value.replace(/\D/g, "").slice(0, 4) }))} placeholder="New 4-digit PIN" inputMode="numeric" maxLength={4} />
                      </label>
                      <button className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]} ${styles["admin-btn-sm"]}`} onClick={() => savePin(customer.id)} disabled={busy === `pin-${customer.id}`}><KeyRound size={14} /> Save PIN</button>
                    </div>

                    <div style={{ marginTop: 18 }}>
                      <div className={styles["admin-tile-head"]} style={{ marginBottom: 12 }}>
                        <div><span className={styles["admin-eyebrow"]}>Permanent jerseys</span><h4 className={styles["admin-tile-title"]} style={{ fontSize: 18 }}>Saved jerseys</h4></div>
                      </div>
                      <div className={styles["admin-jersey-grid"]}>
                        {customer.jerseys.map((jersey) => (
                          <div className={styles["admin-jersey-card"]} key={jersey.id}>
                            {jersey.image_url ? <img src={jersey.image_url} alt={jersey.name} /> : <div style={{ aspectRatio: "4/5", display: "grid", placeItems: "center", color: "var(--muted)" }}><Shirt /></div>}
                            <div className={styles["admin-jersey-card-body"]}>
                              <strong>{jersey.name}</strong>
                              <p>{jersey.model === "round" ? "Round neck" : "Collar"}</p>
                              <button className={`${styles["admin-btn"]} ${styles["admin-btn-danger"]} ${styles["admin-btn-sm"]}`} style={{ marginTop: 10 }} onClick={() => removeJersey(jersey.id)} disabled={busy === `del-jersey-${jersey.id}`}>Remove</button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className={styles["admin-card"]} style={{ marginTop: 14 }}>
                        <div className={styles["admin-card-head"]}><div><h4 className={styles["admin-card-title"]} style={{ fontSize: 16 }}>Add jersey for {customer.name}</h4><p className={styles["admin-card-sub"]}>Example: Kickstart Academy, Apeejay School.</p></div></div>
                        <div className={styles["admin-form-grid"]}>
                          <label className={styles["admin-field"]}><span className={styles["admin-label"]}>Jersey name</span><input className={styles["admin-input"]} value={jd.name} onChange={(e) => setJerseyDraft(customer.id, { name: e.target.value })} placeholder="Kickstart Academy" /></label>
                          <label className={styles["admin-field"]}><span className={styles["admin-label"]}>Model</span>
                            <select className={styles["admin-input"]} value={jd.model} onChange={(e) => setJerseyDraft(customer.id, { model: e.target.value === "round" ? "round" : "collar" })}>
                              <option value="collar">Collar</option>
                              <option value="round">Round</option>
                            </select>
                          </label>
                          <label className={`${styles["admin-field"]} ${styles["admin-field-full"]}`}><span className={styles["admin-label"]}>Jersey image</span>
                            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                              <input className={styles["admin-input"]} value={jd.image_url} onChange={(e) => setJerseyDraft(customer.id, { image_url: e.target.value })} placeholder="Paste image URL or upload" style={{ flex: 1, minWidth: 220 }} />
                              <label className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]} ${styles["admin-btn-sm"]}`} style={{ cursor: "pointer" }}>
                                {busy === `upload-${customer.id}` ? "Uploading..." : "Upload"}
                                <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadJerseyImage(customer.id, f); e.currentTarget.value = ""; }} />
                              </label>
                            </div>
                          </label>
                          <label className={`${styles["admin-field"]} ${styles["admin-field-full"]}`}><span className={styles["admin-label"]}>Note</span><input className={styles["admin-input"]} value={jd.notes} onChange={(e) => setJerseyDraft(customer.id, { notes: e.target.value })} placeholder="Optional" /></label>
                          <div className={`${styles["admin-form-actions"]} ${styles["admin-field-full"]}`}>
                            <button className={`${styles["admin-btn"]} ${styles["admin-btn-primary"]} ${styles["admin-btn-sm"]}`} type="button" onClick={() => addJersey(customer.id)} disabled={busy === `jersey-${customer.id}`}><Plus size={14} /> {busy === `jersey-${customer.id}` ? "Saving..." : "Add jersey"}</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
              {!loading && customers.length === 0 ? <div className={styles["admin-empty"]}>No regular customers yet.</div> : null}
            </div>
          </section>
        </div>
      </div>
      <ThemeToggle floating />
    </main>
  );
}
