import { prisma } from "@/lib/prisma";
import { StartupsPageClient } from "@/components/startups/StartupsPageClient";
import { getAuthContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

const toSerializableNumber = (value: unknown): number | null => {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isNaN(value) ? null : value;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

export default async function StartupsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; new?: string; last?: string }>;
}) {
  const params = await searchParams;
  const search = params.search?.trim() ?? "";
  const openNewRow = params.new === "1";
  const goLastPage = params.last === "1";
  const auth = await getAuthContext();

  let activeCount = 0;
  let inactiveCount = 0;
  let graduatedCount = 0;
  let fundedCount = 0;
  let rows: Array<{ id: string; slNo: number; [key: string]: unknown }> = [];
  let dbUnavailable = false;

  try {
    const [active, inactive, graduated, funded, rawRows] = await Promise.all([
      prisma.startup.count({
        where: { deletedAt: null, approvalStatus: "APPROVED", isOperational: true },
      }),
      prisma.startup.count({
        where: { deletedAt: null, approvalStatus: "APPROVED", isOperational: false },
      }),
      prisma.startup.count({
        where: { deletedAt: null, approvalStatus: "APPROVED", hasGraduated: true },
      }),
      prisma.startup.count({
        where: { deletedAt: null, approvalStatus: "APPROVED", incubatorInvested: true },
      }),
      prisma.startup.findMany({
        where: {
          deletedAt: null,
          approvalStatus: "APPROVED",
          ...(search
            ? {
                OR: [{ incubateeName: { contains: search } }, { contactName: { contains: search } }],
              }
            : {}),
        },
        orderBy: { slNo: "asc" },
        include: {
          ipr: true,
          documents: true,
        },
      }),
    ]);

    activeCount = active;
    inactiveCount = inactive;
    graduatedCount = graduated;
    fundedCount = funded;
    rows = rawRows.map((row: typeof rawRows[0]) => ({
      ...row,
      yearsSurvived: toSerializableNumber(row.yearsSurvived),
      investmentAmountLakh: toSerializableNumber(row.investmentAmountLakh),
      fundsReceived: toSerializableNumber(row.fundsReceived),
      externalInvestmentLakh: toSerializableNumber(row.externalInvestmentLakh),
    }));
  } catch (error) {
    dbUnavailable = true;
    console.error("Failed to load startups page data:", error);
    // Log detailed error info for debugging
    if (error instanceof Error) {
      console.error("Error message:", error.message);
      console.error("Error stack:", error.stack);
      const prismaError = error as any;
      if (prismaError.code) console.error("Error code:", prismaError.code);
      if (prismaError.meta) console.error("Error meta:", prismaError.meta);
    }
  }

  const totalCount = rows.length;

  return (
    <StartupsPageClient
      rows={rows}
      openNewRow={openNewRow}
      goLastPage={goLastPage}
      dbUnavailable={dbUnavailable}
        role={auth?.role ?? null}
      initialKpis={{
        total: totalCount,
        active: activeCount,
        inactive: inactiveCount,
        graduated: graduatedCount,
        funded: fundedCount,
      }}
    />
  );
}
