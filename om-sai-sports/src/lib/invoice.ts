export const INVOICE_STORAGE_KEYS = {
  saved: "oss_invoices_v1",
  draft: "oss_invoice_draft_v1",
  rates: "oss_invoice_rates_v1",
  sequence: "oss_invoice_sequence_v1",
} as const;

export const MAX_INVOICE_QTY = 99999;
export const MAX_INVOICE_RATE = 99999999;
export const REFERENCE_INVOICE_NUMBER = 221;
export const REFERENCE_INVOICE_ID = "00000000-0000-4000-8000-000000000221";

export function isReferenceInvoice(doc: Pick<InvoiceDocument, "id"> | null | undefined): boolean {
  return !!doc && doc.id === REFERENCE_INVOICE_ID;
}

export const BUSINESS = {
  name: "OM SAI SPORTS",
  addressLines: ["Sheetaldhara CHS,", "plot no.:28, sec 7,", "Kamothe, Navi Mumbai"],
  phone: "Cont- 9920200218",
  email: "yashmhatre1975@gmail.com",
  pan: "",
  bank: {
    acName: "OM SAI SPORTS",
    bankName: "Union Bank Kamothe",
    acNo: "566601010050656",
    branchIfsc: "Kamothe – IFS –UBIN0556661",
  },
  declaration:
    "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.",
} as const;

export const INVOICE_REFERENCE_FIELDS = [
  "Delivery Note",
  "Mode/ Terms of Payment",
  "Supplier's Ref.",
  "Other Reference(s)",
  "Buyer's Order No.",
  "Dated",
  "Dispatch Document No.",
  "Delivery Note Date",
  "Dispatched through",
  "Destination",
  "Terms of Delivery",
] as const;

export type ProductGroupId = "jersey" | "more";
export type ProductGlyphKind = "allover" | "front" | "frontback" | "tee" | "cap" | "pant" | "kit";

export type ProductDef = {
  id: string;
  label: string;
  description: string;
  hint: string;
  rate: number | null;
  group: ProductGroupId;
  glyph: ProductGlyphKind;
};

export const PRODUCT_GROUPS: { id: ProductGroupId; label: string; products: ProductDef[] }[] = [
  {
    id: "jersey",
    label: "Jersey",
    products: [
      {
        id: "all-over-sublimation",
        label: "All Over Sublimation Jersey",
        description: "All Over Sublimation Jersey",
        hint: "Full print",
        rate: null,
        group: "jersey",
        glyph: "allover",
      },
      {
        id: "front-sublimation",
        label: "Front Sublimation Jersey",
        description: "Front Sublimation Jersey",
        hint: "Front panel",
        rate: null,
        group: "jersey",
        glyph: "front",
      },
      {
        id: "front-back-sublimation",
        label: "Front & Back Sublimation Jersey",
        description: "Front & Back Sublimation Jersey",
        hint: "Front + back",
        rate: null,
        group: "jersey",
        glyph: "frontback",
      },
    ],
  },
  {
    id: "more",
    label: "More items",
    products: [
      {
        id: "tshirt",
        label: "T-Shirt",
        description: "T-Shirt",
        hint: "Round neck",
        rate: null,
        group: "more",
        glyph: "tee",
      },
      {
        id: "cap",
        label: "Cap",
        description: "Cap",
        hint: "Headwear",
        rate: null,
        group: "more",
        glyph: "cap",
      },
      {
        id: "pant",
        label: "Pant",
        description: "Pant",
        hint: "Track pant",
        rate: 600,
        group: "more",
        glyph: "pant",
      },
      {
        id: "cricket-kit",
        label: "Cricket Kit",
        description: "Cricket Kits T-shirt With Pants",
        hint: "T-shirt + Pant",
        rate: 1000,
        group: "more",
        glyph: "kit",
      },
    ],
  },
];

export const PRODUCTS = PRODUCT_GROUPS.flatMap((group) => group.products);

export function getProduct(id: string): ProductDef | undefined {
  return PRODUCTS.find((product) => product.id === id);
}

export type InvoiceItem = {
  id: string;
  productId: string;
  description: string;
  hsn: string;
  qty: number;
  rate: number;
  per: string;
  custom?: boolean;
};

export type InvoiceTransport = {
  enabled: boolean;
  amount: number;
};

export type InvoiceDocument = {
  id: string;
  number: string;
  date: string;
  buyerName: string;
  buyerAddress: string;
  items: InvoiceItem[];
  transport?: InvoiceTransport;
  createdAt: string;
  updatedAt: string;
};

export type InvoiceDraft = InvoiceDocument & {
  savedId: string | null;
};

export type InvoiceValidationCode = "buyer" | "no-items" | "qty" | "rate" | "description" | "transport" | "total";

export type InvoiceValidationIssue = {
  code: InvoiceValidationCode;
  message: string;
  itemId?: string;
};

export function createId(prefix = "inv"): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `${prefix}-${crypto.randomUUID()}`;
    }
  } catch {
    // Fall through to the time-based id.
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function parseInvoiceNumber(value: unknown): number {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits) return 0;
  const parsed = Number(digits);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 0;
}

export function formatInvoiceNumber(value: number): string {
  return String(Math.max(1, Math.floor(Number.isFinite(value) ? value : 1))).padStart(4, "0");
}

export function nextInvoiceNumber(lastIssued: number): string {
  return formatInvoiceNumber(Math.max(REFERENCE_INVOICE_NUMBER, Math.floor(lastIssued)) + 1);
}

export function todayInvoiceDate(now = new Date()): string {
  const day = String(now.getDate()).padStart(2, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${day}-${month}-${now.getFullYear()}`;
}

export function createEmptyDraft(number: string, date = todayInvoiceDate()): InvoiceDraft {
  const now = new Date().toISOString();
  return {
    id: createId("inv"),
    number,
    date,
    buyerName: "",
    buyerAddress: "",
    items: [],
    transport: { enabled: false, amount: 0 },
    createdAt: now,
    updatedAt: now,
    savedId: null,
  };
}

export function draftToRecord(draft: InvoiceDraft): InvoiceDocument {
  return {
    id: draft.id,
    number: draft.number,
    date: draft.date,
    buyerName: draft.buyerName,
    buyerAddress: draft.buyerAddress,
    items: draft.items.map((item) => ({ ...item })),
    transport: { enabled: draft.transport?.enabled === true, amount: draft.transport?.amount ?? 0 },
    createdAt: draft.createdAt,
    updatedAt: new Date().toISOString(),
  };
}

export function createProductItem(product: ProductDef, rate: number): InvoiceItem {
  return {
    id: createId("item"),
    productId: product.id,
    description: product.description,
    hsn: "",
    qty: 1,
    rate: rate > 0 ? rate : 0,
    per: "1",
  };
}

export function createCustomItem(): InvoiceItem {
  return {
    id: createId("item"),
    productId: "custom",
    description: "",
    hsn: "",
    qty: 1,
    rate: 0,
    per: "1",
    custom: true,
  };
}

export function computeLineAmount(qty: number, rate: number): number {
  const q = Number.isFinite(qty) ? Math.max(0, qty) : 0;
  const r = Number.isFinite(rate) ? Math.max(0, rate) : 0;
  return Math.round(q * r * 100) / 100;
}

export function computeTransportAmount(transport?: InvoiceTransport | null): number {
  if (!transport?.enabled) return 0;
  const amount = Number(transport.amount);
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(Math.min(amount, MAX_INVOICE_RATE) * 100) / 100;
}

export function computeTotal(items: InvoiceItem[], transport?: InvoiceTransport | null): number {
  const total =
    items.reduce((sum, item) => sum + computeLineAmount(item.qty, item.rate), 0) +
    computeTransportAmount(transport);
  return Math.round(total * 100) / 100;
}

export function computeTotalQty(items: InvoiceItem[]): number {
  return items.reduce((sum, item) => sum + (Number.isFinite(item.qty) ? Math.max(0, Math.floor(item.qty)) : 0), 0);
}

const AMOUNT_FORMATTER = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const RATE_FORMATTER = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

export function formatAmount(value: number): string {
  return AMOUNT_FORMATTER.format(Number.isFinite(value) ? value : 0);
}

export function formatRate(rate: number): string {
  if (!Number.isFinite(rate)) return "0";
  return Number.isInteger(rate) ? String(rate) : RATE_FORMATTER.format(rate);
}

export function formatINR(value: number, alwaysDecimals = false): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (alwaysDecimals || !Number.isInteger(safe)) {
    return `₹${AMOUNT_FORMATTER.format(safe)}`;
  }
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(safe)}`;
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigitWords(value: number): string {
  if (value < 20) return ONES[value] ?? "";
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return `${TENS[tens] ?? ""}${ones ? ` ${ONES[ones]}` : ""}`.trim();
}

function threeDigitWords(value: number): string {
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  const parts: string[] = [];
  if (hundreds) parts.push(`${ONES[hundreds]} Hundred`);
  if (rest) parts.push(twoDigitWords(rest));
  return parts.join(" ");
}

function indianWords(value: number): string {
  if (value <= 0) return "Zero";
  let rest = Math.floor(value);
  const parts: string[] = [];

  const crore = Math.floor(rest / 10000000);
  rest %= 10000000;
  if (crore) parts.push(`${indianWords(crore)} Crore`);

  const lakh = Math.floor(rest / 100000);
  rest %= 100000;
  if (lakh) parts.push(`${twoDigitWords(lakh)} Lakh`);

  const thousand = Math.floor(rest / 1000);
  rest %= 1000;
  if (thousand) parts.push(`${twoDigitWords(thousand)} Thousand`);

  if (rest) parts.push(threeDigitWords(rest));
  return parts.join(" ");
}

export function amountInWords(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.abs(amount) : 0;
  const totalPaise = Math.round(safe * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;

  if (!rupees && !paise) return "Zero Only";
  if (!rupees) return `${indianWords(paise)} Paise Only`;
  if (!paise) return `${indianWords(rupees)} Only`;
  return `${indianWords(rupees)} And ${indianWords(paise)} Paise Only`;
}

export function validateInvoice(
  doc: Pick<InvoiceDocument, "buyerName" | "items" | "transport">,
): InvoiceValidationIssue | null {
  if (!doc.buyerName.trim()) {
    return { code: "buyer", message: "Enter the buyer's name first." };
  }
  if (!doc.items.length) {
    return { code: "no-items", message: "Add at least one product using the buttons above." };
  }

  for (const item of doc.items) {
    const label = item.description.trim() || "this item";
    if (!item.description.trim()) {
      return { code: "description", itemId: item.id, message: "Give the custom item a name." };
    }
    if (!Number.isFinite(item.qty) || item.qty < 1) {
      return { code: "qty", itemId: item.id, message: `Set a quantity for ${label}.` };
    }
    if (item.qty > MAX_INVOICE_QTY) {
      return { code: "qty", itemId: item.id, message: `Quantity for ${label} cannot be more than ${MAX_INVOICE_QTY}.` };
    }
    if (!Number.isFinite(item.rate) || item.rate <= 0) {
      return { code: "rate", itemId: item.id, message: `Set a rate for ${label}.` };
    }
    if (item.rate > MAX_INVOICE_RATE) {
      return { code: "rate", itemId: item.id, message: `Rate for ${label} is too large.` };
    }
  }

  if (doc.transport?.enabled) {
    const amount = doc.transport.amount;
    if (!Number.isFinite(amount) || amount <= 0) {
      return { code: "transport", message: "Set the transportation charge amount or turn it off." };
    }
    if (amount > MAX_INVOICE_RATE) {
      return { code: "transport", message: "Transportation charge is too large." };
    }
  }

  const total = computeTotal(doc.items, doc.transport);
  if (!Number.isFinite(total) || total > 999999999999) {
    return { code: "total", message: "This invoice total is too large to print." };
  }

  return null;
}

export const SAMPLE_INVOICE: InvoiceDocument = {
  id: REFERENCE_INVOICE_ID,
  number: "0221",
  date: "11-12-2026",
  buyerName: "Vishwajyot High School",
  buyerAddress: "Kharghar",
  items: [
    {
      id: "reference-item-1",
      productId: "cricket-kit",
      description: "Cricket Kits T-shirt With Pants",
      hsn: "",
      qty: 29,
      rate: 1000,
      per: "1",
    },
    {
      id: "reference-item-2",
      productId: "pant",
      description: "Pant",
      hsn: "",
      qty: 1,
      rate: 600,
      per: "1",
    },
  ],
  createdAt: "2026-12-11T00:00:00.000Z",
  updatedAt: "2026-12-11T00:00:00.000Z",
};

export function readStoredJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStoredJson(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function cleanString(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function sanitizeItem(raw: unknown): InvoiceItem | null {
  const row = asRecord(raw);
  if (!row) return null;
  const description = cleanString(row.description, 160);
  if (!description) return null;
  const custom = row.custom === true || String(row.productId) === "custom";
  return {
    id: cleanString(row.id, 100) || createId("item"),
    productId: cleanString(row.productId, 80) || (custom ? "custom" : "custom"),
    description,
    hsn: cleanString(row.hsn, 32),
    qty: Math.floor(clampNumber(row.qty, 1, MAX_INVOICE_QTY, 1)),
    rate: clampNumber(row.rate, 0, MAX_INVOICE_RATE, 0),
    per: cleanString(row.per, 12) || "1",
    ...(custom ? { custom: true } : {}),
  };
}

export function sanitizeTransport(raw: unknown): InvoiceTransport {
  const row = asRecord(raw);
  if (!row) return { enabled: false, amount: 0 };
  const enabled = row.enabled === true;
  const amount = clampNumber(row.amount, 0, MAX_INVOICE_RATE, 0);
  return { enabled, amount: Math.round(amount * 100) / 100 };
}

export function sanitizeInvoiceItems(raw: unknown): InvoiceItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(sanitizeItem).filter((item): item is InvoiceItem => item !== null);
}

export function sanitizeInvoiceDocument(raw: unknown): InvoiceDocument | null {
  const row = asRecord(raw);
  if (!row) return null;
  const number = cleanString(row.number, 24);
  const date = cleanString(row.date, 24);
  if (!number || !date) return null;
  const items = Array.isArray(row.items)
    ? row.items.map(sanitizeItem).filter((item): item is InvoiceItem => item !== null)
    : [];
  const now = new Date().toISOString();
  return {
    id: cleanString(row.id, 100) || createId("inv"),
    number,
    date,
    buyerName: cleanString(row.buyerName, 160),
    buyerAddress: cleanString(row.buyerAddress, 180),
    items,
    transport: sanitizeTransport(row.transport),
    createdAt: cleanString(row.createdAt, 40) || now,
    updatedAt: cleanString(row.updatedAt, 40) || now,
  };
}

export function sanitizeSavedInvoices(raw: unknown): InvoiceDocument[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(sanitizeInvoiceDocument).filter((doc): doc is InvoiceDocument => doc !== null);
}

export function sanitizeDraft(raw: unknown): InvoiceDraft | null {
  const doc = sanitizeInvoiceDocument(raw);
  if (!doc) return null;
  const row = asRecord(raw);
  const savedId = cleanString(row?.savedId, 100) || null;
  return { ...doc, savedId };
}

export function sanitizeRateBook(raw: unknown): Record<string, number> {
  const row = asRecord(raw);
  if (!row) return {};
  const next: Record<string, number> = {};
  for (const [key, value] of Object.entries(row)) {
    const id = cleanString(key, 80);
    const rate = Number(value);
    if (id && Number.isFinite(rate) && rate > 0 && rate <= MAX_INVOICE_RATE) {
      next[id] = Math.round(rate * 100) / 100;
    }
  }
  return next;
}
