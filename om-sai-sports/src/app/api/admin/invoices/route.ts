import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/adminApiAuth";
import { invoiceErrorResponse, readJsonBody } from "@/lib/invoiceApi";
import { createInvoice, getInvoiceSettings, listInvoices } from "@/lib/invoiceServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const [invoices, settings] = await Promise.all([listInvoices(), getInvoiceSettings()]);
    return NextResponse.json({ invoices, settings });
  } catch (err) {
    return invoiceErrorResponse(err);
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const body = await readJsonBody(request);
    const result = await createInvoice(body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return invoiceErrorResponse(err);
  }
}
