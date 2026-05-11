import { NextRequest, NextResponse } from "next/server";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { DocumentType, ApprovalStatus } from "@prisma/client";

type ListFilter =
  | "all"
  | "operational"
  | "alumni"
  | "incubatorInvested"
  | "womenLed"
  | "capitalDeployed"
  | "collegeFunded"
  | "grant"
  | "award"
  | "whatsappGroup"
  | "dpiitRegistered";

const formatDateDot = (value: Date | null): string => {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC" }).format(value).replace(/\//g, ".");
};

const getDurationLabel = (joinedAt: Date | null, graduatedAt: Date | null, yearsSurvived: unknown): string => {
  if (joinedAt) {
    const endDate = graduatedAt ?? new Date();
    return `${formatDateDot(joinedAt)} - ${formatDateDot(endDate)}`;
  }

  if (yearsSurvived !== null && yearsSurvived !== undefined && String(yearsSurvived).trim().length > 0) {
    return `${yearsSurvived} year(s)`;
  }

  return "-";
};

const parseFilter = (raw: string | null): ListFilter => {
  if (
    raw === "operational" ||
    raw === "alumni" ||
    raw === "incubatorInvested" ||
    raw === "womenLed" ||
    raw === "capitalDeployed" ||
    raw === "collegeFunded" ||
    raw === "grant" ||
    raw === "award" ||
    raw === "whatsappGroup" ||
    raw === "dpiitRegistered"
  ) {
    return raw;
  }
  return "all";
};

export async function GET(request: NextRequest) {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) return authResult.error;

  try {
    const filter = parseFilter(request.nextUrl.searchParams.get("filter"));

    const where = {
      deletedAt: null,
      approvalStatus: ApprovalStatus.APPROVED,
      ...(filter === "operational" ? { isOperational: true } : {}),
      ...(filter === "alumni" ? { hasGraduated: true } : {}),
      ...(filter === "incubatorInvested" ? { incubatorInvested: true } : {}),
      ...(filter === "womenLed" ? { flagWomen: true } : {}),
      ...(filter === "capitalDeployed" ? { externalInvestmentLakh: { gt: 0 } } : {}),
      ...(filter === "collegeFunded" ? { flagCollegeFunding: true } : {}),
      ...(filter === "grant" ? { flagGrant: true } : {}),
      ...(filter === "award" ? { flagAward: true } : {}),
      ...(filter === "whatsappGroup" ? { whatsappGroup: true } : {}),
      ...(filter === "dpiitRegistered" ? { documents: { some: { docType: DocumentType.DPIIT } } } : {}),
    };

    const startups = await prisma.startup.findMany({
      where,
      select: {
        id: true,
        incubateeName: true,
        founderType: true,
        contactName: true,
        dateOfJoining: true,
        dateOfGraduation: true,
        yearsSurvived: true,
        isOperational: true,
      },
    });

    const sorted = startups
      .slice()
      .sort((a, b) => a.incubateeName.localeCompare(b.incubateeName, "en", { sensitivity: "base" }))
      .map((item) => ({
        id: item.id,
        startupName: item.incubateeName,
        founder: item.founderType || item.contactName || "Unknown",
        duration: getDurationLabel(item.dateOfJoining, item.dateOfGraduation, item.yearsSurvived),
        active: Boolean(item.isOperational),
      }));

    return NextResponse.json({ filter, total: sorted.length, rows: sorted });
  } catch (error) {
    return toServerError(error);
  }
}
