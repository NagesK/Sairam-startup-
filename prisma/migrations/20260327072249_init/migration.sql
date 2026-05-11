-- CreateEnum
CREATE TYPE "FounderType" AS ENUM ('FACULTY', 'STUDENT', 'FOUNDER', 'ALUMNI');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'MANAGER', 'VIEWER');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('INCORPORATION_CERTIFICATE', 'MOU_AGREEMENT', 'ITR', 'DPIIT', 'LOI', 'ROC', 'COMPANY_PAN', 'COMPANY_AADHAR', 'GST_CERTIFICATE', 'OTHER');

-- CreateTable
CREATE TABLE "startups" (
    "id" UUID NOT NULL,
    "sl_no" INTEGER NOT NULL,
    "incubatee_name" VARCHAR(255) NOT NULL,
    "date_of_registration" DATE,
    "date_of_joining" DATE,
    "is_operational" BOOLEAN NOT NULL DEFAULT true,
    "years_survived" DECIMAL(4,1),
    "website_url" TEXT,
    "sector" VARCHAR(255),
    "sector_detail" TEXT,
    "sdg_goals" VARCHAR(255),
    "address" TEXT,
    "founder_type" "FounderType",
    "contact_name" VARCHAR(255),
    "contact_email" VARCHAR(255),
    "contact_mobile" VARCHAR(20),
    "whatsapp_group" BOOLEAN NOT NULL DEFAULT false,
    "founder_community" VARCHAR(100),
    "cin_number" VARCHAR(50),
    "gst_number" VARCHAR(20),
    "has_graduated" BOOLEAN NOT NULL DEFAULT false,
    "date_of_graduation" DATE,
    "has_investment_agreement" BOOLEAN NOT NULL DEFAULT false,
    "incubator_invested" BOOLEAN NOT NULL DEFAULT false,
    "investment_amount_lakh" DECIMAL(12,4),
    "investment_source" VARCHAR(100),
    "has_followon_investment" BOOLEAN NOT NULL DEFAULT false,
    "external_investment_lakh" DECIMAL(12,4),
    "crossed_1cr_revenue" BOOLEAN NOT NULL DEFAULT false,
    "revenue_1cr_fy" VARCHAR(10),
    "flag_college_funding" BOOLEAN NOT NULL DEFAULT false,
    "flag_grant" BOOLEAN NOT NULL DEFAULT false,
    "flag_award" BOOLEAN NOT NULL DEFAULT false,
    "flag_women" BOOLEAN NOT NULL DEFAULT false,
    "flag_outside_investment" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),
    "created_by" UUID,

    CONSTRAINT "startups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "startup_ipr" (
    "id" UUID NOT NULL,
    "startup_id" UUID NOT NULL,
    "patents_count" INTEGER NOT NULL DEFAULT 0,
    "copyrights_count" INTEGER NOT NULL DEFAULT 0,
    "trademarks_count" INTEGER NOT NULL DEFAULT 0,
    "institute" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "startup_ipr_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "startup_documents" (
    "id" UUID NOT NULL,
    "startup_id" UUID NOT NULL,
    "doc_type" "DocumentType" NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "storage_path" TEXT NOT NULL,
    "file_size_bytes" INTEGER NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "uploaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uploaded_by" UUID,

    CONSTRAINT "startup_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "full_name" VARCHAR(255) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "role" "UserRole" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "startups_sl_no_key" ON "startups"("sl_no");

-- CreateIndex
CREATE UNIQUE INDEX "startups_cin_number_key" ON "startups"("cin_number");

-- CreateIndex
CREATE INDEX "idx_startups_incubatee_name" ON "startups"("incubatee_name");

-- CreateIndex
CREATE INDEX "idx_startups_sector" ON "startups"("sector");

-- CreateIndex
CREATE INDEX "idx_startups_contact_name" ON "startups"("contact_name");

-- CreateIndex
CREATE UNIQUE INDEX "startup_ipr_startup_id_key" ON "startup_ipr"("startup_id");

-- CreateIndex
CREATE INDEX "idx_startup_documents_startup_doc_type" ON "startup_documents"("startup_id", "doc_type");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- AddForeignKey
ALTER TABLE "startup_ipr" ADD CONSTRAINT "startup_ipr_startup_id_fkey" FOREIGN KEY ("startup_id") REFERENCES "startups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "startup_documents" ADD CONSTRAINT "startup_documents_startup_id_fkey" FOREIGN KEY ("startup_id") REFERENCES "startups"("id") ON DELETE CASCADE ON UPDATE CASCADE;
