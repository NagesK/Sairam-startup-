-- CreateEnum
CREATE TYPE "MouStatus" AS ENUM ('ACTIVE', 'NO', 'EXPIRED', 'SOON_TO_EXPIRE');

-- AlterTable
ALTER TABLE "startups" ADD COLUMN     "mou_end_date" DATE,
ADD COLUMN     "mou_start_date" DATE,
ADD COLUMN     "mou_status" "MouStatus";
