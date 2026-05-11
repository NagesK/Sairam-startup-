import { NextResponse } from "next/server";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) return authResult.error;

  try {
    const allStartups = await prisma.startup.findMany({
      where: { deletedAt: null, approvalStatus: "APPROVED" },
      select: {
        dateOfJoining: true,
        dateOfRegistration: true,
        yearsSurvived: true,
        sector: true,
      },
    });

    const yearJoinedMap = new Map<number, number>();
    const yearRegisteredMap = new Map<number, number>();
    const yearsSurvivedBuckets = {
      "1yr": 0,
      "2yr": 0,
      "3yr": 0,
      "4yr": 0,
      "5+yr": 0,
      "Unknown": 0,
    };
    const sectorMap = new Map<string, number>();

    for (const startup of allStartups) {
      if (startup.dateOfJoining) {
        const year = new Date(startup.dateOfJoining).getFullYear();
        yearJoinedMap.set(year, (yearJoinedMap.get(year) || 0) + 1);
      }

      if (startup.dateOfRegistration) {
        const year = new Date(startup.dateOfRegistration).getFullYear();
        yearRegisteredMap.set(year, (yearRegisteredMap.get(year) || 0) + 1);
      }

      if (startup.yearsSurvived !== null && startup.yearsSurvived !== undefined) {
        const years = Number(startup.yearsSurvived);
        if (years >= 1 && years < 2) {
          yearsSurvivedBuckets["1yr"]++;
        } else if (years >= 2 && years < 3) {
          yearsSurvivedBuckets["2yr"]++;
        } else if (years >= 3 && years < 4) {
          yearsSurvivedBuckets["3yr"]++;
        } else if (years >= 4 && years < 5) {
          yearsSurvivedBuckets["4yr"]++;
        } else if (years >= 5) {
          yearsSurvivedBuckets["5+yr"]++;
        } else {
          yearsSurvivedBuckets["Unknown"]++;
        }
      } else {
        yearsSurvivedBuckets["Unknown"]++;
      }

      const sector = startup.sector?.trim() || "Unknown";
      sectorMap.set(sector, (sectorMap.get(sector) || 0) + 1);
    }

    const yearJoinedDistribution = Array.from(yearJoinedMap.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => a.year - b.year);

    const yearRegisteredDistribution = Array.from(yearRegisteredMap.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => a.year - b.year);

    const yearsSurvivedDistribution = Object.entries(yearsSurvivedBuckets).map(([bucket, count]) => ({
      bucket,
      count,
    }));

    const MIN_SECTOR_COUNT = 5;
    const sectorBreakdown: Array<{ sector: string; count: number }> = [];
    let unclassifiedCount = 0;

    for (const [sector, count] of sectorMap.entries()) {
      if (count >= MIN_SECTOR_COUNT) {
        sectorBreakdown.push({ sector, count });
      } else {
        unclassifiedCount += count;
      }
    }

    sectorBreakdown.sort((a, b) => b.count - a.count);

    if (unclassifiedCount > 0) {
      sectorBreakdown.push({ sector: "Unclassified", count: unclassifiedCount });
    }

    return NextResponse.json({
      yearJoinedDistribution,
      yearRegisteredDistribution,
      yearsSurvivedDistribution,
      sectorBreakdown,
    });
  } catch (error) {
    return toServerError(error);
  }
}
