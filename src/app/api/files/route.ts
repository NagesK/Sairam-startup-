import { NextRequest, NextResponse } from "next/server";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { fileSignSchema } from "@/lib/validations/startup";

const saveFileSchema = fileSignSchema.extend({
  path: fileSignSchema.shape.fileName,
});

export async function POST(request: NextRequest) {
  const authResult = await requireAuth("MANAGER");
  if ("error" in authResult) return authResult.error;

  try {
    const json = await request.json();
    const parsed = saveFileSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload", details: parsed.error.flatten() }, { status: 400 });
    }

    const record = await prisma.startupDocument.create({
      data: {
        startupId: parsed.data.startupId,
        docType: parsed.data.docType,
        fileName: parsed.data.fileName,
        storagePath: parsed.data.path,
        fileSizeBytes: parsed.data.fileSizeBytes,
        mimeType: parsed.data.mimeType,
        uploadedBy: authResult.auth.userId,
      },
    });

    return NextResponse.json(record, { status: 201 });
  } catch (error) {
    return toServerError(error);
  }
}
