import { getSupabaseServer } from "./supabaseServer";
import {
  MAX_INVOICE_QTY,
  MAX_INVOICE_RATE,
  computeTotal,
  createId,
  formatInvoiceNumber,
  nextInvoiceNumber,
  parseInvoiceNumber,
  sanitizeInvoiceItems,
  sanitizeRateBook,
  sanitizeTransport,
  todayInvoiceDate,
  type InvoiceDocument,
  type InvoiceItem,
  type InvoiceTransport,
} from "./invoice";

const DEFAULT_LAST_NUMBER = 221;
const DEFAULT_RATE_BOOK: Record<string, number> = {
  "cricket-kit": 1000,
  pant: 600,
};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^(\d{2})-(\d{2})-(\d{4})$/;

export class InvoiceServiceError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "InvoiceServiceError";
    this.status = status;
  }
}

type InvoiceRow = {
  id: string;
  number: string;
  date: string;
  buyer_name: string;
  buyer_address: string | null;
  items: unknown;
  transport: unknown;
  total: number | string | null;
  created_at: string;
  updated_at: string;
};

export type InvoiceSettings = {
  lastNumber: number;
  nextNumber: string;
  rateBook: Record<string, number>;
};

type DbError = { code?: string | null; message?: string | null; details?: string | null } | null;

function client() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new InvoiceServiceError(
      "Invoice storage is not configured. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server, then redeploy.",
      503,
    );
  }
  try {
    return getSupabaseServer();
  } catch (err) {
    throw new InvoiceServiceError(err instanceof Error ? err.message : "Supabase is not configured.", 503);
  }
}

function rethrowDb(error: DbError): never | void {
  if (!error) return;
  const code = error.code ?? "";
  const message = error.message ?? "";
  const text = `${message} ${error.details ?? ""}`;
  const missingTable =
    code === "42P01" ||
    code === "PGRST205" ||
    /relation "public\.(invoices|invoice_settings)" does not exist/i.test(text);
  const outdatedSchema =
    code === "42703" ||
    code === "42883" ||
    code === "PGRST202" ||
    code === "PGRST204" ||
    /invoice_settings|create_invoice|merge_invoice_rates|public\.invoices|schema cache/i.test(text);

  if (missingTable) {
    throw new InvoiceServiceError(
      "Invoice tables are not set up in Supabase yet. Open the Supabase SQL Editor and run supabase/invoices.sql, then try again.",
      503,
    );
  }
  if (outdatedSchema) {
    const detail = /transport/i.test(text)
      ? "The invoices.transport column is missing. "
      : /create_invoice/i.test(text)
        ? "The create_invoice function is an older version. "
        : "";
    throw new InvoiceServiceError(
      `${detail}Your Supabase invoice schema is out of date. Open the Supabase SQL Editor and re-run supabase/invoices.sql, then try again.`,
      503,
    );
  }
  throw new InvoiceServiceError(message || "Invoice database request failed.", 500);
}

function rowToInvoice(row: InvoiceRow): InvoiceDocument {
  return {
    id: row.id,
    number: row.number,
    date: row.date,
    buyerName: row.buyer_name ?? "",
    buyerAddress: row.buyer_address ?? "",
    items: sanitizeInvoiceItems(row.items),
    transport: sanitizeTransport(row.transport),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function todayInIndia(): string {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).formatToParts(new Date());
    const day = parts.find((part) => part.type === "day")?.value ?? "";
    const month = parts.find((part) => part.type === "month")?.value ?? "";
    const year = parts.find((part) => part.type === "year")?.value ?? "";
    if (day && month && year) return `${day}-${month}-${year}`;
  } catch {
    // Fall through to local date.
  }
  return todayInvoiceDate();
}

function isRealDate(value: string): boolean {
  const match = DATE_RE.exec(value);
  if (!match) return false;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function ratesFromItems(items: InvoiceItem[]): Record<string, number> {
  const rates: Record<string, number> = {};
  for (const item of items) {
    if (
      !item.custom &&
      item.productId &&
      item.productId !== "custom" &&
      Number.isFinite(item.rate) &&
      item.rate > 0
    ) {
      rates[item.productId] = Math.round(item.rate * 100) / 100;
    }
  }
  return rates;
}

type ParsedPayload = {
  buyerName: string;
  buyerAddress: string;
  items: InvoiceItem[];
  transport: InvoiceTransport;
  total: number;
  date: string;
};

function parsePayload(input: unknown, options: { withDate?: boolean } = {}): ParsedPayload {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new InvoiceServiceError("Invoice details are missing.", 400);
  }
  const row = input as Record<string, unknown>;

  const buyerName = String(row.buyerName ?? "").trim().slice(0, 160);
  if (!buyerName) throw new InvoiceServiceError("Enter the buyer's name.", 400);

  const buyerAddress = String(row.buyerAddress ?? "").trim().slice(0, 180);

  if (!Array.isArray(row.items) || row.items.length === 0) {
    throw new InvoiceServiceError("Add at least one product using the buttons.", 400);
  }
  if (row.items.length > 60) {
    throw new InvoiceServiceError("Too many line items for one invoice (maximum 60).", 400);
  }

  const items: InvoiceItem[] = [];
  for (const raw of row.items) {
    const item = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
    const description = String(item.description ?? "").trim().slice(0, 160);
    if (!description) throw new InvoiceServiceError("Every line item needs a description.", 400);

    const qty = Number(item.qty);
    if (!Number.isFinite(qty) || !Number.isInteger(qty) || qty < 1 || qty > MAX_INVOICE_QTY) {
      throw new InvoiceServiceError(
        `Quantity for "${description}" must be a whole number between 1 and ${MAX_INVOICE_QTY}.`,
        400,
      );
    }

    const rate = Number(item.rate);
    if (!Number.isFinite(rate) || rate <= 0 || rate > MAX_INVOICE_RATE) {
      throw new InvoiceServiceError(`Set a valid rate for "${description}".`, 400);
    }

    const cleanRate = Math.round(rate * 100) / 100;
    const productIdRaw = String(item.productId ?? "custom").trim().slice(0, 80) || "custom";
    const custom = item.custom === true || productIdRaw === "custom";

    items.push({
      id: String(item.id ?? "").trim().slice(0, 100) || createId("item"),
      productId: productIdRaw,
      description,
      hsn: String(item.hsn ?? "").trim().slice(0, 32),
      qty,
      rate: cleanRate,
      per: String(item.per ?? "").trim().slice(0, 12) || "1",
      ...(custom ? { custom: true } : {}),
    });
  }

  const transport = sanitizeTransport(row.transport);
  if (transport.enabled && transport.amount <= 0) {
    throw new InvoiceServiceError("Set the transportation charge amount or turn it off.", 400);
  }

  const total = computeTotal(items, transport);
  if (!Number.isFinite(total) || total <= 0 || total > 999999999999) {
    throw new InvoiceServiceError("This invoice total is too large to print.", 400);
  }

  let date = "";
  if (options.withDate) {
    const rawDate = String(row.date ?? "").trim();
    if (rawDate && !DATE_RE.test(rawDate)) {
      throw new InvoiceServiceError("Invoice date must be in DD-MM-YYYY format.", 400);
    }
    date = rawDate || todayInIndia();
    if (!isRealDate(date)) {
      throw new InvoiceServiceError("Invoice date is not a real calendar date.", 400);
    }
  }

  return { buyerName, buyerAddress, items, transport, total, date };
}

export async function getInvoiceSettings(): Promise<InvoiceSettings> {
  const supabase = client();
  const { data, error } = await supabase
    .from("invoice_settings")
    .select("last_number,rate_book")
    .eq("id", 1)
    .maybeSingle();
  rethrowDb(error);

  let lastNumber = DEFAULT_LAST_NUMBER;
  let rateBook: Record<string, number> = { ...DEFAULT_RATE_BOOK };

  if (data) {
    const stored = Number(data.last_number);
    if (Number.isFinite(stored)) lastNumber = Math.max(DEFAULT_LAST_NUMBER, Math.floor(stored));
    rateBook = { ...rateBook, ...sanitizeRateBook(data.rate_book) };
  } else {
    const { error: seedError } = await supabase.from("invoice_settings").insert({
      id: 1,
      last_number: DEFAULT_LAST_NUMBER,
      rate_book: DEFAULT_RATE_BOOK,
    });
    if (seedError && seedError.code !== "23505") rethrowDb(seedError);
  }

  return {
    lastNumber,
    nextNumber: nextInvoiceNumber(lastNumber),
    rateBook,
  };
}

export async function listInvoices(): Promise<InvoiceDocument[]> {
  const supabase = client();
  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  rethrowDb(error);
  return ((data ?? []) as InvoiceRow[]).map(rowToInvoice);
}

export async function getInvoiceById(id: string): Promise<InvoiceDocument | null> {
  if (!UUID_RE.test(id)) return null;
  const supabase = client();
  const { data, error } = await supabase.from("invoices").select("*").eq("id", id).maybeSingle();
  rethrowDb(error);
  return data ? rowToInvoice(data as InvoiceRow) : null;
}

export async function createInvoice(
  input: unknown,
): Promise<{ invoice: InvoiceDocument; settings: InvoiceSettings }> {
  const payload = parsePayload(input, { withDate: true });
  const supabase = client();

  const { data, error } = await supabase.rpc("create_invoice", {
    p_date: payload.date,
    p_buyer_name: payload.buyerName,
    p_buyer_address: payload.buyerAddress,
    p_items: payload.items,
    p_total: payload.total,
    p_rates: ratesFromItems(payload.items),
    p_transport: payload.transport,
  });
  rethrowDb(error);

  const raw = (Array.isArray(data) ? data[0] : data) as InvoiceRow | null;
  if (!raw) throw new InvoiceServiceError("Invoice was not saved. Please try again.", 500);

  const settings = await getInvoiceSettings();
  return { invoice: rowToInvoice(raw), settings };
}

export async function updateInvoice(
  id: string,
  input: unknown,
): Promise<{ invoice: InvoiceDocument; settings: InvoiceSettings }> {
  if (!UUID_RE.test(id)) throw new InvoiceServiceError("Invoice not found.", 404);
  const payload = parsePayload(input);
  const supabase = client();

  const { data, error } = await supabase
    .from("invoices")
    .update({
      buyer_name: payload.buyerName,
      buyer_address: payload.buyerAddress,
      items: payload.items,
      transport: payload.transport,
      total: payload.total,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  rethrowDb(error);
  if (!data) throw new InvoiceServiceError("Invoice not found.", 404);

  const rates = ratesFromItems(payload.items);
  if (Object.keys(rates).length) {
    const { error: rateError } = await supabase.rpc("merge_invoice_rates", { p_rates: rates });
    rethrowDb(rateError);
  }

  const settings = await getInvoiceSettings();
  return { invoice: rowToInvoice(data as InvoiceRow), settings };
}

export async function deleteInvoice(id: string): Promise<void> {
  if (!UUID_RE.test(id)) throw new InvoiceServiceError("Invoice not found.", 404);
  const supabase = client();
  const { data, error } = await supabase.from("invoices").delete().eq("id", id).select("id").maybeSingle();
  rethrowDb(error);
  if (!data) throw new InvoiceServiceError("Invoice not found.", 404);
}

export function invoiceForPdf(input: unknown): InvoiceDocument {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new InvoiceServiceError("Invoice details are missing.", 400);
  }
  const row = input as Record<string, unknown>;
  const payload = parsePayload(input, { withDate: true });
  const parsedNumber = parseInvoiceNumber(row.number);
  const number = parsedNumber > 0 ? formatInvoiceNumber(parsedNumber) : "DRAFT";
  const now = new Date().toISOString();

  return {
    id: String(row.id ?? "draft").trim().slice(0, 100) || "draft",
    number,
    date: payload.date,
    buyerName: payload.buyerName,
    buyerAddress: payload.buyerAddress,
    items: payload.items,
    transport: payload.transport,
    createdAt: String(row.createdAt ?? "").trim().slice(0, 40) || now,
    updatedAt: now,
  };
}
