import { NextRequest, NextResponse } from "next/server";
import { existsSync } from "fs";
import * as XLSX from "xlsx";
import { PassThrough } from "stream";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { COLUMN_DEFINITIONS } from "@/lib/exportUtils";

export const runtime = "nodejs";

const formatDateUtc = (value: Date | null): string => {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC" }).format(new Date(value));
};

const stringifyCell = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  return String(value);
};

const formatPdfCellValue = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value instanceof Date) return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC" }).format(value);
  if (typeof value === "object") return stringifyCell(value);
  return String(value);
};

const truncateForWidth = (text: string, maxChars: number): string => {
  if (text.length <= maxChars) return text;
  if (maxChars <= 1) return "…";
  return `${text.slice(0, Math.max(1, maxChars - 1))}…`;
};

const resolvePdfFontPath = (candidates: string[], label: string): string | null => {
  const fontPath = candidates.find((candidate) => existsSync(candidate));
  if (!fontPath) {
    console.warn(`[PDF] No system font found for ${label}, will use PDFKit built-in fonts`);
    return null;
  }

  return fontPath;
};

async function buildPdfBuffer(rows: Array<Record<string, unknown>>): Promise<Buffer> {
  const pdfkitModule = await import("pdfkit");
  const PDFDocument = (pdfkitModule as unknown as { default?: any }).default ?? (pdfkitModule as unknown as any);
  const windowsFontsRoot = process.env.WINDIR ? `${process.env.WINDIR}\\Fonts` : "C:\\Windows\\Fonts";
  const regularFontPath = resolvePdfFontPath(
    [
      `${windowsFontsRoot}\\arial.ttf`,
      `${windowsFontsRoot}\\segoeui.ttf`,
      "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
      "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf",
    ],
    "regular"
  );
  const boldFontCandidates = [
    `${windowsFontsRoot}\\arialbd.ttf`,
    `${windowsFontsRoot}\\segoeuib.ttf`,
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf",
  ];
  
  // Add regularFontPath as last resort for bold if it exists
  if (regularFontPath) {
    boldFontCandidates.push(regularFontPath);
  }
  
  const boldFontPath = resolvePdfFontPath(boldFontCandidates, "bold");

  const docConfig: Record<string, unknown> = {
    size: "A3",
    layout: "landscape",
    margin: 20,
    autoFirstPage: false,
  };

  // Only set font paths if they were found; otherwise PDFKit uses built-in Helvetica
  if (regularFontPath) {
    docConfig.font = regularFontPath;
  }
  if (boldFontPath) {
    docConfig.fontBold = boldFontPath;
  }

  const doc = new PDFDocument(docConfig);
  doc.addPage({ size: "A3", layout: "landscape", margin: 20 });
  const chunks: Buffer[] = [];

  // Create a PassThrough stream to capture the PDF output
  const stream = new PassThrough();
  doc.pipe(stream);

  stream.on("data", (chunk: Buffer) => {
    chunks.push(chunk);
  });

  const done = new Promise<Buffer>((resolve, reject) => {
    stream.on("end", () => {
      try {
        const result = Buffer.concat(chunks);
        console.log(`[PDF] Successfully generated PDF buffer: ${result.length} bytes`);
        resolve(result);
      } catch (err) {
        console.error("[PDF] Error concatenating chunks:", err);
        reject(err);
      }
    });

    stream.on("error", (err: Error) => {
      console.error("[PDF] Stream error:", err);
      reject(err);
    });

    doc.on("error", (err: Error) => {
      console.error("[PDF] Document error:", err);
      reject(err);
    });
  });

  const columns = Object.keys(rows[0] || {});
  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const pageHeight = doc.page.height - doc.page.margins.top - doc.page.margins.bottom;
  const baseColumnWidth = Math.max(26, pageWidth / Math.max(columns.length, 1));
  const headerHeight = 18;
  const rowHeight = 14;
  const maxCharsPerCell = Math.max(4, Math.floor(baseColumnWidth / 3.5));

  let y = doc.page.margins.top;

  // Helper to set font - use custom path if available, otherwise use PDFKit's built-in Helvetica
  const setFont = (fontPath: string | null, isBold: boolean = false) => {
    if (fontPath) {
      doc.font(fontPath);
    } else {
      const builtInFont = isBold ? "Helvetica-Bold" : "Helvetica";
      doc.font(builtInFont);
    }
  };

  const drawHeader = () => {
    let x = doc.page.margins.left;

    doc.save();
    doc.rect(doc.page.margins.left, y, pageWidth, headerHeight).fill("#eef2f7");
    doc.restore();

    setFont(boldFontPath, true);
    doc.fontSize(6).fillColor("#111827");
    for (const col of columns) {
      doc.rect(x, y, baseColumnWidth, headerHeight).stroke("#d1d5db");
      doc.text(truncateForWidth(col, maxCharsPerCell), x + 2, y + 4, {
        width: baseColumnWidth - 4,
        height: headerHeight - 6,
        ellipsis: true,
      });
      x += baseColumnWidth;
    }

    y += headerHeight;
  };

  setFont(regularFontPath);

  if (columns.length > 0) {
    drawHeader();

    for (const row of rows) {
      if (y + rowHeight > doc.page.margins.top + pageHeight) {
        doc.addPage({ size: "A3", layout: "landscape", margin: 20 });
        y = doc.page.margins.top;
        drawHeader();
      }

      let x = doc.page.margins.left;
      setFont(regularFontPath);
      doc.fontSize(6).fillColor("#111827");

      for (const col of columns) {
        const cellText = truncateForWidth(stringifyCell(row[col]), maxCharsPerCell);
        doc.rect(x, y, baseColumnWidth, rowHeight).stroke("#e5e7eb");
        doc.text(cellText, x + 2, y + 3, {
          width: baseColumnWidth - 4,
          height: rowHeight - 4,
          ellipsis: true,
        });
        x += baseColumnWidth;
      }

      y += rowHeight;
    }
  } else {
    setFont(regularFontPath);
    doc.fontSize(12).fillColor("#374151").text("No records to export", doc.page.margins.left, y);
  }

  doc.end();
  return done;
}

const buildPdfRowsFromSelection = (
  rows: Array<Record<string, unknown>>,
  selectedColumns: string[] | undefined,
) => {
  const columnsToExport = selectedColumns && selectedColumns.length > 0
    ? selectedColumns
    : COLUMN_DEFINITIONS.map((column) => column.key);

  return rows.map((row) => {
    const flattenedRow: Record<string, unknown> = {};

    for (const key of columnsToExport) {
      const column = COLUMN_DEFINITIONS.find((definition) => definition.key === key);
      const label = column?.label || key;
      flattenedRow[label] = formatPdfCellValue(row[key]);
    }

    return flattenedRow;
  });
};

export async function GET(request: NextRequest) {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) return authResult.error;

  try {
    const sector = request.nextUrl.searchParams.get("sector");
    const format = request.nextUrl.searchParams.get("format") || "excel";
    const filter = request.nextUrl.searchParams.get("filter");

    console.log(`[Export] Starting export with format: ${format}, sector: ${sector}, filter: ${filter}`);

    const data = await prisma.startup.findMany({
      where: {
        deletedAt: null,
        approvalStatus: "APPROVED",
        ...(sector ? { sector } : {}),
        ...(filter === "operational" ? { isOperational: true } : {}),
        ...(filter === "alumni" ? { hasGraduated: true } : {}),
        ...(filter === "incubatorInvested" ? { incubatorInvested: true } : {}),
        ...(filter === "womenLed" ? { flagWomen: true } : {}),
        ...(filter === "capitalDeployed" ? { externalInvestmentLakh: { gt: 0 } } : {}),
        ...(filter === "collegeFunded" ? { flagCollegeFunding: true } : {}),
        ...(filter === "grant" ? { flagGrant: true } : {}),
        ...(filter === "award" ? { flagAward: true } : {}),
        ...(filter === "whatsappGroup" ? { whatsappGroup: true } : {}),
        ...(filter === "dpiitRegistered" ? { documents: { some: { docType: "DPIIT" } } } : {}),
      },
      orderBy: { slNo: "asc" },
      include: {
        ipr: true,
      },
    });

    console.log(`[Export] Retrieved ${data.length} startup records`);

    // Flatten data for export with all fields - matching StartupTable column order
    // Columns 2-41 from the startups page (excluding SL. NO and columns after Faculty/Student/Founder)
    const flattenedData = data.map((row) => ({
      "Incubatee Name (Startup)": row.incubateeName,
      "Contact Person Name": row.contactName || "",
      "Active Email ID": row.contactEmail || "",
      "Active Mobile Number": row.contactMobile || "",
      "MoU status": row.mouStatus || "",
      "MoU Starting Date": formatDateUtc(row.mouStartDate),
      "MoU Ending Date": formatDateUtc(row.mouEndDate),
      "Date of Joining Incubator": formatDateUtc(row.dateOfJoining),
      "Date of Registration": formatDateUtc(row.dateOfRegistration),
      "Address for Communication": row.address || "",
      "Incubatee Website URL": row.websiteUrl || "",
      "Active/Inactive": row.isOperational ? "Yes" : "No",
      "Sector of Startups": row.sector || "",
      "SDG goals": row.sdgGoals || "",
      "Corporate Identification Number (CIN)": row.cinNumber || "",
      "GST NO": row.gstNumber || "",
      "External Investment (INR Lakhs)": row.externalInvestmentLakh || "",
      "Sector Detail": row.sectorDetail || "",
      "Is the Incubatee operational as on date": row.isOperationalAsOnDate !== null ? (row.isOperationalAsOnDate ? "Yes" : "No") : "",
      "Years survived by Incubatee from joining": row.yearsSurvived || "",
      "Whatsapp group": row.whatsappGroup ? "Yes" : "No",
      "Has the Incubatee Graduated from Incubator": row.hasGraduated ? "Yes" : "No",
      "Date of Graduation": formatDateUtc(row.dateOfGraduation),
      "Has the Incubator Invested in Incubatee?": row.incubatorInvested ? "Yes" : "No",
      "Has incubator signed investment agreement?": row.hasInvestmentAgreement ? "Yes" : "No",
      "Quantum of Investment made by Incubator": row.investmentAmountLakh || "",
      "Source of Investment made by Incubator": row.investmentSource || "",
      "Funds Received": (row as Record<string, unknown>).fundsReceived || "",
      Stage: (row as Record<string, unknown>).stage || "",
      "Has Incubatee raised follow on investment?": row.hasFollowonInvestment ? "Yes" : "No",
      "COLLEGE Funding": row.flagCollegeFunding ? "Yes" : "No",
      "GRANT": row.flagGrant ? "Yes" : "No",
      "AWARD": row.flagAward ? "Yes" : "No",
      "WOMEN": row.flagWomen ? "Yes" : "No",
      "Investement OUTSIDE": row.flagOutsideInvestment ? "Yes" : "No",
      "Crossed revenue of INR 1 Cr (last 1 year)": row.crossed1CrRevenue ? "Yes" : "No",
      "Financial Year crossed INR 1 Cr": row.revenue1CrFy || "",
      "No. of Patents": row.ipr?.patentsCount || 0,
      "No. of Copyrights": row.ipr?.copyrightsCount || 0,
      "No. of Trademarks": row.ipr?.trademarksCount || 0,
      "IPR Institute": row.ipr?.institute || "",
      "Faculty /Student/Founder": row.founderType || "",
    }));

    if (format === "pdf") {
      console.log(`[Export] Building PDF with ${flattenedData.length} rows`);
      const pdfBuffer = await buildPdfBuffer(flattenedData);
      console.log(`[Export] PDF generated successfully, size: ${pdfBuffer.length} bytes`);

      return new NextResponse(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": "attachment; filename=startups-export.pdf",
        },
      });
    }

    // Excel export (default)
    const worksheet = XLSX.utils.json_to_sheet(flattenedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Startups");

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": "attachment; filename=startups-export.xlsx",
      },
    });
  } catch (error) {
    console.error("[Export] Error occurred:", error);
    return toServerError(error);
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) return authResult.error;

  try {
    const body = (await request.json()) as {
      rows?: Array<Record<string, unknown>>;
      columns?: string[];
      filename?: string;
    };

    const rows = Array.isArray(body.rows) ? body.rows : [];
    const flattenedData = buildPdfRowsFromSelection(rows, body.columns);
    const pdfBuffer = await buildPdfBuffer(flattenedData);
    const filename = body.filename?.trim() || "startup-export.pdf";

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=${filename}`,
      },
    });
  } catch (error) {
    console.error("[Export] PDF POST error occurred:", error);
    return toServerError(error);
  }
}

