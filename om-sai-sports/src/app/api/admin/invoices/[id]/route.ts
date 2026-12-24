import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/adminApiAuth";
import { invoiceErrorResponse, readJsonBody } from "@/lib/invoiceApi";
import { InvoiceServiceError, deleteInvoice, getInvoiceById, updateInvoice } from "@/lib/invoiceServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const { id } = await ctx.params;
    const invoice = await getInvoiceById(id);
    if (!invoice) return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    return NextResponse.json({ invoice });
  } catch (err) {
    return invoiceErrorResponse(err);
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const { id } = await ctx.params;
    const body = await readJsonBody(request);
    const result = await updateInvoice(id, body);
    return NextResponse.json(result);
  } catch (err) {
    return invoiceErrorResponse(err);
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const { id } = await ctx.params;
    await deleteInvoice(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof InvoiceServiceError) return invoiceErrorResponse(err);
    return invoiceErrorResponse(err);
  }
}
