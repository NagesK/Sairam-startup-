import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth";
import type { AppRole } from "@/lib/rbac";
import { canAccess } from "@/lib/rbac";

export async function requireAuth(requiredRole: AppRole = "VIEWER") {
  const auth = await getAuthContext();

  if (!auth) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  if (!canAccess(requiredRole, auth.role)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { auth };
}

export function toServerError(error: unknown) {
  const prismaCode = (error as { code?: string } | null)?.code;
  if (prismaCode === "P1001") {
    return NextResponse.json(
      {
        error: "Database unavailable",
        details: "Unable to reach database server. Please try again in a moment.",
      },
      { status: 503 },
    );
  }

  return NextResponse.json(
    {
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error",
    },
    { status: 500 },
  );
}
