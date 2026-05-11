import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, toServerError } from "@/lib/api";
import { getRejectionReasonMap } from "@/lib/approval-rejections";

type NotificationItem = {
  id: string;
  type: "STATUS_UPDATE" | "NEW_ENTRY";
  message: string;
  createdAt: string;
};

export async function GET() {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) {
    return authResult.error;
  }

  try {
    const { userId, role } = authResult.auth;
    const notifications: NotificationItem[] = [];

    if (role === "MANAGER") {
      const statusRows = await prisma.startup.findMany({
        where: {
          deletedAt: null,
          createdBy: userId,
          approvalStatus: { in: ["APPROVED", "REJECTED"] },
        },
        orderBy: { updatedAt: "desc" },
        take: 30,
        select: {
          id: true,
          incubateeName: true,
          approvalStatus: true,
          updatedAt: true,
        },
      });

      const rejectedStartupIds = statusRows.filter((row) => row.approvalStatus === "REJECTED").map((row) => row.id);
      const rejectionReasons = await getRejectionReasonMap(rejectedStartupIds);

      for (const row of statusRows) {
        const statusLabel = row.approvalStatus === "APPROVED" ? "approved" : "rejected";
        const rejectionReason = row.approvalStatus === "REJECTED" ? rejectionReasons.get(row.id) : null;
        const message = row.approvalStatus === "REJECTED" && rejectionReason
          ? `Your startup \"${row.incubateeName}\" was ${statusLabel}. Reason: ${rejectionReason}`
          : `Your startup \"${row.incubateeName}\" was ${statusLabel}.`;
        notifications.push({
          id: `status-${row.id}-${row.approvalStatus}-${row.updatedAt.toISOString()}`,
          type: "STATUS_UPDATE",
          message,
          createdAt: row.updatedAt.toISOString(),
        });
      }
    }

    if (role === "ADMIN") {
      const pendingRows = await prisma.startup.findMany({
        where: {
          deletedAt: null,
          approvalStatus: "PENDING",
          createdBy: { not: null },
        },
        orderBy: { createdAt: "desc" },
        take: 30,
        select: {
          id: true,
          incubateeName: true,
          createdAt: true,
          createdBy: true,
        },
      });

      const creatorIds = Array.from(new Set(pendingRows.map((row) => row.createdBy).filter((id): id is string => Boolean(id))));
      const creatorRows = creatorIds.length
        ? await prisma.user.findMany({
            where: { id: { in: creatorIds } },
            select: { id: true, fullName: true },
          })
        : [];

      const creatorMap = new Map(creatorRows.map((row) => [row.id, row.fullName]));

      for (const row of pendingRows) {
        const creatorName = row.createdBy ? creatorMap.get(row.createdBy) : null;
        notifications.push({
          id: `entry-${row.id}-${row.createdAt.toISOString()}`,
          type: "NEW_ENTRY",
          message: `New entry was made by ${creatorName ?? "HoD"}: ${row.incubateeName}.`,
          createdAt: row.createdAt.toISOString(),
        });
      }
    }

    notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({
      userId,
      role,
      notifications: notifications.slice(0, 30),
    });
  } catch (error) {
    return toServerError(error);
  }
}
