import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { requireAuth, toServerError } from "@/lib/api";
import { fileSignSchema } from "@/lib/validations/startup";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "startups";

async function ensureStorageBucketExists() {
  const supabaseAdmin = getSupabaseAdmin();
  const { data: bucket, error: getBucketError } = await supabaseAdmin.storage.getBucket(STORAGE_BUCKET);

  if (bucket) {
    return;
  }

  if (getBucketError && !/not found|does not exist/i.test(getBucketError.message)) {
    throw new Error(getBucketError.message);
  }

  const { error: createBucketError } = await supabaseAdmin.storage.createBucket(STORAGE_BUCKET, {
    public: false,
  });

  if (createBucketError && !/already exists/i.test(createBucketError.message)) {
    throw new Error(createBucketError.message);
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth("MANAGER");
  if ("error" in authResult) return authResult.error;

  try {
    const json = await request.json();
    const parsed = fileSignSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload", details: parsed.error.flatten() }, { status: 400 });
    }

    const { startupId, docType, fileName } = parsed.data;
    const safeFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `startups/${startupId}/${docType.toLowerCase()}/${randomUUID()}-${safeFileName}`;

    await ensureStorageBucketExists();

    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.storage.from(STORAGE_BUCKET).createSignedUploadUrl(filePath);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      path: filePath,
      token: data.token,
      signedUrl: data.signedUrl,
    });
  } catch (error) {
    return toServerError(error);
  }
}
