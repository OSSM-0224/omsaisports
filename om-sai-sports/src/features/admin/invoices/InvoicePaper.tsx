import {
  BUSINESS,
  INVOICE_REFERENCE_FIELDS,
  amountInWords,
  computeLineAmount,
  computeTotal,
  formatAmount,
  formatRate,
  type InvoiceDocument,
} from "@/lib/invoice";

type Props = {
  doc: InvoiceDocument;
};

export default function InvoicePaper({ doc }: Props) {
  const total = computeTotal(doc.items, doc.transport);
  const hasBuyer = doc.buyerName.trim().length > 0;
  const transportAmount =
    doc.transport?.enabled && Number.isFinite(doc.transport.amount) && doc.transport.amount > 0
      ? doc.transport.amount
      : 0;

  return (
    <div className="invoice-paper-frame">
      <article className="invoice-paper" aria-label={`Invoice ${doc.number} preview`}>
        <img
          className="ip-watermark"
          src="/brand/oss-shield.png"
          alt=""
          aria-hidden="true"
          width={280}
          height={349}
        />
        <header className="ip-header">
          <img
            className="ip-logo"
            src="/brand/oss-logo-full.png"
            alt="OM SAI SPORTS"
            width={760}
            height={453}
          />
          <div className="ip-company">
            <h2>{BUSINESS.name}</h2>
            <p>
              {BUSINESS.addressLines[0]} {BUSINESS.addressLines[1]}
            </p>
            <p>{BUSINESS.addressLines[2]}</p>
            <p>{BUSINESS.phone}</p>
            <p>{BUSINESS.email}</p>
          </div>
        </header>

        <div className="ip-rule" aria-hidden="true" />

        <section className="ip-meta" aria-label="Invoice number and date">
          <div className="ip-meta-card ip-meta-card--dark">
            <span>Invoice No.</span>
            <strong>{doc.number}</strong>
          </div>
          <div className="ip-meta-card">
            <span>Dated</span>
            <strong>{doc.date}</strong>
          </div>
          <div className="ip-wordmark">
            INVOICE
            <i aria-hidden="true" />
          </div>
        </section>

        <section className="ip-grid" aria-label="Buyer and reference details">
          <div className="ip-buyer">
            <span className="ip-buyer-label">Buyer</span>
            <div className="ip-buyer-body">
              <strong className={hasBuyer ? "" : "is-placeholder"}>
                {hasBuyer ? doc.buyerName : "Buyer name"}
              </strong>
              {doc.buyerAddress.trim() ? <span>{doc.buyerAddress}</span> : null}
            </div>
          </div>
          <div className="ip-refs">
            {INVOICE_REFERENCE_FIELDS.filter((label) => label !== "Terms of Delivery").map((label) => (
              <div className="ip-ref" key={label}>
                {label}
              </div>
            ))}
            <div className="ip-ref ip-ref--wide">Terms of Delivery</div>
          </div>
        </section>

        <table className="ip-table">
          <colgroup>
            <col style={{ width: "6.1%" }} />
            <col style={{ width: "39.4%" }} />
            <col style={{ width: "9.1%" }} />
            <col style={{ width: "9.9%" }} />
            <col style={{ width: "11%" }} />
            <col style={{ width: "6.4%" }} />
            <col style={{ width: "18.1%" }} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="ip-center ip-sr-head">
                Sr.
                <br />
                No.
              </th>
              <th scope="col" className="ip-desc-head">
                Description of Goods
              </th>
              <th scope="col" className="ip-center">
                HSN/SAC
              </th>
              <th scope="col" className="ip-right">
                Quantity
              </th>
              <th scope="col" className="ip-right">
                Rate
              </th>
              <th scope="col" className="ip-center">
                Per
              </th>
              <th scope="col" className="ip-right">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {doc.items.length === 0 && transportAmount <= 0 ? (
              <tr className="ip-empty-row">
                <td colSpan={7}>Tap product buttons to add line items</td>
              </tr>
            ) : (
              <>
                {doc.items.map((item, index) => {
                  const amount = computeLineAmount(item.qty, item.rate);
                  return (
                    <tr key={item.id}>
                      <td className="ip-center ip-sr-cell">{index + 1}</td>
                      <td className="ip-desc-cell">
                        <span className={item.description.trim() ? "" : "is-placeholder"}>
                          {item.description.trim() || "Item description"}
                        </span>
                      </td>
                      <td className="ip-center">{item.hsn}</td>
                      <td className="ip-right ip-strong">{item.qty > 0 ? item.qty : 0}</td>
                      <td className="ip-right">{item.rate > 0 ? formatRate(item.rate) : "—"}</td>
                      <td className="ip-center">{item.per || "1"}</td>
                      <td className="ip-right ip-strong">{formatAmount(amount)}</td>
                    </tr>
                  );
                })}
                {transportAmount > 0 ? (
                  <tr>
                    <td className="ip-center ip-sr-cell">{doc.items.length + 1}</td>
                    <td className="ip-desc-cell">
                      <span>Transportation</span>
                    </td>
                    <td className="ip-center"></td>
                    <td className="ip-right ip-strong">1</td>
                    <td className="ip-right">{formatRate(transportAmount)}</td>
                    <td className="ip-center">1</td>
                    <td className="ip-right ip-strong">{formatAmount(transportAmount)}</td>
                  </tr>
                ) : null}
              </>
            )}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={6} className="ip-total-label">
                Total
              </td>
              <td className="ip-right ip-total-value">{formatAmount(total)}</td>
            </tr>
          </tfoot>
        </table>

        <div className="ip-words">
          <span>Tax Amount (in words) :</span>
          <strong>{total > 0 ? amountInWords(total) : "—"}</strong>
        </div>

        <footer className="ip-footer">
          <div className="ip-footer-left">
            <div className="ip-pan">
              <span>Company&apos;s PAN :</span>
              <i aria-hidden="true" />
            </div>
            <div className="ip-declaration">
              <h4>Declaration</h4>
              <p>{BUSINESS.declaration}</p>
            </div>
          </div>
          <div className="ip-footer-right">
            <h4>Company&apos;s Bank Details</h4>
            <dl className="ip-bank">
              <div>
                <dt>A/c Name</dt>
                <dd>: {BUSINESS.bank.acName}</dd>
              </div>
              <div>
                <dt>Bank Name</dt>
                <dd>: {BUSINESS.bank.bankName}</dd>
              </div>
              <div>
                <dt>A/c No.</dt>
                <dd>: {BUSINESS.bank.acNo}</dd>
              </div>
              <div>
                <dt>Branch &amp; IFS Code</dt>
                <dd>: {BUSINESS.bank.branchIfsc}</dd>
              </div>
            </dl>
            <div className="ip-signatory">
              <span>For Omsai Sports</span>
              <span>Authorised Signatory</span>
            </div>
          </div>
        </footer>

        <div className="ip-computer">This is a Computer Generated Invoice</div>
      </article>
    </div>
  );
}
