import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth, toServerError } from "@/lib/api";
import { clearStartupRejectionReason, setStartupRejectionReason } from "@/lib/approval-rejections";
import { startupCreateSchema } from "@/lib/validations/startup";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_: NextRequest, context: RouteContext) {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) return authResult.error;

  try {
    const { id } = await context.params;
    const startup = await prisma.startup.findFirst({
      where: { id, deletedAt: null },
      include: { ipr: true, documents: true },
    });

    if (!startup) {
      return NextResponse.json({ error: "Startup not found" }, { status: 404 });
    }

    return NextResponse.json(startup);
  } catch (error) {
    return toServerError(error);
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const authResult = await requireAuth("ADMIN");
  if ("error" in authResult) return authResult.error;

  try {
    const { id } = await context.params;
    const json = await request.json();
    const parsed = startupCreateSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload", details: parsed.error.flatten() }, { status: 400 });
    }

    const startup = await prisma.startup.update({
      where: { id },
      data: {
        ...parsed.data,
        approvalStatus: authResult.auth.role === "ADMIN" ? "APPROVED" : "PENDING",
      } as Prisma.StartupUpdateInput,
    });

    return NextResponse.json(startup);
  } catch (error) {
    return toServerError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const authResult = await requireAuth("ADMIN");
  if ("error" in authResult) return authResult.error;

  try {
    const { id } = await context.params;
    const json = await request.json();

    // Extract field and value from the request
    const fieldName = Object.keys(json)[0];
    const fieldValue = json[fieldName];

    if (fieldName === "approvalStatus") {
      const nextApprovalStatus = String(fieldValue);
      const rejectionReason = typeof json.rejectionReason === "string" ? json.rejectionReason.trim() : "";

      if (!["PENDING", "APPROVED", "REJECTED"].includes(nextApprovalStatus)) {
        return NextResponse.json({ error: "Invalid approval status" }, { status: 400 });
      }

      if (nextApprovalStatus === "REJECTED" && !rejectionReason) {
        return NextResponse.json({ error: "Rejection reason is required" }, { status: 400 });
      }

      const startup = await prisma.startup.update({
        where: { id },
        data: { approvalStatus: nextApprovalStatus as "PENDING" | "APPROVED" | "REJECTED" },
        include: {
          ipr: true,
          documents: true,
        },
      });

      if (nextApprovalStatus === "REJECTED") {
        await setStartupRejectionReason({
          startupId: id,
          reason: rejectionReason,
          rejectedBy: authResult.auth.userId,
        });
      } else {
        await clearStartupRejectionReason(id);
      }

      return NextResponse.json(startup);
    }

    // Handle nested IPR fields
    if (fieldName && fieldName.startsWith("ipr.")) {
      const iprField = fieldName.split(".")[1];

      // First, ensure IPR record exists
      const startup = await prisma.startup.findUnique({
        where: { id },
        include: { ipr: true },
      });

      if (!startup) {
        return NextResponse.json({ error: "Startup not found" }, { status: 404 });
      }

      if (startup.ipr) {
        // Update existing IPR
        await prisma.startupIpr.update({
          where: { id: startup.ipr.id },
          data: { [iprField]: fieldValue },
        });
      } else {
        // Create new IPR record
        await prisma.startupIpr.create({
          data: {
            startupId: id,
            [iprField]: fieldValue,
          },
        });
      }

      const updatedStartup = await prisma.startup.findUnique({
        where: { id },
        include: { ipr: true, documents: true },
      });

      return NextResponse.json(updatedStartup);
    }

    // Handle regular startup fields
    // Convert string values to appropriate types
    let convertedValue = fieldValue;
    const dateFields = new Set(["dateOfRegistration", "dateOfJoining", "dateOfGraduation", "mouStartDate", "mouEndDate"]);
    const enumFields = new Set(["stage", "mouStatus", "founderType", "approvalStatus"]);

    // Type conversion based on field name
    if (fieldName && typeof fieldValue === "string") {
      if (dateFields.has(fieldName)) {
        convertedValue = fieldValue.trim() === "" ? null : new Date(`${fieldValue}T00:00:00.000Z`);
      } else if (enumFields.has(fieldName)) {
        // Enum fields stay as strings; empty string becomes null
        convertedValue = fieldValue.trim() === "" ? null : fieldValue;
      } else if (fieldValue.toLowerCase() === "yes" || fieldValue.toLowerCase() === "true") {
        convertedValue = true;
      } else if (fieldValue.toLowerCase() === "no" || fieldValue.toLowerCase() === "false") {
        convertedValue = false;
      } else if (fieldValue === "") {
        convertedValue = null;
      } else if (!isNaN(Number(fieldValue)) &&
                 (fieldName.includes("Amount") || fieldName.includes("Count") ||
                  fieldName === "yearsSurvived" || fieldName === "slNo" || fieldName === "fundsReceived")) {
        convertedValue = Number(fieldValue);
      }
    }

    const startup = await prisma.startup.update({
      where: { id },
      data: { [fieldName]: convertedValue },
      include: {
        ipr: true,
        documents: true,
      },
    });

    return NextResponse.json(startup);
  } catch (error) {
    console.error("PATCH error:", error);
    return toServerError(error);
  }
}

export async function DELETE(_: NextRequest, context: RouteContext) {
  const authResult = await requireAuth("ADMIN");
  if ("error" in authResult) return authResult.error;

  try {
    const { id } = await context.params;
    const startup = await prisma.startup.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return NextResponse.json(startup);
  } catch (error) {
    return toServerError(error);
  }
}
