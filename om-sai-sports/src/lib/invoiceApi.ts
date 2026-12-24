import { NextResponse } from "next/server";
import { InvoiceServiceError } from "./invoiceServer";

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new InvoiceServiceError("Invalid request body.", 400);
  }
}

export function invoiceErrorResponse(err: unknown) {
  const status = err instanceof InvoiceServiceError ? err.status : 500;
  const message =
    err instanceof Error && err.message ? err.message : "Something went wrong with invoices. Please try again.";
  return NextResponse.json({ error: message }, { status });
}

export function pdfResponse(bytes: Uint8Array, invoiceNumber: string) {
  const safeNumber = invoiceNumber.replace(/[^A-Za-z0-9_-]/g, "") || "draft";
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Invoice-${safeNumber}.pdf"`,
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
