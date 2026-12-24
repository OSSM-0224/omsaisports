import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/adminApiAuth";
import { invoiceErrorResponse, pdfResponse } from "@/lib/invoiceApi";
import { getInvoiceById } from "@/lib/invoiceServer";
import { buildInvoicePdf } from "@/lib/invoicePdf";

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
    const bytes = await buildInvoicePdf(invoice);
    return pdfResponse(bytes, invoice.number);
  } catch (err) {
    return invoiceErrorResponse(err);
  }
}
