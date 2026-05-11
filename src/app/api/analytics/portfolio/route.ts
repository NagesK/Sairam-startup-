import { NextResponse } from "next/server";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) return authResult.error;

  try {
    const [allStartups, operationalCount, graduatedCount, womenLedCount, fundedCount, grantCount, awardCount, dpiitCount, revenue1CrCount] =
      await Promise.all([
        prisma.startup.findMany({
          where: { deletedAt: null, approvalStatus: "APPROVED" },
          select: {
            dateOfJoining: true,
            dateOfRegistration: true,
            isOperational: true,
            hasGraduated: true,
            founderType: true,
            sector: true,
            sdgGoals: true,
            contactEmail: true,
            contactMobile: true,
            flagCollegeFunding: true,
            incubatorInvested: true,
            flagOutsideInvestment: true,
            documents: {
              select: {
                docType: true,
              },
            },
          },
        }),
        prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", isOperational: true } }),
        prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", hasGraduated: true } }),
        prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", flagWomen: true } }),
        prisma.startup.count({
          where: {
            deletedAt: null,
            approvalStatus: "APPROVED",
            OR: [{ flagCollegeFunding: true }, { incubatorInvested: true }, { flagOutsideInvestment: true }],
          },
        }),
        prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", flagGrant: true } }),
        prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", flagAward: true } }),
        prisma.startup.count({
          where: {
            deletedAt: null,
            approvalStatus: "APPROVED",
            documents: {
              some: {
                docType: "DPIIT",
              },
            },
          },
        }),
        prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", crossed1CrRevenue: true } }),
      ]);

    const totalStartups = allStartups.length;
    const startupsWithIpr = await prisma.startupIpr.count({
      where: {
        OR: [{ patentsCount: { gt: 0 } }, { trademarksCount: { gt: 0 } }, { copyrightsCount: { gt: 0 } }],
      },
    });

    const healthMetrics = {
      operational: operationalCount,
      graduated: graduatedCount,
      womenLed: womenLedCount,
      funded: fundedCount,
      grant: grantCount,
      award: awardCount,
      withIpr: startupsWithIpr,
      crossed1CrRevenue: revenue1CrCount,
      total: totalStartups,
    };

    const keyMetricsComparison = [
      { metric: "Operational", count: operationalCount, total: totalStartups },
      { metric: "Graduated", count: graduatedCount, total: totalStartups },
      { metric: "Women-Led", count: womenLedCount, total: totalStartups },
      { metric: "Funded", count: fundedCount, total: totalStartups },
      { metric: "Grant", count: grantCount, total: totalStartups },
      { metric: "Award", count: awardCount, total: totalStartups },
      { metric: "DPIIT", count: dpiitCount, total: totalStartups },
      { metric: "Revenue 1Cr+", count: revenue1CrCount, total: totalStartups },
    ];

    const yearIntakeMap = new Map<number, number>();
    const fieldMissingData: Record<string, number> = {
      dateOfJoining: 0,
      dateOfRegistration: 0,
      isOperational: 0,
      hasGraduated: 0,
      founderType: 0,
      sector: 0,
      sdgGoals: 0,
      contactEmail: 0,
      contactMobile: 0,
    };

    for (const startup of allStartups) {
      if (startup.dateOfJoining) {
        const year = new Date(startup.dateOfJoining).getFullYear();
        yearIntakeMap.set(year, (yearIntakeMap.get(year) || 0) + 1);
      } else {
        fieldMissingData.dateOfJoining++;
      }

      if (!startup.dateOfRegistration) fieldMissingData.dateOfRegistration++;
      if (startup.isOperational === null) fieldMissingData.isOperational++;
      if (startup.hasGraduated === null) fieldMissingData.hasGraduated++;
      if (!startup.founderType) fieldMissingData.founderType++;
      if (!startup.sector) fieldMissingData.sector++;
      if (!startup.sdgGoals) fieldMissingData.sdgGoals++;
      if (!startup.contactEmail) fieldMissingData.contactEmail++;
      if (!startup.contactMobile) fieldMissingData.contactMobile++;
    }

    let highestIntakeYear = null;
    let highestIntakeCount = 0;
    for (const [year, count] of yearIntakeMap.entries()) {
      if (count > highestIntakeCount) {
        highestIntakeCount = count;
        highestIntakeYear = year;
      }
    }

    const dataQualityWarnings: Array<{ field: string; missingPercent: number }> = [];
    for (const [field, missingCount] of Object.entries(fieldMissingData)) {
      const missingPercent = (missingCount / totalStartups) * 100;
      if (missingPercent > 30) {
        dataQualityWarnings.push({ field, missingPercent });
      }
    }

    const insightCards = {
      highestIntakeYear: highestIntakeYear
        ? { year: highestIntakeYear, count: highestIntakeCount }
        : { year: null, count: 0 },
      dataQualityWarnings,
      fundingRevenueGap: {
        fundedCount,
        revenue1CrCount,
        gap: fundedCount - revenue1CrCount,
      },
    };

    return NextResponse.json({
      healthMetrics,
      keyMetricsComparison,
      insightCards,
    });
  } catch (error) {
    return toServerError(error);
  }
}
