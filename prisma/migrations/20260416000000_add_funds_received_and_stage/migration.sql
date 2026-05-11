-- Add startup stage enum and new columns on startups table
CREATE TYPE "StartupStage" AS ENUM ('PRESEED', 'INVESTMENT', 'REVENUE');

ALTER TABLE "startups"
ADD COLUMN "funds_received" DECIMAL(14,2),
ADD COLUMN "stage" "StartupStage";
