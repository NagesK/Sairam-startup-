import { NextResponse } from "next/server";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) return authResult.error;

  try {
    const [totalStartups, operationalCount, graduatedCount, womenLedCount, totalIpr] = await Promise.all([
      prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED" } }),
      prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", isOperational: true } }),
      prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", hasGraduated: true } }),
      prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", flagWomen: true } }),
      prisma.startupIpr.aggregate({
        _sum: {
          patentsCount: true,
          trademarksCount: true,
          copyrightsCount: true,
        },
      }),
    ]);

    return NextResponse.json({
      totalStartups,
      operationalCount,
      graduatedCount,
      womenLedCount,
      ipr: {
        patents: totalIpr._sum.patentsCount ?? 0,
        trademarks: totalIpr._sum.trademarksCount ?? 0,
        copyrights: totalIpr._sum.copyrightsCount ?? 0,
      },
    });
  } catch (error) {
    return toServerError(error);
  }
}
