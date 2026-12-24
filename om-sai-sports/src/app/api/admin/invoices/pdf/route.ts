import { requireAdminRequest } from "@/lib/adminApiAuth";
import { invoiceErrorResponse, pdfResponse, readJsonBody } from "@/lib/invoiceApi";
import { invoiceForPdf } from "@/lib/invoiceServer";
import { buildInvoicePdf } from "@/lib/invoicePdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const body = await readJsonBody(request);
    const invoice = invoiceForPdf(body);
    const bytes = await buildInvoicePdf(invoice);
    return pdfResponse(bytes, invoice.number);
  } catch (err) {
    return invoiceErrorResponse(err);
  }
}
