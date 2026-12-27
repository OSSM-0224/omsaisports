"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronRight, LockKeyhole, LogOut, Package, Plus, Shirt, UserRound, X } from "lucide-react";
import { parseRoster } from "@/lib/regularRoster";

type Jersey = {
  id: string;
  name: string;
  image_url: string;
  model: "collar" | "round";
  notes: string;
  has_player_names: boolean;
};

type PortalData = {
  customer: { id: string; name: string; phone: string };
  jerseys: Jersey[];
};

type PlayerRow = { player_name: string; jersey_number: string; size: string };

const EMPTY_PLAYER: PlayerRow = { player_name: "", jersey_number: "", size: "" };

export default function CustomerPortal({ token }: { token: string }) {
  const [loading, setLoading] = useState(true);
  const [authenticating, setAuthenticating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [data, setData] = useState<PortalData | null>(null);
  const [selectedJerseyId, setSelectedJerseyId] = useState("");
  const [pieces, setPieces] = useState("");
  const [rosterText, setRosterText] = useState("");
  const [rows, setRows] = useState<PlayerRow[]>([{ ...EMPTY_PLAYER }]);
  const [note, setNote] = useState("");
  const [success, setSuccess] = useState<{ pieces: number; jersey: string } | null>(null);

  const selectedJersey = useMemo(
    () => data?.jerseys.find((j) => j.id === selectedJerseyId) ?? null,
    [data, selectedJerseyId],
  );

  const numberOnly = selectedJersey ? selectedJersey.has_player_names === false : false;
  const parsedPreview = useMemo(() => parseRoster(rosterText, { numberOnly }), [rosterText, numberOnly]);
  const piecesCount = Math.max(0, Math.floor(Number(pieces) || 0));
  const typedRowCount = rows.filter((r) => r.player_name.trim() || r.jersey_number.trim() || r.size.trim()).length;
  const totalPieces = piecesCount || typedRowCount || parsedPreview.length;

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch(`/api/regular/session?token=${encodeURIComponent(token)}`, { cache: "no-store" });
        const json = await res.json();
        if (!mounted) return;
        if (res.ok && json.authenticated) {
          setData({ customer: json.customer, jerseys: json.jerseys || [] });
          setSelectedJerseyId(json.jerseys?.[0]?.id || "");
        }
      } catch {
        // ignore; show login
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [token]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setAuthenticating(true);
    try {
      const res = await fetch("/api/regular/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, pin }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Login failed.");
      setData({ customer: json.customer, jerseys: json.jerseys || [] });
      setSelectedJerseyId(json.jerseys?.[0]?.id || "");
      setPin("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setAuthenticating(false);
    }
  }

  async function logout() {
    await fetch("/api/regular/session", { method: "DELETE" }).catch(() => {});
    setData(null);
    setPin("");
    setSuccess(null);
  }

  function updateRow(index: number, key: keyof PlayerRow, value: string) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [key]: value } : r)));
  }
  function addRow() {
    setRows((prev) => [...prev, { ...EMPTY_PLAYER }]);
  }
  function removeRow(index: number) {
    setRows((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedJersey) {
      setError("Please select a jersey.");
      return;
    }
    const typedRows = rows.filter((r) => r.player_name.trim() || r.jersey_number.trim() || r.size.trim());
    const finalPlayers = (typedRows.length > 0 ? typedRows : parsedPreview).map((p) =>
      numberOnly ? { ...p, player_name: "" } : p,
    );
    if (finalPlayers.length === 0 && piecesCount === 0) {
      setError("Add players or total pieces.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/regular/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          jersey_id: selectedJersey.id,
          pieces: piecesCount,
          roster_text: rosterText,
          customer_note: note,
          players: finalPlayers,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not submit order.");
      setSuccess({ pieces: json.order?.total_pieces || totalPieces, jersey: selectedJersey.name });
      setPieces("");
      setRosterText("");
      setRows([{ ...EMPTY_PLAYER }]);
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit order.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <main className="portal-shell"><div className="portal-card portal-loading">Loading...</div></main>;
  }

  if (!data) {
    return (
      <main className="portal-shell">
        <div className="portal-card portal-auth">
          <p className="portal-eyebrow">OM SAI SPORTS</p>
          <h1 className="portal-title">Regular Order</h1>
          <p className="portal-copy">Enter your 4-digit PIN to place a new order.</p>
          <form onSubmit={login} className="portal-form">
            <label className="portal-label" htmlFor="pin">
              <LockKeyhole size={16} /> 4-digit PIN
            </label>
            <input
              id="pin"
              className="portal-input portal-pin"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="••••"
              required
            />
            {error ? <p className="portal-error">{error}</p> : null}
            <button className="portal-btn portal-btn-primary" type="submit" disabled={authenticating || pin.length !== 4}>
              {authenticating ? "Checking..." : "Open Order Form"}
              <ChevronRight size={18} />
            </button>
          </form>
          <p className="portal-foot">Permanent link for registered customers only.</p>
        </div>
      </main>
    );
  }

  if (success) {
    return (
      <main className="portal-shell">
        <div className="portal-card portal-success">
          <div className="portal-success-icon"><CheckCircle2 size={34} /></div>
          <p className="portal-eyebrow">ORDER RECEIVED</p>
          <h1 className="portal-title">Thank you, {data.customer.name}</h1>
          <p className="portal-copy">
            Your order for <strong>{success.jersey}</strong> has been sent.
            {success.pieces ? ` Total pieces: ${success.pieces}.` : ""}
          </p>
          <div className="portal-success-actions">
            <button className="portal-btn portal-btn-primary" onClick={() => setSuccess(null)}>
              Place another order
            </button>
            <button className="portal-btn portal-btn-ghost" onClick={logout}>
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="portal-shell">
      <div className="portal-wrap">
        <header className="portal-topbar">
          <div>
            <p className="portal-eyebrow">OM SAI SPORTS</p>
            <h1 className="portal-title">New Order</h1>
            <p className="portal-copy"><UserRound size={14} /> {data.customer.name}</p>
          </div>
          <button className="portal-btn portal-btn-ghost" onClick={logout}><LogOut size={16} /> Logout</button>
        </header>

        <form onSubmit={submit} className="portal-grid">
          <section className="portal-card">
            <div className="portal-card-head">
              <span className="portal-step">01</span>
              <div>
                <h2>Select Jersey</h2>
                <p>Your saved jerseys only.</p>
              </div>
            </div>
            <div className="portal-jersey-grid">
              {data.jerseys.length === 0 ? (
                <p className="portal-muted">No jersey assigned yet. Please contact OM SAI SPORTS.</p>
              ) : (
                data.jerseys.map((jersey) => (
                  <button
                    key={jersey.id}
                    type="button"
                    className={`portal-jersey ${selectedJerseyId === jersey.id ? "is-selected" : ""}`}
                    onClick={() => setSelectedJerseyId(jersey.id)}
                  >
                    <div className="portal-jersey-media">
                      {jersey.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={jersey.image_url} alt={jersey.name} loading="lazy" />
                      ) : (
                        <div className="portal-jersey-fallback"><Shirt size={28} /></div>
                      )}
                    </div>
                    <div className="portal-jersey-meta">
                      <strong>{jersey.name}</strong>
                      <span>{jersey.model === "round" ? "Round neck" : "Collar"}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>

          <section className="portal-card">
            <div className="portal-card-head">
              <span className="portal-step">02</span>
              <div>
                <h2>Pieces</h2>
                <p>Total jerseys needed. All jerseys are half sleeve.</p>
              </div>
            </div>
            <div className="portal-counts">
              <label className="portal-field">
                <span>Total pieces</span>
                <input
                  className="portal-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={pieces}
                  onChange={(e) => setPieces(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="0"
                />
              </label>
              <div className="portal-total" aria-live="polite">
                <Package size={18} />
                <div>
                  <strong>{totalPieces}</strong>
                  <span>{piecesCount || !totalPieces ? "Total pieces" : "From roster"}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="portal-card portal-card-wide">
            <div className="portal-card-head">
              <span className="portal-step">03</span>
              <div>
                <h2>Roster</h2>
                <p>
                  {numberOnly ? "Numbers only on this jersey. " : "Add player rows or paste the list. "}
                  Example: <code>{numberOnly ? "16 38" : "GRANTH 16 38"}</code>
                </p>
              </div>
            </div>

            <div className="portal-roster-table">
              <div className={`portal-roster-head${numberOnly ? " is-number-only" : ""}`}>
                {numberOnly ? null : <span>Name</span>}
                <span>Number</span><span>Size</span><span />
              </div>
              {rows.map((row, index) => (
                <div className={`portal-roster-row${numberOnly ? " is-number-only" : ""}`} key={index}>
                  {numberOnly ? null : (
                    <input className="portal-input" value={row.player_name} onChange={(e) => updateRow(index, "player_name", e.target.value)} placeholder="Player name" aria-label="Player name" />
                  )}
                  <input className="portal-input" inputMode="numeric" value={row.jersey_number} onChange={(e) => updateRow(index, "jersey_number", e.target.value)} placeholder="16" aria-label="Jersey number" />
                  <input className="portal-input" inputMode="numeric" value={row.size} onChange={(e) => updateRow(index, "size", e.target.value)} placeholder="38 / M" aria-label="Size" />
                  <button type="button" className="portal-row-remove" onClick={() => removeRow(index)} aria-label="Remove row"><X size={14} /></button>
                </div>
              ))}
            </div>
            <button type="button" className="portal-btn portal-btn-ghost portal-add-row" onClick={addRow}><Plus size={15} /> {numberOnly ? "Add row" : "Add player"}</button>

            <label className="portal-field portal-field-full">
              <span>Or paste list</span>
              <textarea
                className="portal-input portal-textarea"
                rows={4}
                value={rosterText}
                onChange={(e) => setRosterText(e.target.value)}
                placeholder={numberOnly ? "16 38\n7 36\n..." : "GRANTH 16 38\nARJUN 7 36\n..."}
              />
            </label>

            {parsedPreview.length > 0 ? (
              <div className="portal-preview">
                <p className="portal-preview-title">Preview ({parsedPreview.length} {numberOnly ? "entries" : "players"})</p>
                <div className="portal-preview-list">
                  {parsedPreview.slice(0, 12).map((p, i) => (
                    <span key={i} className="portal-preview-chip">{[p.player_name, p.jersey_number, p.size].filter(Boolean).join(" ")}</span>
                  ))}
                  {parsedPreview.length > 12 ? <span className="portal-preview-chip">+{parsedPreview.length - 12} more</span> : null}
                </div>
              </div>
            ) : null}
          </section>

          <section className="portal-card portal-card-wide">
            <div className="portal-card-head">
              <span className="portal-step">04</span>
              <div>
                <h2>Note & Submit</h2>
                <p>Any extra instruction for this order.</p>
              </div>
            </div>
            <label className="portal-field portal-field-full">
              <span>Note (optional)</span>
              <textarea className="portal-input portal-textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Delivery date / special instruction..." />
            </label>
            {error ? <p className="portal-error">{error}</p> : null}
            <button type="submit" className="portal-btn portal-btn-primary portal-submit" disabled={submitting || !selectedJersey}>
              {submitting ? "Sending order..." : "Send Order"}
              <ChevronRight size={18} />
            </button>
          </section>
        </form>
      </div>
    </main>
  );
}

