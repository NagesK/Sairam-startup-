import { prisma } from "@/lib/prisma";

const tableReady = { value: false };

async function ensureTable() {
  if (tableReady.value) return;

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS startup_rejection_reasons (
      startup_id UUID PRIMARY KEY REFERENCES startups(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      rejected_by UUID,
      rejected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  tableReady.value = true;
}

export async function setStartupRejectionReason(params: {
  startupId: string;
  reason: string;
  rejectedBy: string;
}) {
  await ensureTable();

  await prisma.$executeRaw`
    INSERT INTO startup_rejection_reasons (startup_id, reason, rejected_by, rejected_at, updated_at)
    VALUES (${params.startupId}::uuid, ${params.reason}, ${params.rejectedBy}::uuid, NOW(), NOW())
    ON CONFLICT (startup_id)
    DO UPDATE SET
      reason = EXCLUDED.reason,
      rejected_by = EXCLUDED.rejected_by,
      rejected_at = NOW(),
      updated_at = NOW();
  `;
}

export async function clearStartupRejectionReason(startupId: string) {
  await ensureTable();

  await prisma.$executeRaw`
    DELETE FROM startup_rejection_reasons
    WHERE startup_id = ${startupId}::uuid;
  `;
}

export async function getRejectionReasonMap(startupIds: string[]) {
  if (startupIds.length === 0) return new Map<string, string>();

  await ensureTable();

  const rows = await prisma.$queryRaw<Array<{ startup_id: string; reason: string }>>`
    SELECT startup_id, reason
    FROM startup_rejection_reasons
    WHERE startup_id = ANY(${startupIds}::uuid[]);
  `;

  return new Map(rows.map((row) => [row.startup_id, row.reason]));
}
