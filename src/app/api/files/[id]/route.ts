import { NextRequest, NextResponse } from "next/server";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "startups";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_: NextRequest, context: RouteContext) {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) return authResult.error;

  try {
    const { id } = await context.params;
    const document = await prisma.startupDocument.findUnique({ where: { id } });

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.storage.from(STORAGE_BUCKET).createSignedUrl(document.storagePath, 3600);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ url: data.signedUrl, expiresIn: 3600 });
  } catch (error) {
    return toServerError(error);
  }
}

export async function DELETE(_: NextRequest, context: RouteContext) {
  const authResult = await requireAuth("MANAGER");
  if ("error" in authResult) return authResult.error;

  try {
    const { id } = await context.params;
    const document = await prisma.startupDocument.findUnique({ where: { id } });

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([document.storagePath]);
    await prisma.startupDocument.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return toServerError(error);
  }
}
