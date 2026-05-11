import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api";
import { getImportJob } from "@/lib/startup-import-queue";

type RouteContext = {
  params: Promise<{ jobId: string }>;
};

export async function GET(_: NextRequest, context: RouteContext) {
  const authResult = await requireAuth("ADMIN");
  if ("error" in authResult) return authResult.error;

  const { jobId } = await context.params;
  const job = getImportJob(jobId);

  if (!job) {
    return NextResponse.json({ error: "Import job not found" }, { status: 404 });
  }

  return NextResponse.json(job);
}
