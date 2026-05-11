-- AlterTable
ALTER TABLE "startups"
ADD COLUMN "is_operational_as_on_date" BOOLEAN NOT NULL DEFAULT true;

-- Backfill from existing operational status for historical records
UPDATE "startups"
SET "is_operational_as_on_date" = "is_operational"
WHERE "is_operational_as_on_date" IS DISTINCT FROM "is_operational";
