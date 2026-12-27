"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, KeyRound, LogOut, Pencil, Plus, Save, Shirt, Trash2, Upload, UserPlus, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import AdminGate from "./AdminGate";
import AdminNav from "./AdminNav";
import Pagination, { usePagination } from "@/components/Pagination";
import ThemeToggle from "@/components/theme/ThemeToggle";

// Customer cards are tall (jersey grid + access controls), so keep pages small.
const CUSTOMERS_PAGE_SIZE = 5;

type Jersey = { id: string; customer_id: string; name: string; image_url: string; model: "collar" | "round"; notes: string; has_player_names: boolean };
type Customer = {
  id: string; name: string; phone: string; portal_token: string; is_active: boolean; notes: string;
  jerseys: Jersey[]; balance: { amount: number; note: string } | null;
};
type Draft = { name: string; phone: string; notes: string; pin: string };
type JerseyDraft = { name: string; model: "collar" | "round"; image_url: string; notes: string; has_player_names: boolean };
type JerseyModal = { mode: "add" | "edit"; customerId: string; customerName: string; jersey?: Jersey };
type Notice = { text: string; tone: "neutral" | "success" | "error" };

const emptyDraft: Draft = { name: "", phone: "", notes: "", pin: "" };
const emptyJerseyDraft: JerseyDraft = { name: "", model: "collar", image_url: "", notes: "", has_player_names: true };

export default function RegularCustomersAdmin() {
  return <AdminGate>{() => <CustomersScreen />}</AdminGate>;
}

function CustomersScreen() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState<string | null>(null);
  const [pinDrafts, setPinDrafts] = useState<Record<string, string>>({});
  const [modal, setModal] = useState<JerseyModal | null>(null);
  const [jerseyForm, setJerseyForm] = useState<JerseyDraft>(emptyJerseyDraft);
  const pager = usePagination(customers.length, CUSTOMERS_PAGE_SIZE);

  function tell(text: string, tone: Notice["tone"] = "neutral") {
    setNotice({ text, tone });
  }

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/regular/customers", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load customers.");
      setCustomers(json.customers || []);
    } catch (err) {
      tell(err instanceof Error ? err.message : "Could not load customers.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!modal) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setModal(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => {});
    await supabase?.auth.signOut();
    window.location.href = "/admin/jersey-upload";
  }

  async function createCustomer(e: React.FormEvent) {
    e.preventDefault();
    setBusy("create");
    setNotice(null);
    try {
      const res = await fetch("/api/admin/regular/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not create customer.");
      setDraft(emptyDraft);
      tell(`Customer "${json.customer?.name}" created.`, "success");
      await load();
    } catch (err) {
      tell(err instanceof Error ? err.message : "Could not create customer.", "error");
    } finally {
      setBusy(null);
    }
  }

  function openAddJersey(customer: Customer) {
    setJerseyForm(emptyJerseyDraft);
    setModal({ mode: "add", customerId: customer.id, customerName: customer.name });
  }

  function openEditJersey(customer: Customer, jersey: Jersey) {
    setJerseyForm({
      name: jersey.name || "",
      model: jersey.model === "round" ? "round" : "collar",
      image_url: jersey.image_url || "",
      notes: jersey.notes || "",
      has_player_names: jersey.has_player_names !== false,
    });
    setModal({ mode: "edit", customerId: customer.id, customerName: customer.name, jersey });
  }

  async function uploadJerseyImage(file: File) {
    setBusy("upload-jersey");
    try {
      const url = await uploadImageToCloudinary(file, { folder: "om-sai-sports/regular-customer-jerseys" });
      setJerseyForm((prev) => ({ ...prev, image_url: url }));
      tell("Design image uploaded. Save jersey to apply.", "success");
    } catch (err) {
      tell(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function saveJersey(e: React.FormEvent) {
    e.preventDefault();
    if (!modal) return;
    if (!jerseyForm.name.trim()) {
      tell("Jersey name is required.", "error");
      return;
    }
    const isEdit = modal.mode === "edit" && Boolean(modal.jersey);
    setBusy("save-jersey");
    setNotice(null);
    try {
      const res = await fetch(
        isEdit ? `/api/admin/regular/jerseys/${modal.jersey!.id}` : "/api/admin/regular/jerseys",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(isEdit ? jerseyForm : { customer_id: modal.customerId, ...jerseyForm }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save jersey.");
      setModal(null);
      setJerseyForm(emptyJerseyDraft);
      tell(isEdit ? "Jersey updated." : "Jersey added.", "success");
      await load();
    } catch (err) {
      tell(err instanceof Error ? err.message : "Could not save jersey.", "error");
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
      tell("Jersey removed.", "success");
      await load();
    } catch (err) {
      tell(err instanceof Error ? err.message : "Could not delete jersey.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function savePin(customerId: string) {
    const pin = (pinDrafts[customerId] || "").trim();
    if (!/^\d{4}$/.test(pin)) { tell("PIN must be 4 digits.", "error"); return; }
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
      tell("PIN updated.", "success");
    } catch (err) {
      tell(err instanceof Error ? err.message : "Could not update PIN.", "error");
    } finally {
      setBusy(null);
    }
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
      tell(err instanceof Error ? err.message : "Could not update customer.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function removeCustomer(id: string) {
    if (!confirm("Delete this customer and all their jerseys/orders?")) return;
    setBusy(`del-${id}`);
    try {
      const res = await fetch(`/api/admin/regular/customers/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not delete customer.");
      tell("Customer deleted.", "success");
      await load();
    } catch (err) {
      tell(err instanceof Error ? err.message : "Could not delete customer.", "error");
    } finally {
      setBusy(null);
    }
  }

  function copyLink(token: string) {
    const url = `${window.location.origin}/order/${token}`;
    navigator.clipboard.writeText(url).then(() => tell("Permanent link copied.", "success")).catch(() => tell(url));
  }

  return (
    <main className="admin-shell">
      <div className="admin-shell-inner">
        <header className="admin-topbar">
          <div className="admin-brandmark">
            <div className="admin-brandmark-meta">
              <span className="admin-eyebrow">Om Sai Sports</span>
              <p className="admin-brand-sub">Regular customer portal</p>
            </div>
          </div>
          <div className="admin-topbar-actions">
            <Link className="admin-btn admin-btn-ghost" href="/">Website</Link>
            <button className="admin-btn admin-btn-ghost" onClick={logout}><LogOut size={16} /> Logout</button>
          </div>
        </header>

        <AdminNav />

        <div className="admin-bento">
          <section className="admin-tile admin-tile-hero" style={{ gridColumn: "span 12" }}>
            <div>
              <span className="admin-eyebrow">Regular customers</span>
              <h1 className="admin-hero-title">Customers &amp; Permanent Jerseys</h1>
              <p className="admin-hero-copy">Add a customer once, assign permanent jerseys, and share the permanent link + 4-digit PIN.</p>
              {notice ? <p className="admin-status rc-status" role="status" data-tone={notice.tone}>{notice.text}</p> : null}
            </div>
            <div className="admin-hero-meta">
              <div className="admin-meta-pill"><strong>{customers.length}</strong> customers</div>
            </div>
          </section>

          <section className="admin-tile" style={{ gridColumn: "span 12" }}>
            <div className="admin-tile-head">
              <div><span className="admin-eyebrow">Add customer</span><h2 className="admin-tile-title">New regular customer</h2></div>
            </div>
            <form className="admin-form-grid" onSubmit={createCustomer}>
              <label className="admin-field"><span className="admin-label">Customer name</span><input className="admin-input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Kazim Sir / Kickstart Academy" required /></label>
              <label className="admin-field"><span className="admin-label">Phone (optional)</span><input className="admin-input" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="WhatsApp number" /></label>
              <label className="admin-field"><span className="admin-label">4-digit PIN</span><input className="admin-input" value={draft.pin} onChange={(e) => setDraft({ ...draft, pin: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="1234" inputMode="numeric" maxLength={4} required /></label>
              <label className="admin-field admin-field-full"><span className="admin-label">Note (optional)</span><input className="admin-input" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Kickstart Academy + Apeejay School orders" /></label>
              <div className="admin-form-actions admin-field-full">
                <button className="admin-btn admin-btn-primary" type="submit" disabled={busy === "create"}><UserPlus size={16} /> {busy === "create" ? "Creating..." : "Create customer"}</button>
              </div>
            </form>
          </section>

          <section className="admin-tile admin-tile-library" style={{ gridColumn: "span 12" }}>
            <div className="admin-tile-head">
              <div><span className="admin-eyebrow">Saved customers</span><h2 className="admin-tile-title">Manage access &amp; jerseys</h2></div>
              <button className="admin-btn admin-btn-ghost" onClick={load} disabled={loading}>{loading ? "Loading..." : "Refresh"}</button>
            </div>

            <div className="admin-list">
              {customers.slice(pager.start, pager.end).map((customer) => {
                const link = typeof window !== "undefined" ? `${window.location.origin}/order/${customer.portal_token}` : `/order/${customer.portal_token}`;
                return (
                  <article className="admin-card rc-customer" key={customer.id}>
                    <div className="rc-customer-head">
                      <div>
                        <h3 className="admin-card-title">{customer.name}</h3>
                        <p className="admin-card-sub">{[customer.phone, customer.notes].filter(Boolean).join(" • ") || "No contact details"}</p>
                      </div>
                      <div className="rc-customer-meta">
                        <span className="rc-balance">₹{Number(customer.balance?.amount || 0).toLocaleString("en-IN")} balance</span>
                        <span className={`admin-badge ${customer.is_active ? "is-done" : ""}`}>{customer.is_active ? "Active" : "Disabled"}</span>
                      </div>
                    </div>

                    <div className="rc-access">
                      <div className="rc-access-link">
                        <span>Portal link</span>
                        <a className="admin-link" href={link} target="_blank" rel="noreferrer">{link}</a>
                      </div>
                      <div className="rc-access-row">
                        <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => copyLink(customer.portal_token)}><Copy size={14} /> Copy link</button>
                        <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => toggleActive(customer)} disabled={busy === `active-${customer.id}`}>{customer.is_active ? "Disable" : "Enable"}</button>
                        <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => removeCustomer(customer.id)} disabled={busy === `del-${customer.id}`}><Trash2 size={14} /> Delete</button>
                      </div>
                      <div className="rc-pin">
                        <input className="admin-input" value={pinDrafts[customer.id] || ""} onChange={(e) => setPinDrafts((p) => ({ ...p, [customer.id]: e.target.value.replace(/\D/g, "").slice(0, 4) }))} placeholder="New 4-digit PIN" inputMode="numeric" maxLength={4} aria-label={`New PIN for ${customer.name}`} />
                        <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => savePin(customer.id)} disabled={busy === `pin-${customer.id}`}><KeyRound size={14} /> Save PIN</button>
                      </div>
                    </div>

                    <div className="rc-jerseys">
                      <div className="rc-section-head">
                        <div><span className="admin-eyebrow">Permanent jerseys</span><span className="rc-count">{customer.jerseys.length}</span></div>
                        <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => openAddJersey(customer)}><Plus size={14} /> Add jersey</button>
                      </div>
                      {customer.jerseys.length === 0 ? (
                        <p className="rc-empty">No jersey assigned yet. Add one to share with this customer.</p>
                      ) : (
                        <div className="admin-jersey-grid">
                          {customer.jerseys.map((jersey) => (
                            <div className="admin-jersey-card rc-jersey" key={jersey.id}>
                              {jersey.image_url ? (
                                <img src={jersey.image_url} alt={jersey.name} loading="lazy" />
                              ) : (
                                <div className="rc-jersey-fallback"><Shirt size={28} /></div>
                              )}
                              <div className="admin-jersey-card-body">
                                <strong>{jersey.name}</strong>
                                <p>{jersey.model === "round" ? "Round neck" : "Collar"}</p>
                                {jersey.has_player_names === false ? <span className="rc-tag">Numbers only</span> : null}
                                <div className="rc-jersey-actions">
                                  <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => openEditJersey(customer, jersey)} aria-label={`Edit ${jersey.name}`}><Pencil size={13} /> Edit</button>
                                  <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => removeJersey(jersey.id)} disabled={busy === `del-jersey-${jersey.id}`} aria-label={`Delete ${jersey.name}`}><Trash2 size={13} /></button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
              {!loading && customers.length === 0 ? <div className="admin-empty">No regular customers yet.</div> : null}
            </div>

            <Pagination
              page={pager.page}
              pageCount={pager.pageCount}
              onChange={pager.setPage}
              total={customers.length}
              from={customers.length === 0 ? 0 : pager.start + 1}
              to={pager.end}
              label="customers"
            />
          </section>
        </div>
      </div>

      {modal ? (
        <div className="rc-modal-backdrop" onClick={() => setModal(null)}>
          <div className="rc-modal" role="dialog" aria-modal="true" aria-labelledby="rc-modal-title" onClick={(e) => e.stopPropagation()}>
            <div className="rc-modal-head">
              <div>
                <span className="admin-eyebrow">{modal.customerName}</span>
                <h2 id="rc-modal-title" className="admin-tile-title">{modal.mode === "edit" ? "Edit jersey" : "Add jersey"}</h2>
              </div>
              <button type="button" className="rc-modal-close" onClick={() => setModal(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <form className="rc-modal-body" onSubmit={saveJersey}>
              <div className="rc-modal-preview">
                {jerseyForm.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={jerseyForm.image_url} alt={jerseyForm.name || "Jersey design"} />
                ) : (
                  <div className="rc-modal-preview-empty"><Shirt size={38} /><span>Design preview</span></div>
                )}
                <strong>{jerseyForm.name || "Jersey name"}</strong>
                <span>{jerseyForm.model === "round" ? "Round neck" : "Collar"} • {jerseyForm.has_player_names ? "Names on back" : "Numbers only"}</span>
              </div>
              <div className="rc-modal-fields">
                <label className="admin-field admin-field-full">
                  <span className="admin-label">Jersey name</span>
                  <input className="admin-input" value={jerseyForm.name} onChange={(e) => setJerseyForm((f) => ({ ...f, name: e.target.value }))} placeholder="Kickstart Academy" autoFocus required />
                </label>
                <label className="admin-field admin-field-full">
                  <span className="admin-label">Neck model</span>
                  <select className="admin-select" value={jerseyForm.model} onChange={(e) => setJerseyForm((f) => ({ ...f, model: e.target.value === "round" ? "round" : "collar" }))}>
                    <option value="collar">Collar</option>
                    <option value="round">Round</option>
                  </select>
                </label>
                <label className="admin-field admin-field-full">
                  <span className="admin-label">Design image</span>
                  <div className="rc-upload-row">
                    <input className="admin-input" value={jerseyForm.image_url} onChange={(e) => setJerseyForm((f) => ({ ...f, image_url: e.target.value }))} placeholder="Paste image URL or upload" />
                    <label className="admin-btn admin-btn-ghost admin-btn-sm rc-upload-btn">
                      <Upload size={14} /> {busy === "upload-jersey" ? "Uploading..." : "Upload"}
                      <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadJerseyImage(f); e.currentTarget.value = ""; }} />
                    </label>
                  </div>
                </label>
                <label className="admin-field admin-field-full">
                  <span className="admin-label">Note (optional)</span>
                  <input className="admin-input" value={jerseyForm.notes} onChange={(e) => setJerseyForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Optional" />
                </label>
                <label className="admin-field admin-field-full rc-check">
                  <input type="checkbox" checked={jerseyForm.has_player_names} onChange={(e) => setJerseyForm((f) => ({ ...f, has_player_names: e.target.checked }))} />
                  <span><strong>Player names on back</strong><small>Turn off for number-only jerseys — the customer roster will ask only for Number and Size.</small></span>
                </label>
                <div className="admin-form-actions admin-field-full">
                  <button type="submit" className="admin-btn admin-btn-primary" disabled={busy === "save-jersey" || busy === "upload-jersey"}>
                    <Save size={15} /> {busy === "save-jersey" ? "Saving..." : "Save jersey"}
                  </button>
                  <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setModal(null)}>Cancel</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      <ThemeToggle floating />
    </main>
  );
}
