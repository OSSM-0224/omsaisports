import { readFile } from "node:fs/promises";
import path from "node:path";
import { GState, jsPDF } from "jspdf";
import {
  BUSINESS,
  amountInWords,
  computeLineAmount,
  computeTotal,
  formatAmount,
  formatRate,
  type InvoiceDocument,
  type InvoiceItem,
} from "./invoice";

type RGB = [number, number, number];

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = 34;
const CW = PAGE_W - M * 2;
const X_RIGHT = M + CW;
const ROW_LIMIT = 548;

const PAPER: RGB = [255, 253, 249];
const INK: RGB = [23, 33, 28];
const BODY: RGB = [60, 72, 64];
const MUTED: RGB = [86, 98, 90];
const LINE: RGB = [212, 203, 187];
const LINE_SOFT: RGB = [233, 227, 216];
const TINT: RGB = [246, 241, 231];
const ROW_TINT: RGB = [250, 246, 238];
const WHITE: RGB = [255, 255, 255];
const ACCENT: RGB = [255, 106, 19];
const ACCENT_SOFT: RGB = [255, 243, 233];
const ACCENT_TEXT: RGB = [148, 64, 13];
const WARM_LABEL: RGB = [255, 199, 168];

const FONT_REGULAR = "Barlow";
const FONT_MEDIUM = "BarlowMed";
const FONT_SEMI = "BarlowSemi";
const FONT_BOLD = "BarlowBold";

type PdfAssets = {
  logo: string;
  watermark: string;
  fonts: { file: string; family: string; base64: string }[];
};

let assetPromise: Promise<PdfAssets> | null = null;

function loadAssets(): Promise<PdfAssets> {
  if (!assetPromise) {
    assetPromise = (async () => {
      const publicDir = path.join(process.cwd(), "public");
      const fontFiles = [
        { file: "Barlow-Regular.ttf", family: FONT_REGULAR },
        { file: "Barlow-Medium.ttf", family: FONT_MEDIUM },
        { file: "Barlow-SemiBold.ttf", family: FONT_SEMI },
        { file: "Barlow-Bold.ttf", family: FONT_BOLD },
      ];
      const [logoBuffer, watermarkBuffer, ...fontBuffers] = await Promise.all([
        readFile(path.join(publicDir, "brand", "oss-logo-full.png")),
        readFile(path.join(publicDir, "brand", "oss-shield.png")),
        ...fontFiles.map((font) => readFile(path.join(publicDir, "fonts", font.file))),
      ]);
      return {
        logo: `data:image/png;base64,${logoBuffer.toString("base64")}`,
        watermark: `data:image/png;base64,${watermarkBuffer.toString("base64")}`,
        fonts: fontFiles.map((font, index) => ({
          file: font.file,
          family: font.family,
          base64: fontBuffers[index].toString("base64"),
        })),
      };
    })();
  }
  return assetPromise;
}

function setFill(pdf: jsPDF, color: RGB) {
  pdf.setFillColor(color[0], color[1], color[2]);
}

function setStroke(pdf: jsPDF, color: RGB) {
  pdf.setDrawColor(color[0], color[1], color[2]);
}

function setText(pdf: jsPDF, color: RGB) {
  pdf.setTextColor(color[0], color[1], color[2]);
}

function useFont(pdf: jsPDF, family: string, size: number) {
  pdf.setFont(family, "normal");
  pdf.setFontSize(size);
}

function paintPage(pdf: jsPDF) {
  setFill(pdf, PAPER);
  pdf.rect(0, 0, PAGE_W, PAGE_H, "F");
}

function drawWatermark(pdf: jsPDF, shield: string) {
  const logoW = 230;
  const logoH = (logoW * 349) / 280;
  const logoX = (PAGE_W - logoW) / 2;
  const logoY = (PAGE_H - logoH) / 2;

  pdf.saveGraphicsState();
  pdf.setGState(new GState({ opacity: 0.075 }));
  pdf.addImage(shield, "PNG", logoX, logoY, logoW, logoH, undefined, "FAST");
  pdf.restoreGraphicsState();
}

function safeLines(pdf: jsPDF, text: string, width: number): string[] {
  const lines = pdf.splitTextToSize(text, width);
  if (Array.isArray(lines)) return lines.length ? lines : [""];
  return [String(lines)];
}

function drawTopRule(pdf: jsPDF, y: number) {
  setStroke(pdf, LINE);
  pdf.setLineWidth(0.6);
  pdf.line(M, y, X_RIGHT, y);
  setFill(pdf, ACCENT);
  pdf.roundedRect(M, y - 1.2, 46, 2.4, 1.2, 1.2, "F");
}

function drawBrandHeader(pdf: jsPDF, logo: string) {
  const logoW = 118;
  const logoH = (logoW * 453) / 760;
  pdf.addImage(logo, "PNG", M, 28, logoW, logoH, undefined, "FAST");

  useFont(pdf, FONT_BOLD, 20);
  setText(pdf, INK);
  pdf.text(BUSINESS.name, X_RIGHT, 47, { align: "right" });

  useFont(pdf, FONT_REGULAR, 8.6);
  setText(pdf, BODY);
  pdf.text(`${BUSINESS.addressLines[0]} ${BUSINESS.addressLines[1]}`, X_RIGHT, 61, { align: "right" });
  pdf.text(BUSINESS.addressLines[2], X_RIGHT, 73, { align: "right" });
  pdf.text(BUSINESS.phone, X_RIGHT, 87, { align: "right" });
  pdf.text(BUSINESS.email, X_RIGHT, 99, { align: "right" });

  drawTopRule(pdf, 112);
}

function drawMetaStrip(pdf: jsPDF, doc: InvoiceDocument) {
  const top = 123;
  const h = 40;

  setFill(pdf, INK);
  pdf.roundedRect(M, top, 152, h, 6, 6, "F");
  useFont(pdf, FONT_SEMI, 6.4);
  setText(pdf, WARM_LABEL);
  pdf.text("INVOICE NO.", M + 12, top + 14, { charSpace: 1.1 });
  useFont(pdf, FONT_BOLD, 17);
  setText(pdf, WHITE);
  pdf.text(doc.number, M + 12, top + 33.5);

  const dateX = M + 162;
  setFill(pdf, TINT);
  setStroke(pdf, LINE);
  pdf.setLineWidth(0.7);
  pdf.roundedRect(dateX, top, 144, h, 6, 6, "FD");
  useFont(pdf, FONT_SEMI, 6.4);
  setText(pdf, MUTED);
  pdf.text("DATED", dateX + 12, top + 14, { charSpace: 1.1 });
  useFont(pdf, FONT_SEMI, 12.5);
  setText(pdf, INK);
  pdf.text(doc.date, dateX + 12, top + 32.5);

  useFont(pdf, FONT_BOLD, 25);
  setText(pdf, INK);
  const wordmark = "INVOICE";
  pdf.text(wordmark, X_RIGHT, top + 29, { align: "right", charSpace: 1.4 });
  setFill(pdf, ACCENT);
  pdf.roundedRect(X_RIGHT - 64, top + 34.5, 64, 2.6, 1.3, 1.3, "F");
}

function drawRefCell(pdf: jsPDF, x: number, y: number, w: number, h: number, label: string) {
  setFill(pdf, TINT);
  pdf.rect(x, y, w, 16, "F");
  setStroke(pdf, LINE);
  pdf.setLineWidth(0.6);
  pdf.rect(x, y, w, h, "S");
  useFont(pdf, FONT_MEDIUM, 7.3);
  setText(pdf, MUTED);
  pdf.text(label, x + 8, y + 10.8);
}

function drawReferenceGrid(pdf: jsPDF, doc: InvoiceDocument) {
  const top = 177;
  const gridH = 200;
  const leftW = 240;
  const rightX = M + leftW;
  const rightW = CW - leftW;
  const halfW = rightW / 2;

  // Buyer block
  setFill(pdf, TINT);
  pdf.rect(M, top, leftW, 16, "F");
  setStroke(pdf, LINE);
  pdf.setLineWidth(0.8);
  pdf.rect(M, top, leftW, gridH, "S");
  useFont(pdf, FONT_MEDIUM, 7.3);
  setText(pdf, MUTED);
  pdf.text("Buyer", M + 10, top + 10.8);

  useFont(pdf, FONT_SEMI, 12.6);
  const nameLines = safeLines(pdf, doc.buyerName || " ", leftW - 28);
  useFont(pdf, FONT_REGULAR, 9.2);
  const addressLines = doc.buyerAddress ? safeLines(pdf, doc.buyerAddress, leftW - 28) : [];
  const nameLineH = 16;
  const addressLineH = 12.5;
  const contentH =
    nameLines.length * nameLineH +
    (addressLines.length ? 4 + addressLines.length * addressLineH : 0);
  const contentTop = top + 16 + (gridH - 16 - contentH) / 2;

  let nameY = contentTop + 12.4;
  useFont(pdf, FONT_SEMI, 12.6);
  setText(pdf, INK);
  for (const line of nameLines) {
    pdf.text(line, M + 14, nameY);
    nameY += nameLineH;
  }
  if (addressLines.length) {
    let addressY = nameY + 1;
    useFont(pdf, FONT_REGULAR, 9.2);
    setText(pdf, MUTED);
    for (const line of addressLines) {
      pdf.text(line, M + 14, addressY);
      addressY += addressLineH;
    }
  }

  // Reference boxes on the right
  const rows: { h: number; cells: string[] }[] = [
    { h: 40, cells: ["Delivery Note", "Mode/ Terms of Payment"] },
    { h: 40, cells: ["Supplier's Ref.", "Other Reference(s)"] },
    { h: 30, cells: ["Buyer's Order No.", "Dated"] },
    { h: 30, cells: ["Dispatch Document No.", "Delivery Note Date"] },
    { h: 30, cells: ["Dispatched through", "Destination"] },
    { h: 30, cells: ["Terms of Delivery"] },
  ];

  let rowY = top;
  for (const row of rows) {
    if (row.cells.length === 1) {
      drawRefCell(pdf, rightX, rowY, rightW, row.h, row.cells[0]);
    } else {
      drawRefCell(pdf, rightX, rowY, halfW, row.h, row.cells[0]);
      drawRefCell(pdf, rightX + halfW, rowY, rightW - halfW, row.h, row.cells[1]);
    }
    rowY += row.h;
  }

  // Crisp outer frame
  setStroke(pdf, LINE);
  pdf.setLineWidth(0.8);
  pdf.rect(M, top, CW, gridH, "S");
}

const COLS = [
  { key: "sr", label: "Sr. No.", width: 32, align: "center" as const },
  { key: "desc", label: "Description of Goods", width: 208, align: "left" as const },
  { key: "hsn", label: "HSN/SAC", width: 48, align: "center" as const },
  { key: "qty", label: "Quantity", width: 52, align: "right" as const },
  { key: "rate", label: "Rate", width: 58, align: "right" as const },
  { key: "per", label: "Per", width: 34, align: "center" as const },
  { key: "amount", label: "Amount", width: 95.28, align: "right" as const },
];

const COL_X: number[] = [];
{
  let cursor = M;
  for (const col of COLS) {
    COL_X.push(cursor);
    cursor += col.width;
  }
}

const DESC_COL_X = COL_X[1];
const DESC_COL_W = COLS[1].width;

function colTextX(pdf: jsPDF, colIndex: number, text: string): number {
  const col = COLS[colIndex];
  const x = COL_X[colIndex];
  if (col.align === "left") return x + 8;
  if (col.align === "right") return x + col.width - 8;
  if (col.align === "center") return x + col.width / 2;
  return x;
}

function drawTableHeader(pdf: jsPDF, top: number) {
  const h = 26;
  setFill(pdf, INK);
  pdf.roundedRect(M, top, CW, h + 4, 5, 5, "F");
  pdf.rect(M, top + h - 4, CW, 4, "F");

  useFont(pdf, FONT_SEMI, 7.2);
  setText(pdf, WHITE);
  COLS.forEach((col, index) => {
    const x = COL_X[index];
    if (col.key === "sr") {
      pdf.text("Sr.", x + col.width / 2, top + 10.6, { align: "center" });
      pdf.text("No.", x + col.width / 2, top + 19.4, { align: "center" });
      return;
    }
    const textX = col.align === "left" ? x + 8 : col.align === "right" ? x + col.width - 8 : x + col.width / 2;
    pdf.text(col.label, textX, top + 15.6, { align: col.align });
  });
}

function drawContinuationHeader(pdf: jsPDF, doc: InvoiceDocument, logo: string): number {
  const logoW = 72;
  const logoH = (logoW * 453) / 760;
  pdf.addImage(logo, "PNG", M, 26, logoW, logoH, undefined, "FAST");

  useFont(pdf, FONT_BOLD, 12.5);
  setText(pdf, INK);
  pdf.text(BUSINESS.name, X_RIGHT, 41, { align: "right" });
  useFont(pdf, FONT_MEDIUM, 8.4);
  setText(pdf, MUTED);
  pdf.text(`Invoice No. ${doc.number}  ·  Dated ${doc.date}  ·  Continued`, X_RIGHT, 56, {
    align: "right",
  });

  drawTopRule(pdf, 78);
  return 90;
}

function drawItemRow(pdf: jsPDF, item: InvoiceItem, index: number, y: number, hideQtyPer = false): number {
  useFont(pdf, FONT_REGULAR, 9.2);
  const descLines = safeLines(pdf, item.description, DESC_COL_W - 16);
  const lineH = 11.4;
  const rowH = Math.max(34, descLines.length * lineH + 16);

  setFill(pdf, index % 2 === 0 ? WHITE : ROW_TINT);
  pdf.rect(M, y, CW, rowH, "F");

  // Horizontal row divider
  setStroke(pdf, LINE_SOFT);
  pdf.setLineWidth(0.5);
  pdf.line(M, y + rowH, X_RIGHT, y + rowH);

  // Light vertical column guides
  for (let i = 1; i < COLS.length; i += 1) {
    const x = COL_X[i];
    pdf.line(x, y, x, y + rowH);
  }

  // Sr. No.
  useFont(pdf, FONT_MEDIUM, 9);
  setText(pdf, INK);
  pdf.text(String(index + 1), colTextX(pdf, 0, ""), y + rowH / 2 + 3.2, { align: "center" });

  // Description
  useFont(pdf, FONT_REGULAR, 9.2);
  setText(pdf, INK);
  const firstBaseline = y + rowH / 2 - ((descLines.length - 1) * lineH) / 2 + 3.2;
  descLines.forEach((line, lineIndex) => {
    pdf.text(line, DESC_COL_X + 8, firstBaseline + lineIndex * lineH);
  });

  // HSN/SAC (kept blank, matches the reference invoice)
  if (item.hsn) {
    useFont(pdf, FONT_REGULAR, 9);
    setText(pdf, INK);
    pdf.text(item.hsn, colTextX(pdf, 2, item.hsn), y + rowH / 2 + 3.2, { align: "center" });
  }

  const centerBaseline = y + rowH / 2 + 3.2;

  // Quantity (skipped for flat charges like transportation)
  if (!hideQtyPer) {
    useFont(pdf, FONT_MEDIUM, 9.2);
    setText(pdf, INK);
    pdf.text(String(item.qty), colTextX(pdf, 3, ""), centerBaseline, { align: "right" });
  }

  // Rate
  useFont(pdf, FONT_REGULAR, 9.2);
  pdf.text(formatRate(item.rate), colTextX(pdf, 4, ""), centerBaseline, { align: "right" });

  // Per (skipped for flat charges like transportation)
  if (!hideQtyPer) {
    useFont(pdf, FONT_REGULAR, 8.8);
    setText(pdf, BODY);
    pdf.text(item.per || "1", colTextX(pdf, 5, ""), centerBaseline, { align: "center" });
  }

  // Amount
  useFont(pdf, FONT_SEMI, 9.4);
  setText(pdf, INK);
  pdf.text(formatAmount(computeLineAmount(item.qty, item.rate)), colTextX(pdf, 6, ""), centerBaseline, {
    align: "right",
  });

  return rowH;
}

function drawTotalBar(pdf: jsPDF, y: number, total: number) {
  const h = 28;
  setFill(pdf, INK);
  pdf.roundedRect(M, y, CW, h, 5, 5, "F");
  pdf.rect(M, y, CW, 6, "F");
  setFill(pdf, ACCENT);
  pdf.rect(M, y, CW, 2.1, "F");

  useFont(pdf, FONT_SEMI, 9.4);
  setText(pdf, WHITE);
  pdf.text("Total", M + 14, y + 18.4);
  useFont(pdf, FONT_BOLD, 12.2);
  pdf.text(formatAmount(total), X_RIGHT - 14, y + 18.7, { align: "right" });
  return h;
}

function drawWordsCard(pdf: jsPDF, y: number, total: number): number {
  const words = amountInWords(total);
  useFont(pdf, FONT_SEMI, 10);
  const lines = safeLines(pdf, words, CW - 30);
  const lineH = 12.5;
  const cardH = 34 + (lines.length - 1) * lineH;

  setFill(pdf, ACCENT_SOFT);
  pdf.roundedRect(M, y, CW, cardH, 6, 6, "F");
  setFill(pdf, ACCENT);
  pdf.roundedRect(M, y, 4, cardH, 2, 2, "F");

  useFont(pdf, FONT_SEMI, 7.2);
  setText(pdf, ACCENT_TEXT);
  pdf.text("Tax Amount (in words) :", M + 15, y + 12);

  useFont(pdf, FONT_SEMI, 10);
  setText(pdf, INK);
  lines.forEach((line, index) => {
    pdf.text(line, M + 15, y + 26 + index * lineH);
  });

  return cardH;
}

function drawBottomBlock(pdf: jsPDF, y: number) {
  const leftW = 250;
  const rightX = M + 288;
  const rightW = X_RIGHT - rightX;

  // Company PAN (blank, matching the reference invoice)
  useFont(pdf, FONT_SEMI, 7.8);
  setText(pdf, MUTED);
  pdf.text("Company's PAN :", M, y + 8);
  setStroke(pdf, LINE);
  pdf.setLineWidth(0.6);
  pdf.line(M + 92, y + 10, M + leftW, y + 10);

  // Declaration
  useFont(pdf, FONT_BOLD, 9.2);
  setText(pdf, INK);
  pdf.text("Declaration", M, y + 31);
  const headingWidth = pdf.getTextWidth("Declaration");
  setFill(pdf, ACCENT);
  pdf.rect(M, y + 34, Math.max(24, headingWidth * 0.42), 1.6, "F");

  useFont(pdf, FONT_REGULAR, 8.4);
  setText(pdf, BODY);
  const declarationLines = safeLines(pdf, BUSINESS.declaration, leftW);
  declarationLines.forEach((line, index) => {
    pdf.text(line, M, y + 47 + index * 11.8);
  });

  // Bank details
  useFont(pdf, FONT_BOLD, 9.4);
  setText(pdf, INK);
  pdf.text("Company's Bank Details", rightX, y + 8);

  const bankRows: [string, string][] = [
    ["A/c Name", BUSINESS.bank.acName],
    ["Bank Name", BUSINESS.bank.bankName],
    ["A/c No.", BUSINESS.bank.acNo],
    ["Branch & IFS Code", BUSINESS.bank.branchIfsc],
  ];
  const labelX = rightX;
  const valueX = rightX + 104;
  bankRows.forEach(([label, value], index) => {
    const rowY = y + 24 + index * 13.6;
    useFont(pdf, FONT_REGULAR, 8.2);
    setText(pdf, MUTED);
    pdf.text(label, labelX, rowY);
    useFont(pdf, FONT_MEDIUM, 8.2);
    setText(pdf, INK);
    pdf.text(`: ${value}`, valueX, rowY);
  });

  // Signature box
  const sigW = 186;
  const sigH = 50;
  const sigX = X_RIGHT - sigW;
  const sigY = y + 24 + 4 * 13.6 + 9;
  setFill(pdf, PAPER);
  setStroke(pdf, LINE);
  pdf.setLineWidth(0.7);
  pdf.roundedRect(sigX, sigY, sigW, sigH, 6, 6, "FD");

  useFont(pdf, FONT_MEDIUM, 8.6);
  setText(pdf, INK);
  pdf.text("For Omsai Sports", X_RIGHT - 11, sigY + 15, { align: "right" });
  pdf.text("Authorised Signatory", X_RIGHT - 11, sigY + 41, { align: "right" });

  return sigY + sigH - y;
}

function drawFooter(pdf: jsPDF) {
  const label = "This is a Computer Generated Invoice";
  const y = PAGE_H - 25;
  useFont(pdf, FONT_MEDIUM, 7.4);
  setText(pdf, MUTED);
  pdf.text(label, PAGE_W / 2, y, { align: "center" });

  const textW = pdf.getTextWidth(label);
  const gap = 14;
  const lineLen = 34;
  setStroke(pdf, LINE);
  pdf.setLineWidth(0.6);
  pdf.line(PAGE_W / 2 - textW / 2 - gap - lineLen, y - 2.5, PAGE_W / 2 - textW / 2 - gap, y - 2.5);
  pdf.line(PAGE_W / 2 + textW / 2 + gap, y - 2.5, PAGE_W / 2 + textW / 2 + gap + lineLen, y - 2.5);
}

export async function buildInvoicePdf(doc: InvoiceDocument): Promise<Uint8Array> {
  const assets = await loadAssets();
  const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait", compress: true });
  pdf.setProperties({
    title: `Invoice ${doc.number} - ${BUSINESS.name}`,
    author: BUSINESS.name,
    subject: `Invoice ${doc.number}`,
    creator: "OM SAI SPORTS Invoice Desk",
  });

  for (const font of assets.fonts) {
    pdf.addFileToVFS(font.file, font.base64);
    pdf.addFont(font.file, font.family, "normal");
  }

  paintPage(pdf);
  drawWatermark(pdf, assets.watermark);
  drawBrandHeader(pdf, assets.logo);
  drawMetaStrip(pdf, doc);
  drawReferenceGrid(pdf, doc);

  let tableTop = 393;
  drawTableHeader(pdf, tableTop);
  let y = tableTop + 26;

  // Transportation is printed as its own line only when it has been turned on.
  const transportAmount =
    doc.transport?.enabled && Number.isFinite(doc.transport.amount) && doc.transport.amount > 0
      ? doc.transport.amount
      : 0;
  const rows: { item: InvoiceItem; index: number; hideQtyPer?: boolean }[] = doc.items.map((item, index) => ({
    item,
    index,
  }));
  if (transportAmount > 0) {
    rows.push({
      item: {
        id: "transportation",
        productId: "transportation",
        description: "Transportation",
        hsn: "",
        qty: 1,
        rate: transportAmount,
        per: "1",
      },
      index: doc.items.length,
      // Flat charge: no quantity and no "per" — only rate and amount make sense.
      hideQtyPer: true,
    });
  }

  for (const { item, index, hideQtyPer } of rows) {
    useFont(pdf, FONT_REGULAR, 9.2);
    const descLines = safeLines(pdf, item.description, DESC_COL_W - 16);
    const rowH = Math.max(34, descLines.length * 11.4 + 16);

    if (y + rowH > ROW_LIMIT) {
      drawFooter(pdf);
      pdf.addPage();
      paintPage(pdf);
      drawWatermark(pdf, assets.watermark);
      tableTop = drawContinuationHeader(pdf, doc, assets.logo);
      drawTableHeader(pdf, tableTop);
      y = tableTop + 26;
    }

    const drawnH = drawItemRow(pdf, item, index, y, hideQtyPer);
    y += drawnH;
  }

  // Table frame bottom line
  setStroke(pdf, LINE);
  pdf.setLineWidth(0.8);
  pdf.line(M, y, X_RIGHT, y);

  const total = computeTotal(doc.items, doc.transport);
  const totalH = drawTotalBar(pdf, y, total);
  const wordsTop = y + totalH + 10;
  const wordsH = drawWordsCard(pdf, wordsTop, total);
  drawBottomBlock(pdf, wordsTop + wordsH + 14);
  drawFooter(pdf);

  return new Uint8Array(pdf.output("arraybuffer"));
}
