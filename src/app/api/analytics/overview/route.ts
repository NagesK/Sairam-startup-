import { NextResponse } from "next/server";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) return authResult.error;

  try {
    const [
      allStartups,
      operationalCount,
      graduatedCount,
      womenLedCount,
      incubatorInvestedCount,
      totalCapitalDeployed,
      startupsWithFunding,
      startupsWithGrant,
      startupsWithAward,
      startupsWithIpr,
      crossedRevenue1Cr,
    ] = await Promise.all([
      prisma.startup.findMany({
        where: { deletedAt: null, approvalStatus: "APPROVED" },
        select: {
          isOperational: true,
          hasGraduated: true,
          founderType: true,
          sdgGoals: true,
          flagWomen: true,
          flagCollegeFunding: true,
          flagGrant: true,
          flagAward: true,
          flagOutsideInvestment: true,
          crossed1CrRevenue: true,
          incubatorInvested: true,
          investmentAmountLakh: true,
          ipr: {
            select: {
              patentsCount: true,
              trademarksCount: true,
              copyrightsCount: true,
            },
          },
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
      prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", incubatorInvested: true } }),
      prisma.startup.aggregate({
        where: { deletedAt: null, approvalStatus: "APPROVED" },
        _sum: { investmentAmountLakh: true },
      }),
      prisma.startup.count({
        where: {
          deletedAt: null,
          OR: [{ flagCollegeFunding: true }, { incubatorInvested: true }, { flagOutsideInvestment: true }],
        },
      }),
      prisma.startup.count({ where: { deletedAt: null, flagGrant: true } }),
      prisma.startup.count({ where: { deletedAt: null, flagAward: true } }),
      prisma.startupIpr.count({
        where: {
          OR: [{ patentsCount: { gt: 0 } }, { trademarksCount: { gt: 0 } }, { copyrightsCount: { gt: 0 } }],
        },
      }),
      prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", crossed1CrRevenue: true } }),
    ]);

    const totalStartups = allStartups.length;
    const totalCapitalLakh = Number(totalCapitalDeployed._sum.investmentAmountLakh || 0);

    const operationalStatusBreakdown = { Yes: 0, No: 0, Unknown: 0 };
    const graduationStatusBreakdown = { Graduated: 0, "Not Graduated": 0, Unknown: 0 };
    const founderCategoryMap = new Map<string, number>();
    const sdgGoalsMap = new Map<string, number>();

    for (const startup of allStartups) {
      if (startup.isOperational === null) {
        operationalStatusBreakdown.Unknown++;
      } else if (startup.isOperational) {
        operationalStatusBreakdown.Yes++;
      } else {
        operationalStatusBreakdown.No++;
      }

      if (startup.hasGraduated === null) {
        graduationStatusBreakdown.Unknown++;
      } else if (startup.hasGraduated) {
        graduationStatusBreakdown.Graduated++;
      } else {
        graduationStatusBreakdown["Not Graduated"]++;
      }

      const founderType = startup.founderType || "Unknown";
      founderCategoryMap.set(founderType, (founderCategoryMap.get(founderType) || 0) + 1);

      if (startup.sdgGoals) {
        const goals = startup.sdgGoals.split(",").map((g) => g.trim()).filter((g) => g.length > 0);
        for (const goal of goals) {
          sdgGoalsMap.set(goal, (sdgGoalsMap.get(goal) || 0) + 1);
        }
      }
    }

    const operationalStatus = Object.entries(operationalStatusBreakdown).map(([name, value]) => ({ name, value }));
    const graduationStatus = Object.entries(graduationStatusBreakdown).map(([name, value]) => ({ name, value }));
    const founderCategory = Array.from(founderCategoryMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const sdgGoals = Array.from(sdgGoalsMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const portfolioHealthMetrics = {
      operational: operationalCount,
      graduated: graduatedCount,
      womenLed: womenLedCount,
      withFunding: startupsWithFunding,
      withGrant: startupsWithGrant,
      withAward: startupsWithAward,
      withIpr: startupsWithIpr,
      crossed1CrRevenue: crossedRevenue1Cr,
      total: totalStartups,
    };

    return NextResponse.json({
      kpis: {
        totalStartups,
        operationalCount,
        graduatedCount,
        womenLedCount,
        incubatorInvestedCount,
        totalCapitalDeployedLakh: totalCapitalLakh,
      },
      operationalStatus,
      graduationStatus,
      founderCategory,
      sdgGoals,
      portfolioHealthMetrics,
    });
  } catch (error) {
    return toServerError(error);
  }
}
