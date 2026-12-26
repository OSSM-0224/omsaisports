"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  CircleAlert,
  FileDown,
  FilePlus2,
  History,
  LoaderCircle,
  LockKeyhole,
  Minus,
  Plus,
  ReceiptText,
  RotateCcw,
  Save,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import AdminGate from "../AdminGate";
import AdminShell from "@/components/admin/AdminShell";
import { AdminTile, AdminTileHead } from "@/components/admin/AdminTile";
import {
  MAX_INVOICE_QTY,
  MAX_INVOICE_RATE,
  PRODUCT_GROUPS,
  REFERENCE_INVOICE_NUMBER,
  amountInWords,
  computeLineAmount,
  computeTotal,
  createCustomItem,
  createEmptyDraft,
  createProductItem,
  formatAmount,
  formatINR,
  getProduct,
  isReferenceInvoice,
  nextInvoiceNumber,
  todayInvoiceDate,
  validateInvoice,
  type InvoiceDocument,
  type InvoiceDraft,
  type InvoiceItem,
  type ProductDef,
} from "@/lib/invoice";
import InvoiceHistoryDrawer from "./InvoiceHistoryDrawer";
import InvoicePaper from "./InvoicePaper";
import InvoiceProductGlyph from "./InvoiceProductGlyph";
import "./invoice-designer.scss";

type SettingsPayload = {
  lastNumber: number;
  nextNumber: string;
  rateBook: Record<string, number>;
};

type Notice = {
  tone: "success" | "error";
  text: string;
};

class ApiError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function snapshot(
  doc: Pick<InvoiceDocument, "number" | "date" | "buyerName" | "buyerAddress" | "items" | "transport">,
): string {
  return JSON.stringify({
    number: doc.number,
    date: doc.date,
    buyerName: doc.buyerName,
    buyerAddress: doc.buyerAddress,
    items: doc.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      description: item.description,
      hsn: item.hsn,
      qty: item.qty,
      rate: item.rate,
      per: item.per,
      custom: item.custom === true,
    })),
    transport: doc.transport?.enabled
      ? { enabled: true, amount: doc.transport.amount }
      : { enabled: false, amount: 0 },
  });
}

function sortInvoices(list: InvoiceDocument[]): InvoiceDocument[] {
  return [...list].sort((a, b) => {
    const left = a.createdAt || "";
    const right = b.createdAt || "";
    if (left === right) return b.number.localeCompare(a.number);
    return left < right ? 1 : -1;
  });
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function InvoicesAdmin() {
  return <AdminGate>{() => <InvoiceDesk />}</AdminGate>;
}

function InvoiceDesk() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [setupError, setSetupError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const [saved, setSaved] = useState<InvoiceDocument[]>([]);
  const [settings, setSettings] = useState<SettingsPayload | null>(null);
  const [rateBook, setRateBook] = useState<Record<string, number>>({});
  const [draft, setDraft] = useState<InvoiceDraft | null>(null);
  const [baseline, setBaseline] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    (async () => {
      try {
        const res = await fetch("/api/admin/invoices", { cache: "no-store" });
        const payload = (await res.json().catch(() => ({}))) as {
          invoices?: InvoiceDocument[];
          settings?: SettingsPayload;
          error?: string;
        };
        if (!res.ok) throw new ApiError(payload.error || "Could not load invoices.", res.status);
        if (!payload.settings) throw new ApiError("Invoice settings were missing from the server response.", 500);
        if (cancelled) return;
        const invoices = Array.isArray(payload.invoices) ? payload.invoices : [];
        setSaved(sortInvoices(invoices));
        setSettings(payload.settings);
        setRateBook(payload.settings.rateBook ?? {});
        const fresh = createEmptyDraft(payload.settings.nextNumber, todayInvoiceDate());
        setDraft(fresh);
        setBaseline(snapshot(fresh));
        setSetupError(false);
      } catch (err) {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "Could not load invoices.");
        setSetupError(err instanceof ApiError && err.status === 503);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  useEffect(() => {
    if (!notice || notice.tone !== "success") return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const dirty = !!draft && baseline !== null && snapshot(draft) !== baseline;
  const locked = busy === "save" || busy === "pdf";
  const busyPdfId = busy?.startsWith("pdf:") ? busy.slice(4) : null;
  const busyDeleteId = busy?.startsWith("delete:") ? busy.slice(7) : null;
  const total = draft ? computeTotal(draft.items, draft.transport) : 0;
  const transportOn = draft?.transport?.enabled === true;
  const transportAmount = draft?.transport?.amount ?? 0;

  function clearErrorNotice() {
    setNotice((prev) => (prev && prev.tone === "error" ? null : prev));
  }

  function startNew(nextSettings?: SettingsPayload | null) {
    const activeSettings = nextSettings ?? settings;
    const number =
      activeSettings?.nextNumber ?? nextInvoiceNumber(activeSettings?.lastNumber ?? REFERENCE_INVOICE_NUMBER);
    const fresh = createEmptyDraft(number, todayInvoiceDate());
    setDraft(fresh);
    setBaseline(snapshot(fresh));
    setNotice(null);
  }

  function applySavedResult(invoice: InvoiceDocument, nextSettings: SettingsPayload) {
    setSettings(nextSettings);
    setRateBook(nextSettings.rateBook ?? {});
    setSaved((prev) =>
      sortInvoices(
        prev.some((item) => item.id === invoice.id)
          ? prev.map((item) => (item.id === invoice.id ? invoice : item))
          : [invoice, ...prev],
      ),
    );
  }

  async function persistDraft(current: InvoiceDraft): Promise<InvoiceDocument> {
    const existingId = current.savedId;
    const res = await fetch(existingId ? `/api/admin/invoices/${existingId}` : "/api/admin/invoices", {
      method: existingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        number: current.number,
        date: current.date,
        buyerName: current.buyerName,
        buyerAddress: current.buyerAddress,
        items: current.items,
        transport: current.transport ?? { enabled: false, amount: 0 },
      }),
    });
    const payload = (await res.json().catch(() => ({}))) as {
      invoice?: InvoiceDocument;
      settings?: SettingsPayload;
      error?: string;
    };
    if (!res.ok) throw new ApiError(payload.error || "Could not save the invoice.", res.status);
    if (!payload.invoice || !payload.settings) {
      throw new ApiError("The server returned an incomplete invoice.", 500);
    }

    const invoice = payload.invoice;
    applySavedResult(invoice, payload.settings);
    const nextDraft: InvoiceDraft = {
      ...invoice,
      items: invoice.items.map((item) => ({ ...item })),
      savedId: invoice.id,
    };
    setDraft(nextDraft);
    setBaseline(snapshot(invoice));
    return invoice;
  }

  async function handleSave() {
    if (!draft || busy) return;
    const issue = validateInvoice(draft);
    if (issue) {
      setNotice({ tone: "error", text: issue.message });
      return;
    }
    if (draft.savedId && !dirty) {
      setNotice({ tone: "success", text: `Invoice ${draft.number} is already saved.` });
      return;
    }

    setBusy("save");
    try {
      const invoice = await persistDraft(draft);
      setNotice({ tone: "success", text: `Invoice ${invoice.number} saved.` });
    } catch (err) {
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Could not save the invoice." });
    } finally {
      setBusy(null);
    }
  }

  async function handleDownloadPdf() {
    const current = draft;
    if (!current || busy) return;
    const issue = validateInvoice(current);
    if (issue) {
      setNotice({ tone: "error", text: issue.message });
      return;
    }

    const alreadySaved = !!current.savedId && !dirty;
    setBusy("pdf");
    try {
      const invoice = alreadySaved ? current : await persistDraft(current);
      const res = await fetch(`/api/admin/invoices/${invoice.id}/pdf`, { cache: "no-store" });
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { error?: string };
        throw new ApiError(payload.error || "Could not build the PDF.", res.status);
      }
      const blob = await res.blob();
      saveBlob(blob, `Invoice-${invoice.number}.pdf`);
      setNotice({
        tone: "success",
        text: alreadySaved
          ? `Invoice ${invoice.number} PDF downloaded.`
          : `Invoice ${invoice.number} saved and PDF downloaded.`,
      });
    } catch (err) {
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Could not download the PDF." });
    } finally {
      setBusy(null);
    }
  }

  async function handleDownloadSavedPdf(invoice: InvoiceDocument) {
    if (busy) return;
    setBusy(`pdf:${invoice.id}`);
    try {
      const res = await fetch(`/api/admin/invoices/${invoice.id}/pdf`, { cache: "no-store" });
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { error?: string };
        throw new ApiError(payload.error || "Could not build the PDF.", res.status);
      }
      const blob = await res.blob();
      saveBlob(blob, `Invoice-${invoice.number}.pdf`);
      setNotice({ tone: "success", text: `Invoice ${invoice.number} PDF downloaded.` });
    } catch (err) {
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Could not download the PDF." });
    } finally {
      setBusy(null);
    }
  }

  function handleOpenInvoice(invoice: InvoiceDocument) {
    if (dirty && !window.confirm("Discard unsaved changes and open this invoice?")) return;
    const next: InvoiceDraft = {
      ...invoice,
      items: invoice.items.map((item) => ({ ...item })),
      savedId: invoice.id,
    };
    setDraft(next);
    setBaseline(snapshot(next));
    setHistoryOpen(false);
    setNotice(null);
  }

  function handleNewInvoice() {
    if (dirty && !window.confirm("Discard unsaved changes and start a new invoice?")) return;
    startNew();
    setHistoryOpen(false);
  }

  async function handleDeleteInvoice(invoice: InvoiceDocument) {
    if (isReferenceInvoice(invoice) || busy) return;
    if (!window.confirm(`Delete invoice ${invoice.number}? This cannot be undone.`)) return;
    setBusy(`delete:${invoice.id}`);
    try {
      const res = await fetch(`/api/admin/invoices/${invoice.id}`, { method: "DELETE" });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new ApiError(payload.error || "Could not delete the invoice.", res.status);
      setSaved((prev) => prev.filter((item) => item.id !== invoice.id));
      if (draft?.savedId === invoice.id) startNew();
      setNotice({ tone: "success", text: `Invoice ${invoice.number} deleted.` });
    } catch (err) {
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Could not delete the invoice." });
    } finally {
      setBusy(null);
    }
  }

  function updateItem(id: string, patch: Partial<InvoiceItem>) {
    setDraft((prev) =>
      prev ? { ...prev, items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) } : prev,
    );
    clearErrorNotice();
  }

  function addProduct(product: ProductDef) {
    if (locked) return;
    setDraft((prev) => {
      if (!prev) return prev;
      const existing = prev.items.find((item) => !item.custom && item.productId === product.id);
      if (existing) {
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.id === existing.id
              ? { ...item, qty: Math.min(MAX_INVOICE_QTY, Math.max(1, item.qty || 0) + 1) }
              : item,
          ),
        };
      }
      const presetRate = rateBook[product.id] ?? product.rate ?? 0;
      return { ...prev, items: [...prev.items, createProductItem(product, presetRate)] };
    });
    clearErrorNotice();
  }

  function addCustomItem() {
    if (locked) return;
    setDraft((prev) => (prev ? { ...prev, items: [...prev.items, createCustomItem()] } : prev));
    clearErrorNotice();
  }

  function removeItem(id: string) {
    setDraft((prev) => (prev ? { ...prev, items: prev.items.filter((item) => item.id !== id) } : prev));
    clearErrorNotice();
  }

  function changeRate(id: string, raw: string) {
    const item = draft?.items.find((entry) => entry.id === id);
    const parsed = raw === "" ? 0 : Number(raw);
    const rate = Number.isFinite(parsed)
      ? Math.min(MAX_INVOICE_RATE, Math.max(0, Math.round(parsed * 100) / 100))
      : 0;
    updateItem(id, { rate });
    if (item && !item.custom && item.productId !== "custom" && rate > 0) {
      setRateBook((prev) => ({ ...prev, [item.productId]: rate }));
    }
  }

  function toggleTransport() {
    if (locked) return;
    setDraft((prev) => {
      if (!prev) return prev;
      const current = prev.transport ?? { enabled: false, amount: 0 };
      return { ...prev, transport: { ...current, enabled: !current.enabled } };
    });
    clearErrorNotice();
  }

  function changeTransportAmount(raw: string) {
    const parsed = raw === "" ? 0 : Number(raw);
    const amount = Number.isFinite(parsed)
      ? Math.min(MAX_INVOICE_RATE, Math.max(0, Math.round(parsed * 100) / 100))
      : 0;
    setDraft((prev) => (prev ? { ...prev, transport: { enabled: true, amount } } : prev));
    clearErrorNotice();
  }

  const canSave = !!draft && !locked && (!draft.savedId || dirty);

  return (
    <AdminShell subtitle="Invoice desk" className="invoice-desk">
        {notice ? (
          <div
            className={`invoice-notice invoice-notice--${notice.tone}`}
            role={notice.tone === "error" ? "alert" : "status"}
          >
            {notice.tone === "error" ? (
              <CircleAlert size={17} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={17} aria-hidden="true" />
            )}
            <span>{notice.text}</span>
            <button
              type="button"
              className="admin-icon-btn invoice-notice-close"
              onClick={() => setNotice(null)}
              aria-label="Dismiss message"
            >
              <X size={14} />
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="admin-bento">
            <AdminTile variant="library">
              <div className="invoice-load-state" role="status">
                <span className="invoice-load-icon">
                  <LoaderCircle size={22} className="invoice-spin" />
                </span>
                <h1>Loading invoices...</h1>
                <p>Fetching your saved invoices and rate book.</p>
              </div>
            </AdminTile>
          </div>
        ) : !draft ? (
          <div className="admin-bento">
            <AdminTile variant="library">
              <div className="invoice-load-state" role="alert">
                <span className="invoice-load-icon">
                  <CircleAlert size={22} />
                </span>
                <h1>{setupError ? "One setup step left" : "Invoices couldn't load"}</h1>
                <p>{loadError || "Could not load invoices."}</p>
                {setupError ? (
                  <ol className="invoice-setup-steps">
                    <li>Open your Supabase project and go to the SQL Editor.</li>
                    <li>
                      Paste and run <code>supabase/invoices.sql</code>.
                    </li>
                    <li>Come back and tap Retry.</li>
                  </ol>
                ) : null}
                <button
                  type="button"
                  className="admin-btn admin-btn-primary"
                  onClick={() => {
                    setLoadError(null);
                    setRetryKey((key) => key + 1);
                  }}
                >
                  <RotateCcw size={16} /> Retry
                </button>
              </div>
            </AdminTile>
          </div>
        ) : (
          <>
            <div className="admin-bento">
              <AdminTile variant="hero" aria-label="Invoice desk overview">
                <div>
                  <p className="admin-eyebrow">OM SAI SPORTS / BILLING</p>
                  <h1 className="admin-hero-title">
                    Invoice
                    <br />
                    <span>desk.</span>
                  </h1>
                  <p className="admin-hero-copy">
                    Type the buyer&apos;s name, tap the products, and the invoice number and date fill themselves.
                    Save the record and download a print-ready PDF whenever you need it.
                  </p>
                </div>
                <div className="admin-hero-meta">
                  <span className="admin-meta-pill">
                    Invoice no.
                    <strong>{draft.number}</strong>
                  </span>
                  <span className="admin-meta-pill">
                    Saved
                    <strong>{saved.length}</strong>
                  </span>
                  <span className="admin-meta-pill">
                    Workspace
                    <strong>Invoices</strong>
                  </span>
                </div>
              </AdminTile>

              <AdminTile variant="stats" aria-label="Invoice summary">
                <div>
                  <p className="admin-stat-label">{draft.savedId ? "Editing invoice" : "Next invoice"}</p>
                  <p className="admin-stat-value">
                    {draft.number}
                    <sup>{draft.savedId ? "saved" : "draft"}</sup>
                  </p>
                </div>
                <div className="admin-stat-foot">
                  <div className="admin-stat-row">
                    <span>Date</span>
                    <span>{draft.date}</span>
                  </div>
                  <div className="admin-stat-row">
                    <span>Line items</span>
                    <span>{draft.items.length}</span>
                  </div>
                  <div className="admin-stat-row">
                    <span>Total</span>
                    <span>{formatINR(total, true)}</span>
                  </div>
                </div>
              </AdminTile>

              <AdminTile variant="form" className="invoice-builder-tile" aria-label="Invoice builder">
                <AdminTileHead
                  eyebrow={draft.savedId ? "Editing invoice" : "New invoice"}
                  title={draft.savedId ? `Invoice ${draft.number}` : "Build invoice"}
                  desc={
                    draft.savedId
                      ? "Saved record — update the buyer or products. Number and date stay unchanged."
                      : "Type the buyer's name, then tap products. Number and date fill themselves."
                  }
                  index="01 / BUILDER"
                >
                  <div className="invoice-builder-tools">
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      onClick={() => setHistoryOpen(true)}
                    >
                      <History size={14} /> Saved <span className="invoice-tool-count">{saved.length}</span>
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      onClick={handleNewInvoice}
                    >
                      <FilePlus2 size={14} /> New
                    </button>
                  </div>
                </AdminTileHead>

                <form
                  className="invoice-builder-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleSave();
                  }}
                  noValidate
                >
                    <fieldset className="invoice-form-fieldset" disabled={locked}>
                      <div className="admin-preview-meta invoice-meta-row">
                        <div className="admin-preview-chip">
                          <span className="admin-preview-chip-label">Invoice No.</span>
                          <div className="admin-preview-chip-value">
                            <strong>{draft.number}</strong>
                          </div>
                        </div>
                        <div className="admin-preview-chip">
                          <span className="admin-preview-chip-label">Dated</span>
                          <div className="admin-preview-chip-value">
                            <strong>{draft.date}</strong>
                          </div>
                        </div>
                        <div className="admin-preview-chip">
                          <span className="admin-preview-chip-label">Status</span>
                          <div className="admin-preview-chip-value">
                            <LockKeyhole size={13} aria-hidden="true" />
                            <code>{draft.savedId ? "Number & date locked" : "Auto number & date"}</code>
                          </div>
                        </div>
                      </div>

                      <section className="invoice-block" aria-labelledby="invoice-buyer-heading">
                        <div className="invoice-block-head">
                          <h2 id="invoice-buyer-heading">Buyer</h2>
                          <span className="admin-label-hint">Only this needs typing</span>
                        </div>
                        <div className="admin-form-grid">
                          <label className="admin-field admin-field-full">
                            <span className="admin-label">Buyer name</span>
                            <div className="invoice-buyer-field">
                              <UserRound size={17} aria-hidden="true" className="invoice-input-icon" />
                              <input
                                id="invoice-buyer-name"
                                className="admin-input invoice-buyer-input"
                                type="text"
                                value={draft.buyerName}
                                onChange={(event) => {
                                  const value = event.target.value;
                                  setDraft((prev) => (prev ? { ...prev, buyerName: value } : prev));
                                  clearErrorNotice();
                                }}
                                placeholder="e.g. Vishwajyot High School"
                                maxLength={160}
                                autoComplete="off"
                                autoFocus
                                aria-required="true"
                              />
                            </div>
                          </label>
                          <label className="admin-field admin-field-full">
                            <span className="admin-label">
                              City or branch <span className="admin-label-hint">Optional</span>
                            </span>
                            <input
                              id="invoice-buyer-address"
                              className="admin-input invoice-address-input"
                              type="text"
                              value={draft.buyerAddress}
                              onChange={(event) => {
                                const value = event.target.value;
                                setDraft((prev) => (prev ? { ...prev, buyerAddress: value } : prev));
                                clearErrorNotice();
                              }}
                              placeholder="e.g. Kharghar"
                              maxLength={180}
                              autoComplete="off"
                            />
                          </label>
                        </div>
                      </section>

                      <section className="invoice-block" aria-labelledby="invoice-products-heading">
                        <div className="invoice-block-head">
                          <h2 id="invoice-products-heading">Products</h2>
                          <span className="admin-label-hint">Tap to add · tap again for one more</span>
                        </div>
                        {PRODUCT_GROUPS.map((group) => (
                          <div className="invoice-product-group" key={group.id}>
                            <span className="invoice-product-group-title">{group.label}</span>
                            <div className="invoice-product-grid">
                              {group.products.map((product) => {
                                const inInvoice = draft.items
                                  .filter((item) => !item.custom && item.productId === product.id)
                                  .reduce((sum, item) => sum + Math.max(0, item.qty || 0), 0);
                                const knownRate = rateBook[product.id] ?? product.rate;
                                return (
                                  <button
                                    key={product.id}
                                    type="button"
                                    className={`invoice-product-btn ${inInvoice > 0 ? "is-added" : ""}`}
                                    onClick={() => addProduct(product)}
                                    aria-label={`Add ${product.label}${
                                      inInvoice > 0 ? `, ${inInvoice} already in invoice` : ""
                                    }`}
                                  >
                                    <span className="invoice-product-glyph">
                                      <InvoiceProductGlyph kind={product.glyph} />
                                    </span>
                                    <span className="invoice-product-text">
                                      <strong>{product.label}</strong>
                                      <span>
                                        {knownRate && knownRate > 0
                                          ? `${formatINR(knownRate)} · ${product.hint}`
                                          : product.hint}
                                      </span>
                                    </span>
                                    {inInvoice > 0 ? (
                                      <span className="invoice-product-count" aria-hidden="true">
                                        {inInvoice}
                                      </span>
                                    ) : (
                                      <Plus size={15} className="invoice-product-plus" aria-hidden="true" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="invoice-product-btn invoice-product-btn--custom"
                          onClick={addCustomItem}
                        >
                          <span className="invoice-product-glyph">
                            <InvoiceProductGlyph kind="custom" />
                          </span>
                          <span className="invoice-product-text">
                            <strong>Custom item</strong>
                            <span>Write your own description and rate</span>
                          </span>
                          <Plus size={15} className="invoice-product-plus" aria-hidden="true" />
                        </button>
                      </section>

                      <section className="invoice-block invoice-block--items" aria-labelledby="invoice-items-heading">
                        <div className="invoice-block-head">
                          <h2 id="invoice-items-heading">Line items</h2>
                          <span className="admin-label-hint">
                            {draft.items.length} {draft.items.length === 1 ? "line" : "lines"}
                          </span>
                        </div>
                        {draft.items.length === 0 ? (
                          <div className="invoice-empty">
                            <ReceiptText size={20} aria-hidden="true" />
                            <span>
                              No products yet. Tap any product button and it appears here and on the invoice.
                            </span>
                          </div>
                        ) : (
                          <ul className="invoice-items">
                            {draft.items.map((item, index) => {
                              const product = item.custom ? undefined : getProduct(item.productId);
                              const glyphKind = product?.glyph ?? "custom";
                              const lineAmount = computeLineAmount(item.qty, item.rate);
                              return (
                                <li className="invoice-item" key={item.id}>
                                  <div className="invoice-item-top">
                                    <span className="invoice-item-glyph">
                                      <InvoiceProductGlyph kind={glyphKind} size={18} />
                                    </span>
                                    <label htmlFor={`item-desc-${item.id}`} className="invoice-sr-only">
                                      Description for line {index + 1}
                                    </label>
                                    <input
                                      id={`item-desc-${item.id}`}
                                      className="invoice-item-desc"
                                      type="text"
                                      value={item.description}
                                      placeholder={
                                        item.custom ? "Describe this item (e.g. Practice kit)" : "Item description"
                                      }
                                      onChange={(event) => updateItem(item.id, { description: event.target.value })}
                                      maxLength={160}
                                      autoComplete="off"
                                      autoFocus={item.custom && !item.description}
                                    />
                                    <button
                                      type="button"
                                      className="invoice-item-remove"
                                      onClick={() => removeItem(item.id)}
                                      aria-label={`Remove ${item.description || "line"} from invoice`}
                                      title="Remove line"
                                    >
                                      <X size={15} />
                                    </button>
                                  </div>
                                  <div className="invoice-item-controls">
                                    <div className={`invoice-qty ${item.qty < 1 ? "is-missing" : ""}`}>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateItem(item.id, { qty: Math.max(1, item.qty - 1) })
                                        }
                                        disabled={item.qty <= 1}
                                        aria-label={`Decrease quantity for ${item.description || "line"}`}
                                      >
                                        <Minus size={14} />
                                      </button>
                                      <label htmlFor={`item-qty-${item.id}`} className="invoice-sr-only">
                                        Quantity for line {index + 1}
                                      </label>
                                      <input
                                        id={`item-qty-${item.id}`}
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={MAX_INVOICE_QTY}
                                        value={item.qty > 0 ? item.qty : ""}
                                        onChange={(event) => {
                                          const raw = event.target.value;
                                          const parsed = raw === "" ? 0 : Number.parseInt(raw, 10);
                                          const qty = Number.isFinite(parsed)
                                            ? Math.min(MAX_INVOICE_QTY, Math.max(0, parsed))
                                            : 0;
                                          updateItem(item.id, { qty });
                                        }}
                                        aria-invalid={item.qty < 1}
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateItem(item.id, {
                                            qty: Math.min(MAX_INVOICE_QTY, Math.max(0, item.qty) + 1),
                                          })
                                        }
                                        disabled={item.qty >= MAX_INVOICE_QTY}
                                        aria-label={`Increase quantity for ${item.description || "line"}`}
                                      >
                                        <Plus size={14} />
                                      </button>
                                    </div>
                                    <label className={`invoice-rate ${item.rate <= 0 ? "is-missing" : ""}`}>
                                      <span aria-hidden="true">₹</span>
                                      <input
                                        type="number"
                                        inputMode="decimal"
                                        min={1}
                                        max={MAX_INVOICE_RATE}
                                        step="any"
                                        value={item.rate > 0 ? item.rate : ""}
                                        placeholder="Rate"
                                        onChange={(event) => changeRate(item.id, event.target.value)}
                                        aria-label={`Rate for ${item.description || `line ${index + 1}`}`}
                                        aria-invalid={item.rate <= 0}
                                      />
                                    </label>
                                    {item.rate <= 0 ? <span className="invoice-rate-hint">Set rate</span> : null}
                                    <span className={`invoice-item-amount ${lineAmount <= 0 ? "is-zero" : ""}`}>
                                      {formatAmount(lineAmount)}
                                    </span>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </section>

                      <section className="invoice-block invoice-block--extras" aria-labelledby="invoice-extras-heading">
                        <div className="invoice-block-head">
                          <h2 id="invoice-extras-heading">Extras</h2>
                          <span className="admin-label-hint">
                            {transportOn ? "Added to the total and printed on the invoice" : "Off — hidden from the invoice and PDF"}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={`invoice-product-btn invoice-transport-btn ${transportOn ? "is-added" : ""}`}
                          onClick={toggleTransport}
                          aria-pressed={transportOn}
                        >
                          <span className="invoice-product-glyph">
                            <Truck size={17} aria-hidden="true" />
                          </span>
                          <span className="invoice-product-text">
                            <strong>Transportation charges</strong>
                            <span>
                              {transportOn
                                ? "Tap again to remove it from this invoice"
                                : "Tap to add transportation as its own line"}
                            </span>
                          </span>
                          <span className={`invoice-switch ${transportOn ? "is-on" : ""}`} aria-hidden="true">
                            <i />
                          </span>
                        </button>
                        {transportOn ? (
                          <div className="invoice-transport-amount">
                            <label className={`invoice-rate ${transportAmount <= 0 ? "is-missing" : ""}`}>
                              <span aria-hidden="true">₹</span>
                              <input
                                type="number"
                                inputMode="decimal"
                                min={1}
                                max={MAX_INVOICE_RATE}
                                step="any"
                                value={transportAmount > 0 ? transportAmount : ""}
                                placeholder="Amount"
                                onChange={(event) => changeTransportAmount(event.target.value)}
                                aria-label="Transportation charge amount"
                                aria-invalid={transportAmount <= 0}
                                autoFocus
                              />
                            </label>
                            {transportAmount <= 0 ? <span className="invoice-rate-hint">Set amount</span> : null}
                            <span className={`invoice-item-amount ${transportAmount <= 0 ? "is-zero" : ""}`}>
                              {formatAmount(transportAmount)}
                            </span>
                          </div>
                        ) : null}
                      </section>
                    </fieldset>

                  <div className="admin-form-actions invoice-action-bar">
                    <div className="invoice-total">
                      <span className="admin-stat-label">Total</span>
                      <strong>{formatINR(total, true)}</strong>
                      <small title={total > 0 ? amountInWords(total) : undefined}>
                        {total > 0 ? amountInWords(total) : "Add a product to begin"}
                      </small>
                    </div>
                    <div className="invoice-actions">
                      <button
                        type="submit"
                        className="admin-btn admin-btn-primary"
                        disabled={!canSave || locked}
                      >
                        {busy === "save" ? (
                          <LoaderCircle size={16} className="invoice-spin" />
                        ) : draft.savedId && !dirty ? (
                          <Check size={16} />
                        ) : (
                          <Save size={16} />
                        )}
                        {busy === "save"
                          ? "Saving..."
                          : !draft.savedId
                            ? "Save invoice"
                            : dirty
                              ? "Update invoice"
                              : "Saved"}
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-ghost"
                        onClick={() => void handleDownloadPdf()}
                        disabled={locked || draft.items.length === 0}
                      >
                        {busy === "pdf" ? (
                          <LoaderCircle size={16} className="invoice-spin" />
                        ) : (
                          <FileDown size={16} />
                        )}
                        {busy === "pdf" ? "Preparing..." : "Download PDF"}
                      </button>
                    </div>
                  </div>
                </form>
              </AdminTile>

              <AdminTile variant="preview" className="invoice-preview-tile" aria-label="Live invoice preview">
                <AdminTileHead
                  eyebrow="Live preview"
                  title="Invoice paper"
                  desc={`Invoice ${draft.number} · ${draft.date}`}
                  index="A4 · PDF READY"
                />
                <div className="admin-preview-stage invoice-preview-stage">
                  <div className="invoice-preview-scroll">
                    <InvoicePaper doc={draft} />
                  </div>
                </div>
              </AdminTile>
            </div>

            <InvoiceHistoryDrawer
              open={historyOpen}
              invoices={saved}
              activeId={draft.savedId}
              busyPdfId={busyPdfId}
              busyDeleteId={busyDeleteId}
              onClose={() => setHistoryOpen(false)}
              onOpen={handleOpenInvoice}
              onDownload={(invoice) => void handleDownloadSavedPdf(invoice)}
              onDelete={(invoice) => void handleDeleteInvoice(invoice)}
            />
          </>
        )}
    </AdminShell>
  );
}
