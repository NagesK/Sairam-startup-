import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import * as XLSX from "xlsx";
import { requireAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { Prisma, type FounderType } from "@prisma/client";
import {
  appendImportJobError,
  createImportJob,
  updateImportJob,
} from "@/lib/startup-import-queue";

export const dynamic = "force-dynamic";

type ExcelRow = Record<string, unknown>;

const normalizeHeader = (header: string): string => {
  return header
    .toLowerCase()
    .trim()
    .replace(/\(.*?\)/g, "")
    .replace(/[?.:]/g, "")
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ");
};

const buildRowLookup = (row: ExcelRow): Record<string, unknown> => {
  const lookup: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    const normalized = normalizeHeader(key);
    if (!(normalized in lookup)) {
      lookup[normalized] = value;
    }
  }
  return lookup;
};

const getCell = (lookup: Record<string, unknown>, ...headers: string[]): unknown => {
  for (const header of headers) {
    const value = lookup[normalizeHeader(header)];
    if (value !== undefined) {
      return value;
    }
  }
  return undefined;
};

const toOptionalString = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const parsed = String(value).trim();
  return parsed === "" ? null : parsed;
};

const toBoundedOptionalString = (value: unknown, maxLength: number): string | null => {
  const parsed = toOptionalString(value);
  if (!parsed) return null;
  return parsed.length > maxLength ? parsed.slice(0, maxLength) : parsed;
};

const toBoundedRequiredString = (value: unknown, maxLength: number): string => {
  const parsed = String(value ?? "").trim();
  return parsed.length > maxLength ? parsed.slice(0, maxLength) : parsed;
};

// Helper to convert Yes/No to boolean
const parseBoolean = (value: unknown): boolean => {
  if (value === null || value === undefined || value === "") return false;
  if (typeof value === "boolean") return value;
  const str = String(value).toLowerCase().trim();
  return str === "yes" || str === "true" || str === "1" || str === "y" || str === "ok" || str === "active";
};

const parseOperationalStatus = (value: unknown): boolean | null => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "boolean") return value;

  const str = String(value).toLowerCase().trim();
  if (["yes", "true", "1", "y", "ok", "active"].includes(str)) return true;
  if (["no", "false", "0", "n", "inactive"].includes(str)) return false;
  return null;
};

// Helper to parse date
const createUtcDate = (year: number, month: number, day: number): Date => {
  return new Date(Date.UTC(year, month - 1, day));
};

const parseDate = (value: unknown): Date | null => {
  if (!value) return null;
  if (value instanceof Date) {
    return createUtcDate(value.getUTCFullYear(), value.getUTCMonth() + 1, value.getUTCDate());
  }

  if (typeof value === "number") {
    const excelDate = XLSX.SSF.parse_date_code(value);
    if (excelDate) {
      return createUtcDate(excelDate.y, excelDate.m, excelDate.d);
    }
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    const ddmmyyyy = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (ddmmyyyy) {
      const day = Number(ddmmyyyy[1]);
      const month = Number(ddmmyyyy[2]);
      const year = Number(ddmmyyyy[3]);
      return createUtcDate(year, month, day);
    }

    const ddmmyyyyDot = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (ddmmyyyyDot) {
      const day = Number(ddmmyyyyDot[1]);
      const month = Number(ddmmyyyyDot[2]);
      const year = Number(ddmmyyyyDot[3]);
      return createUtcDate(year, month, day);
    }

    const ddmmyyyyDash = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
    if (ddmmyyyyDash) {
      const day = Number(ddmmyyyyDash[1]);
      const month = Number(ddmmyyyyDash[2]);
      const year = Number(ddmmyyyyDash[3]);
      return createUtcDate(year, month, day);
    }
  }

  if (typeof value !== "string" && typeof value !== "number") {
    return null;
  }

  const parsed = new Date(String(value));
  return isNaN(parsed.getTime()) ? null : parsed;
};

// Helper to parse number
const parseNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;

  if (typeof value === "number") {
    return Number.isNaN(value) ? null : value;
  }

  const num = Number(String(value).replace(/,/g, "").trim());
  return isNaN(num) ? null : num;
};

const parseFounderType = (value: unknown): FounderType | null => {
  const parsed = String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
  if (!parsed) return null;

  if (parsed.includes("faculty")) return "FACULTY" as FounderType;
  if (parsed.includes("student")) return "STUDENT" as FounderType;
  if (parsed.includes("founder") || parsed.includes("incubatee")) return "FOUNDER" as FounderType;
  if (parsed.includes("alumni") || parsed.includes("alumnus") || parsed.includes("alumna")) {
    return "ALUMNI" as FounderType;
  }
  if (parsed.includes("aluni")) return "ALUMNI" as FounderType;

  return null;
};

const parseMouStatus = (value: unknown): "ACTIVE" | "NO" | "EXPIRED" | "SOON_TO_EXPIRE" | null => {
  const parsed = String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
  if (!parsed) return null;

  if (parsed.includes("active") || parsed === "yes") return "ACTIVE";
  if (parsed.includes("no") || parsed === "n/a" || parsed === "na") return "NO";
  if (parsed.includes("expired")) return "EXPIRED";
  if (parsed.includes("soon") || parsed.includes("expiring")) return "SOON_TO_EXPIRE";

  return null;
};

const parseStage = (value: unknown): "PRESEED" | "INVESTMENT" | "REVENUE" | null => {
  const parsed = String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

  if (!parsed) return null;
  if (parsed === "preseed" || parsed === "pre-seed") return "PRESEED";
  if (parsed === "investment") return "INVESTMENT";
  if (parsed === "revenue") return "REVENUE";

  return null;
};


const HEADER_ALIASES = {
  slNo: ["SL. NO", "SL NO", "SLNO"],
  incubateeName: ["Incubatee Name (Startup)", "Incubatee Name", "Startup Name"],
  flagCollegeFunding: ["COLLEGE Funding"],
  flagGrant: ["GRANT"],
  flagAward: ["AWARD"],
  flagWomen: ["WOMEN"],
  flagOutsideInvestment: ["Investment OUTSIDE", "Investement OUTSIDE"],
  dateOfRegistration: ["Date of registration"],
  dateOfJoining: ["Date of Joining Incubator", "Date of Joining Incubator (dd/mm/yyyy)"],
  isOperational: [
    "Is the Incubatee operational",
    "Is the Incubatee operational?",
    "Is the Incubatee operational as on date? (Yes/No)",
  ],
  activeInactive: ["Active/Inactive", "Active / Inactive", "Active-Inactive"],
  isOperationalAsOnDate: [
    "Is the Incubatee operational as on date",
    "Is the Incubatee operational as on date?",
    "Is the Incubatee operational as on date? (Yes/No)",
  ],
  yearsSurvived: [
    "Years survived",
    "Years survived by Incubatee from the date of joining the Incubator (No. of years)",
  ],
  cinNumber: [
    "CIN/Registration Number",
    "Corporate Identification Number (CIN)/Registration Number",
    "Corporate Identification Number (CIN)/Regi Number",
  ],
  contactName: [
    "Contact Person Name",
    "Contact Person Name (Founder/ Cofounder/ CEO/ Director)",
  ],
  contactEmail: [
    "Active Email ID",
    "Active Email ID (Founder/ CEO/ Director)",
  ],
  whatsappGroup: ["WhatsApp group", "Whatapp group"],
  contactMobile: [
    "Active Mobile Number",
    "Active Mobile Number (Founder/ CEO/ Director)",
  ],
  websiteUrl: ["Website URL", "Incubatee Website URL (if available)"],
  hasGraduated: [
    "Has Graduated",
    "Has Graduated?",
    "Has the Incubatee Graduated from Incubator?* (Yes/No) * Graduation refers to progression from one stage of the business development cycle to the next",
  ],
  dateOfGraduation: ["Date of Graduation", "Date of Graduation (Date/NA)"],
  hasInvestmentAgreement: [
    "Investment agreement signed",
    "Investment agreement signed?",
    "Has the incubator signed an investment agreement with the Incubatee? (Yes/No)",
  ],
  incubatorInvested: [
    "Incubator Invested",
    "Has the Incubator Invested in Incubatee? (Yes/No)",
  ],
  investmentAmountLakh: [
    "Investment Quantum (INR Lakh)",
    "Quantum of Investment made by Incubator (in INR Lakh)",
  ],
  investmentSource: ["Investment Source", "Source of Investment made by Incubator"],
  fundsReceived: ["Funds Received"],
  stage: ["Stage"],
  hasFollowonInvestment: [
    "Follow-on Investment",
    "Has the Incubatee raised follow on investment?",
  ],
  externalInvestmentLakh: [
    "External Investment (INR Lakhs)",
    "Quantum of investment raised by Incubatees from external sources (in INR Lakhs)/NA",
  ],
  crossed1CrRevenue: [
    "Crossed 1Cr Revenue",
    "Has Incubatee crossed revenue of INR 1 Cr. in last 1 year (Yes/No)",
  ],
  revenue1CrFy: [
    "Revenue 1Cr FY",
    "Financial Year in which the incubatee crossed the revenue of INR 1 Cr. (in yyyy/NA)",
  ],
  patentsCount: [
    "No. of Patents",
    "No of Patents",
    "No. of Patents registered by Incubatee with Incubator's support",
  ],
  copyrightsCount: [
    "No. of Copyrights",
    "No of Copyrights",
    "No. of Copyrights registered by Incubatee with Incubator's support",
  ],
  trademarksCount: [
    "No. of Trademarks",
    "No of Trademarks",
    "No. of Trademarks registered by Incubatee with Incubator's support",
  ],
  iprInstitute: ["IPR Institute", "Institute"],
  founderType: ["Faculty/Student/Founder", "Faculty /Student/Founder"],
  address: ["Address for Communication"],
  sector: ["Sector of Startups"],
  sectorDetail: ["Sector Detail"],
  sdgGoals: ["SDG goals"],
  founderCommunity: ["FOUNDER Community"],
  gstNumber: ["GST NO", "GST NO."],
  mouStatus: ["MoU signed", "MOU signed", "MoU Status"],
  mouStartDate: ["MoU Starting Date", "MOU Starting Date", "MoU Start Date"],
  mouEndDate: ["MoU Ending Date", "MOU Ending Date", "MoU End Date"],
} as const;

export async function POST(request: NextRequest) {
  const authResult = await requireAuth("ADMIN");
  if ("error" in authResult) {
    console.error("Auth failed:", authResult.error);
    return authResult.error;
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    console.log("File received:", file instanceof File ? file.name : "No file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Excel file is required" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    console.log("Array buffer size:", arrayBuffer.byteLength);

    const workbook = XLSX.read(arrayBuffer, { type: "array" });
    console.log("Workbook sheets:", workbook.SheetNames);

    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<ExcelRow>(worksheet, { defval: null });

    console.log("Rows parsed:", rows.length);
    if (rows.length > 0) {
      console.log("First row columns:", Object.keys(rows[0]));
    }

    const jobId = randomUUID();
    createImportJob(jobId, file.name, rows.length);

    void processImportRows(jobId, rows, authResult.auth.userId);

    return NextResponse.json(
      {
        jobId,
        totalRows: rows.length,
        message: "Import queued. Progress is available via status endpoint.",
      },
      { status: 202 },
    );
  } catch (error) {
    console.error("Import error details:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Import failed", details: errorMessage },
      { status: 500 }
    );
  }
}

async function processImportRows(jobId: string, rows: ExcelRow[], createdBy: string) {
  try {
    updateImportJob(jobId, {
      status: "processing",
      startedAt: new Date().toISOString(),
      message: "Import started. Processing rows...",
    });

    let upserted = 0;
    let failedRows = 0;
    let skippedRows = 0;
    let generatedSlNo = 1;
    const usedSlNos = new Set<number>();

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const lookup = buildRowLookup(row);
      const parsedSlNo = parseNumber(getCell(lookup, ...HEADER_ALIASES.slNo));
      let slNo = parsedSlNo && parsedSlNo > 0 ? parsedSlNo : null;
      if (slNo !== null && usedSlNos.has(slNo)) {
        slNo = null;
      }

      if (slNo === null) {
        while (usedSlNos.has(generatedSlNo)) {
          generatedSlNo += 1;
        }
        slNo = generatedSlNo;
        generatedSlNo += 1;
      }

      usedSlNos.add(slNo);

      const incubateeNameRaw = String(getCell(lookup, ...HEADER_ALIASES.incubateeName) ?? "").trim();
      
      // Skip only truly empty startup-name rows.
      if (!incubateeNameRaw) {
        skippedRows += 1;
        updateImportJob(jobId, {
          processedRows: index + 1,
          skippedRows,
        });
        continue;
      }

      const incubateeName = toBoundedRequiredString(incubateeNameRaw, 255);
      const activeInactiveCell = getCell(lookup, ...HEADER_ALIASES.activeInactive);
      const operationalAsOnDateCell = getCell(
        lookup,
        ...HEADER_ALIASES.isOperationalAsOnDate,
        ...HEADER_ALIASES.isOperational,
      );

      const parsedActiveInactive = parseOperationalStatus(activeInactiveCell);
      const parsedOperationalAsOnDate = parseOperationalStatus(operationalAsOnDateCell);

      const isOperational = parsedActiveInactive ?? parsedOperationalAsOnDate ?? true;
      const isOperationalAsOnDate = parsedOperationalAsOnDate ?? parsedActiveInactive ?? true;

      try {
        const rawCinNumber = toBoundedOptionalString(getCell(lookup, ...HEADER_ALIASES.cinNumber), 50);
        let cinNumber = rawCinNumber;

        if (cinNumber) {
          const existingCinRecord = await prisma.startup.findFirst({
            where: {
              cinNumber,
              NOT: { slNo },
            },
            select: { id: true },
          });

          if (existingCinRecord) {
            cinNumber = null;
          }
        }

        const startupData = {
          slNo,
          incubateeName,
          flagCollegeFunding: parseBoolean(getCell(lookup, ...HEADER_ALIASES.flagCollegeFunding)),
          flagGrant: parseBoolean(getCell(lookup, ...HEADER_ALIASES.flagGrant)),
          flagAward: parseBoolean(getCell(lookup, ...HEADER_ALIASES.flagAward)),
          flagWomen: parseBoolean(getCell(lookup, ...HEADER_ALIASES.flagWomen)),
          flagOutsideInvestment: parseBoolean(getCell(lookup, ...HEADER_ALIASES.flagOutsideInvestment)),
          dateOfRegistration: parseDate(getCell(lookup, ...HEADER_ALIASES.dateOfRegistration)),
          dateOfJoining: parseDate(getCell(lookup, ...HEADER_ALIASES.dateOfJoining)),
          yearsSurvived: parseNumber(getCell(lookup, ...HEADER_ALIASES.yearsSurvived)),
          cinNumber,
          contactName: toBoundedOptionalString(getCell(lookup, ...HEADER_ALIASES.contactName), 255),
          contactEmail: toBoundedOptionalString(getCell(lookup, ...HEADER_ALIASES.contactEmail), 255),
          whatsappGroup: parseBoolean(getCell(lookup, ...HEADER_ALIASES.whatsappGroup)),
          contactMobile: toBoundedOptionalString(getCell(lookup, ...HEADER_ALIASES.contactMobile), 20),
          websiteUrl: toOptionalString(getCell(lookup, ...HEADER_ALIASES.websiteUrl)),
          hasGraduated: parseBoolean(getCell(lookup, ...HEADER_ALIASES.hasGraduated)),
          dateOfGraduation: parseDate(getCell(lookup, ...HEADER_ALIASES.dateOfGraduation)),
          hasInvestmentAgreement: parseBoolean(getCell(lookup, ...HEADER_ALIASES.hasInvestmentAgreement)),
          incubatorInvested: parseBoolean(getCell(lookup, ...HEADER_ALIASES.incubatorInvested)),
          investmentAmountLakh: parseNumber(getCell(lookup, ...HEADER_ALIASES.investmentAmountLakh)),
          investmentSource: toBoundedOptionalString(getCell(lookup, ...HEADER_ALIASES.investmentSource), 100),
          fundsReceived: parseNumber(getCell(lookup, ...HEADER_ALIASES.fundsReceived)),
          stage: parseStage(getCell(lookup, ...HEADER_ALIASES.stage)),
          hasFollowonInvestment: parseBoolean(getCell(lookup, ...HEADER_ALIASES.hasFollowonInvestment)),
          externalInvestmentLakh: parseNumber(getCell(lookup, ...HEADER_ALIASES.externalInvestmentLakh)),
          crossed1CrRevenue: parseBoolean(getCell(lookup, ...HEADER_ALIASES.crossed1CrRevenue)),
          revenue1CrFy: toBoundedOptionalString(getCell(lookup, ...HEADER_ALIASES.revenue1CrFy), 10),
          founderType: parseFounderType(getCell(lookup, ...HEADER_ALIASES.founderType)),
          address: toOptionalString(getCell(lookup, ...HEADER_ALIASES.address)),
          sector: toBoundedOptionalString(getCell(lookup, ...HEADER_ALIASES.sector), 255),
          sectorDetail: toOptionalString(getCell(lookup, ...HEADER_ALIASES.sectorDetail)),
          sdgGoals: toBoundedOptionalString(getCell(lookup, ...HEADER_ALIASES.sdgGoals), 255),
          founderCommunity: toBoundedOptionalString(getCell(lookup, ...HEADER_ALIASES.founderCommunity), 100),
          gstNumber: toBoundedOptionalString(getCell(lookup, ...HEADER_ALIASES.gstNumber), 20),
          mouStatus: parseMouStatus(getCell(lookup, ...HEADER_ALIASES.mouStatus)),
          mouStartDate: parseDate(getCell(lookup, ...HEADER_ALIASES.mouStartDate)),
          mouEndDate: parseDate(getCell(lookup, ...HEADER_ALIASES.mouEndDate)),
          isOperational,
          isOperationalAsOnDate,
        };

        const startup = await prisma.startup.upsert({
          where: { slNo },
          update: startupData,
          create: {
            ...startupData,
            createdBy,
          },
        });

        const iprData = {
          patentsCount: parseNumber(getCell(lookup, ...HEADER_ALIASES.patentsCount)) || 0,
          copyrightsCount: parseNumber(getCell(lookup, ...HEADER_ALIASES.copyrightsCount)) || 0,
          trademarksCount: parseNumber(getCell(lookup, ...HEADER_ALIASES.trademarksCount)) || 0,
          institute: toBoundedOptionalString(getCell(lookup, ...HEADER_ALIASES.iprInstitute), 255),
        };

        const existingIpr = await prisma.startupIpr.findUnique({
          where: { startupId: startup.id },
        });

        if (existingIpr) {
          await prisma.startupIpr.update({
            where: { id: existingIpr.id },
            data: iprData,
          });
        } else {
          await prisma.startupIpr.create({
            data: {
              startupId: startup.id,
              ...iprData,
            },
          });
        }

        upserted += 1;
      } catch (err) {
        failedRows += 1;
        const errorMessage =
          err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2000"
            ? "One or more cell values exceeded database length limits."
            : err instanceof Error
              ? err.message
              : String(err);
        console.error(`Row ${index + 2} failed:`, errorMessage);
        appendImportJobError(jobId, { 
          row: index + 2, 
          message: `${incubateeNameRaw || 'Unknown'}: ${errorMessage}` 
        });
      }

      updateImportJob(jobId, {
        processedRows: index + 1,
        upserted,
        failedRows,
        skippedRows,
        message: `Processing row ${index + 1} of ${rows.length}`,
      });
    }

    updateImportJob(jobId, {
      status: "completed",
      processedRows: rows.length,
      upserted,
      failedRows,
      skippedRows,
      finishedAt: new Date().toISOString(),
      message: "Import completed",
    });
  } catch (error) {
    updateImportJob(jobId, {
      status: "failed",
      finishedAt: new Date().toISOString(),
      message: error instanceof Error ? error.message : "Unexpected import error",
    });
  }
}
