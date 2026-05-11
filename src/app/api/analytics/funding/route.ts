import { NextResponse } from "next/server";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) return authResult.error;

  try {
    const [totalStartups, incubatorInvestedCount, investmentAgreementCount, crossedRevenue1CrCount, allStartups] =
      await Promise.all([
        prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED" } }),
        prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", incubatorInvested: true } }),
        prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", hasInvestmentAgreement: true } }),
        prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", crossed1CrRevenue: true } }),
        prisma.startup.findMany({
          where: { deletedAt: null, approvalStatus: "APPROVED" },
          select: {
            flagCollegeFunding: true,
            flagGrant: true,
            flagAward: true,
            flagOutsideInvestment: true,
            flagWomen: true,
          },
        }),
      ]);

    const investmentPipeline = [
      { stage: "Total Startups", count: totalStartups },
      { stage: "Incubator Invested", count: incubatorInvestedCount },
      { stage: "Investment Agreement Signed", count: investmentAgreementCount },
      { stage: "Crossed ₹1 Cr Revenue", count: crossedRevenue1CrCount },
    ];

    let collegeFundingCount = 0;
    let grantCount = 0;
    let awardCount = 0;
    let outsideInvestmentCount = 0;
    let womenLedCount = 0;

    for (const startup of allStartups) {
      if (startup.flagCollegeFunding) collegeFundingCount++;
      if (startup.flagGrant) grantCount++;
      if (startup.flagAward) awardCount++;
      if (startup.flagOutsideInvestment) outsideInvestmentCount++;
      if (startup.flagWomen) womenLedCount++;
    }

    const achievementFlags = [
      { flag: "College Funding", count: collegeFundingCount },
      { flag: "Grant", count: grantCount },
      { flag: "Award", count: awardCount },
      { flag: "Outside Investment", count: outsideInvestmentCount },
      { flag: "Women-Led", count: womenLedCount },
    ];

    const fundingPercentages = {
      collegeFundedPercent: collegeFundingCount,
      grantPercent: grantCount,
      awardPercent: awardCount,
      total: totalStartups,
    };

    return NextResponse.json({
      investmentPipeline,
      achievementFlags,
      fundingPercentages,
    });
  } catch (error) {
    return toServerError(error);
  }
}
