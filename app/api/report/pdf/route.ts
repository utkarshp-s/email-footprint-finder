import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createPdfReport } from "@/lib/services/pdfService";
import type { LookupReport } from "@/types/report";

export const runtime = "nodejs";

function safeFilePart(value: string) {
  return value.replace(/[^a-z0-9.-]/gi, "_").slice(0, 80);
}

export async function POST(request: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Sign in to export reports." }, { status: 401 });
    }

    const payload = (await request.json()) as { report?: LookupReport };
    const report = payload.report;

    if (!report?.email || !report.emailHash || !report.domain?.domainName) {
      return NextResponse.json({ error: "A valid report is required." }, { status: 400 });
    }

    const buffer = await createPdfReport(report);
    const pdfBody = new ArrayBuffer(buffer.length);
    new Uint8Array(pdfBody).set(buffer);
    const filename = `email-footprint-${safeFilePart(report.domain.domainName)}.pdf`;

    return new NextResponse(pdfBody, {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${filename}"`
      }
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not create the PDF report.",
        details: error instanceof Error ? error.message : "Unexpected PDF export failure."
      },
      { status: 500 }
    );
  }
}
