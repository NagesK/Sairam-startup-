import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth, toServerError } from "@/lib/api";
import { startupCreateSchema, startupFilterSchema } from "@/lib/validations/startup";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) {
    return authResult.error;
  }

  try {
    const params = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = startupFilterSchema.safeParse(params);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid query", details: parsed.error.flatten() }, { status: 400 });
    }

    const { page, pageSize, search, sector, founderType, approvalStatus, isOperational } = parsed.data;
    const where = {
      deletedAt: null,
      approvalStatus: approvalStatus ?? "APPROVED",
      ...(sector ? { sector } : {}),
      ...(founderType ? { founderType } : {}),
      ...(isOperational !== undefined ? { isOperational } : {}),
      ...(search
        ? {
            OR: [
              { incubateeName: { contains: search } },
              { contactName: { contains: search } },
              { cinNumber: { contains: search } },
            ],
          }
        : {}),
    };

    const [total, data] = await Promise.all([
      prisma.startup.count({ where }),
      prisma.startup.findMany({
        where,
        orderBy: { slNo: "asc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          ipr: true,
          documents: true,
        },
      }),
    ]);

    return NextResponse.json({ data, page, pageSize, total });
  } catch (error) {
    return toServerError(error);
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth("MANAGER");
  if ("error" in authResult) {
    return authResult.error;
  }

  try {
    const json = await request.json();
    const parsed = startupCreateSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload", details: parsed.error.flatten() }, { status: 400 });
    }

    const input = parsed.data;
    const approvalStatus = authResult.auth.role === "ADMIN" ? "APPROVED" : "PENDING";

    const buildCreateData = (slNo: number): Prisma.StartupCreateInput => ({
      slNo,
      incubateeName: input.incubateeName,
      approvalStatus,
      sector: input.sector,
      founderType: input.founderType,
      contactName: input.contactName,
      contactEmail: input.contactEmail,
      contactMobile: input.contactMobile,
      address: input.address,
      websiteUrl: input.websiteUrl,
      sdgGoals: input.sdgGoals,
      dateOfJoining: input.dateOfJoining ? new Date(`${input.dateOfJoining}T00:00:00.000Z`) : undefined,
      dateOfRegistration: input.dateOfRegistration ? new Date(`${input.dateOfRegistration}T00:00:00.000Z`) : undefined,
      cinNumber: input.cinNumber,
      yearsSurvived: input.yearsSurvived,
      whatsappGroup: input.whatsappGroup,
      hasGraduated: input.hasGraduated,
      dateOfGraduation: input.dateOfGraduation ? new Date(`${input.dateOfGraduation}T00:00:00.000Z`) : undefined,
      hasInvestmentAgreement: input.hasInvestmentAgreement,
      incubatorInvested: input.incubatorInvested,
      investmentAmountLakh: input.investmentAmountLakh,
      investmentSource: input.investmentSource,
      fundsReceived: input.fundsReceived,
      stage: input.stage,
      hasFollowonInvestment: input.hasFollowonInvestment,
      externalInvestmentLakh: input.externalInvestmentLakh,
      crossed1CrRevenue: input.crossed1CrRevenue,
      revenue1CrFy: input.revenue1CrFy,
      mouStatus: input.mouStatus,
      mouStartDate: input.mouStartDate ? new Date(`${input.mouStartDate}T00:00:00.000Z`) : undefined,
      mouEndDate: input.mouEndDate ? new Date(`${input.mouEndDate}T00:00:00.000Z`) : undefined,
      flagCollegeFunding: input.flagCollegeFunding,
      flagGrant: input.flagGrant,
      flagAward: input.flagAward,
      flagWomen: input.flagWomen,
      flagOutsideInvestment: input.flagOutsideInvestment,
      founderCommunity: input.founderCommunity,
      gstNumber: input.gstNumber,
      sectorDetail: input.sectorDetail,
      isOperational: input.isOperational,
      isOperationalAsOnDate: input.isOperationalAsOnDate,
      createdBy: authResult.auth.userId,
      ...(input.ipr
        ? {
            ipr: {
              create: {
                patentsCount: input.ipr.patentsCount ?? 0,
                copyrightsCount: input.ipr.copyrightsCount ?? 0,
                trademarksCount: input.ipr.trademarksCount ?? 0,
                institute: input.ipr.institute ?? null,
              },
            },
          }
        : {}),
    });

    let slNoCandidate = input.slNo;
    let startup: Awaited<ReturnType<typeof prisma.startup.create>> | null = null;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        startup = await prisma.startup.create({
          data: buildCreateData(slNoCandidate),
          include: {
            ipr: true,
          },
        });
        break;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          const target = Array.isArray(error.meta?.target) ? error.meta?.target.map(String) : [];
          const slNoConflict = target.some((entry) => entry === "sl_no" || entry === "slNo");

          if (slNoConflict) {
            const maxResult = await prisma.startup.aggregate({
              _max: { slNo: true },
            });
            slNoCandidate = (maxResult._max.slNo ?? 0) + 1;
            continue;
          }
        }

        throw error;
      }
    }

    if (!startup) {
      return NextResponse.json(
        {
          error: "Unable to allocate a unique SL. NO",
          details: "Please try again. The system could not resolve a duplicate SL. NO automatically.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(startup, { status: 201 });
  } catch (error) {
    return toServerError(error);
  }
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireAuth("ADMIN");
  if ("error" in authResult) {
    return authResult.error;
  }

  try {
    const shouldDeleteAll = request.nextUrl.searchParams.get("all") === "true";
    if (!shouldDeleteAll) {
      return NextResponse.json({ error: "Missing all=true flag" }, { status: 400 });
    }

    const deleted = await prisma.startup.deleteMany({});
    return NextResponse.json({ success: true, deletedCount: deleted.count });
  } catch (error) {
    return toServerError(error);
  }
}
