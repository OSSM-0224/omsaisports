"use client";

import { useEffect, useRef } from "react";
import { Download, LoaderCircle, PenLine, ReceiptText, Trash2, X } from "lucide-react";
import { computeTotal, formatINR, isReferenceInvoice, type InvoiceDocument } from "@/lib/invoice";
import Pagination, { usePagination } from "@/components/Pagination";

const HISTORY_PAGE_SIZE = 10;

type Props = {
  open: boolean;
  invoices: InvoiceDocument[];
  activeId: string | null;
  busyPdfId: string | null;
  busyDeleteId: string | null;
  onClose: () => void;
  onOpen: (invoice: InvoiceDocument) => void;
  onDownload: (invoice: InvoiceDocument) => void;
  onDelete: (invoice: InvoiceDocument) => void;
};

export default function InvoiceHistoryDrawer({
  open,
  invoices,
  activeId,
  busyPdfId,
  busyDeleteId,
  onClose,
  onOpen,
  onDownload,
  onDelete,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pager = usePagination(invoices.length, HISTORY_PAGE_SIZE);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="invoice-history-dialog"
      aria-labelledby="invoice-history-title"
      onClose={onClose}
      onCancel={onClose}
    >
      <header className="invoice-history-head">
        <div>
          <h2 id="invoice-history-title">Saved invoices</h2>
          <p>
            {invoices.length} {invoices.length === 1 ? "invoice" : "invoices"} · open one to edit or reprint
          </p>
        </div>
        <button type="button" className="invoice-icon-btn" onClick={onClose} aria-label="Close saved invoices">
          <X size={18} />
        </button>
      </header>

      <div className="invoice-history-list">
        {invoices.length === 0 ? (
          <div className="invoice-history-empty">
            <ReceiptText size={22} />
            <strong>No saved invoices yet</strong>
            <p>Save your first invoice and it will stay here for reprints and edits.</p>
          </div>
        ) : (
          invoices.slice(pager.start, pager.end).map((invoice) => {
            const active = activeId === invoice.id;
            const reference = isReferenceInvoice(invoice);
            const pdfBusy = busyPdfId === invoice.id;
            const deleteBusy = busyDeleteId === invoice.id;
            const total = computeTotal(invoice.items, invoice.transport);

            return (
              <article key={invoice.id} className={`invoice-history-row ${active ? "is-active" : ""}`}>
                <button
                  type="button"
                  className="invoice-history-main"
                  onClick={() => onOpen(invoice)}
                  aria-label={`Open invoice ${invoice.number} for ${invoice.buyerName}`}
                >
                  <span className="invoice-history-topline">
                    <strong className="invoice-history-number">{invoice.number}</strong>
                    <span className="invoice-history-buyer">{invoice.buyerName}</span>
                  </span>
                  <span className="invoice-history-meta">
                    <span>{invoice.date}</span>
                    <span>{formatINR(total, true)}</span>
                  </span>
                  <span className="invoice-history-badges">
                    {reference ? <span className="invoice-tag">Reference record</span> : null}
                    {active ? <span className="invoice-tag invoice-tag--active">Editing now</span> : null}
                    {!reference && !active ? (
                      <span className="invoice-tag invoice-tag--ghost">
                        <PenLine size={11} aria-hidden="true" /> Open
                      </span>
                    ) : null}
                  </span>
                </button>
                <div className="invoice-history-actions">
                  <button
                    type="button"
                    className="invoice-icon-btn"
                    onClick={() => onDownload(invoice)}
                    disabled={pdfBusy || deleteBusy}
                    aria-label={`Download PDF for invoice ${invoice.number}`}
                    title="Download PDF"
                  >
                    {pdfBusy ? <LoaderCircle size={16} className="invoice-spin" /> : <Download size={16} />}
                  </button>
                  {!reference ? (
                    <button
                      type="button"
                      className="invoice-icon-btn invoice-icon-btn--danger"
                      onClick={() => onDelete(invoice)}
                      disabled={deleteBusy || pdfBusy}
                      aria-label={`Delete invoice ${invoice.number}`}
                      title="Delete invoice"
                    >
                      {deleteBusy ? <LoaderCircle size={16} className="invoice-spin" /> : <Trash2 size={16} />}
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })
        )}
      </div>

      <Pagination
        className="invoice-history-pager"
        page={pager.page}
        pageCount={pager.pageCount}
        onChange={pager.setPage}
        total={invoices.length}
        from={invoices.length === 0 ? 0 : pager.start + 1}
        to={pager.end}
        label="invoices"
      />
    </dialog>
  );
}
