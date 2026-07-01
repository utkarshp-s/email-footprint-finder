import PDFDocument from "pdfkit";
import type { LookupReport } from "@/types/report";
import { formatDate } from "@/lib/utils";

function writeKeyValue(doc: PDFKit.PDFDocument, label: string, value?: string | number) {
  doc.font("Helvetica-Bold").text(`${label}: `, { continued: true });
  doc.font("Helvetica").text(value === undefined || value === "" ? "Not found" : String(value));
}

export async function createPdfReport(report: LookupReport): Promise<Buffer> {
  const doc = new PDFDocument({
    size: "LETTER",
    margin: 48,
    info: {
      Title: "Email Footprint Finder Report",
      Author: "Email Footprint Finder"
    }
  });

  const chunks: Buffer[] = [];

  return new Promise((resolve, reject) => {
    doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(22).font("Helvetica-Bold").text("Email Footprint Finder", {
      align: "left"
    });
    doc.moveDown(0.4);
    doc
      .fontSize(10)
      .font("Helvetica")
      .fillColor("#4b5563")
      .text("Public information report. No private data, credentials, breach data, or authenticated sources are included.");
    doc.moveDown();

    doc.fillColor("#111827").fontSize(13).font("Helvetica-Bold").text("Summary");
    doc.moveDown(0.4);
    doc.fontSize(10).font("Helvetica");
    writeKeyValue(doc, "Email", report.email);
    writeKeyValue(doc, "Domain", report.domain.domainName);
    writeKeyValue(doc, "Website", report.domain.website);
    writeKeyValue(doc, "Confidence", `${report.confidence.score}/100`);
    writeKeyValue(doc, "Generated", formatDate(report.queriedAt));

    doc.moveDown();
    doc.fontSize(13).font("Helvetica-Bold").text("Domain");
    doc.moveDown(0.4);
    doc.fontSize(10).font("Helvetica");
    writeKeyValue(doc, "HTTPS", report.domain.https.reachable ? "Reachable" : "Unavailable");
    writeKeyValue(doc, "Organization", report.domain.organization);
    writeKeyValue(
      doc,
      "MX Records",
      report.domain.mxRecords.map((record) => `${record.exchange} (${record.priority})`).join(", ")
    );
    writeKeyValue(doc, "Registrar", report.domain.rdap?.registrar);

    doc.moveDown();
    doc.fontSize(13).font("Helvetica-Bold").text("Public Profiles");
    doc.moveDown(0.4);
    doc.fontSize(10).font("Helvetica");
    writeKeyValue(doc, "Gravatar", report.gravatar.displayName ?? report.gravatar.profileUrl);
    writeKeyValue(doc, "GitHub", report.github.profileUrl ?? report.github.username);
    writeKeyValue(doc, "LinkedIn", report.linkedin.results[0]?.url);

    doc.moveDown();
    doc.fontSize(13).font("Helvetica-Bold").text("Google Maps");
    doc.moveDown(0.4);
    const place = report.googleMaps.places[0];
    if (!place) {
      doc.fontSize(10).font("Helvetica").text(report.googleMaps.error ?? "No public Google Maps listing returned.");
    } else {
      doc.fontSize(10).font("Helvetica");
      writeKeyValue(doc, "Listing", place.displayName);
      writeKeyValue(doc, "Address", place.formattedAddress);
      writeKeyValue(doc, "Rating", place.rating ? `${place.rating} (${place.userRatingCount ?? 0})` : undefined);
      writeKeyValue(doc, "Maps URL", place.googleMapsUri);
      if (place.reviews.length > 0) {
        doc.moveDown(0.3).font("Helvetica-Bold").text("Public review excerpts");
        place.reviews.slice(0, 3).forEach((review) => {
          doc
            .font("Helvetica")
            .text(
              `${review.authorName ?? "Public reviewer"}: ${
                review.text ? review.text.slice(0, 240) : "No text returned."
              }`
            );
        });
      }
    }

    doc.moveDown();
    doc.fontSize(13).font("Helvetica-Bold").text("Public Web Mentions");
    doc.moveDown(0.4);
    if (report.web.results.length === 0) {
      doc.fontSize(10).font("Helvetica").text("No public website results were returned.");
    } else {
      report.web.results.forEach((result, index) => {
        doc.fontSize(10).font("Helvetica-Bold").text(`${index + 1}. ${result.title}`);
        doc.font("Helvetica").text(result.url);
        if (result.snippet) {
          doc.fillColor("#4b5563").text(result.snippet).fillColor("#111827");
        }
        doc.moveDown(0.5);
      });
    }

    doc.moveDown();
    doc.fontSize(13).font("Helvetica-Bold").text("Timeline");
    doc.moveDown(0.4);
    if (report.timeline.length === 0) {
      doc.fontSize(10).font("Helvetica").text("No dated public events were discovered.");
    } else {
      report.timeline.forEach((item) => {
        doc.fontSize(10).font("Helvetica-Bold").text(`${item.year} - ${item.source}`);
        doc.font("Helvetica").text(item.label);
      });
    }

    doc.end();
  });
}
