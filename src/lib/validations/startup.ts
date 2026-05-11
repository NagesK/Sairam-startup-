import { z } from "zod";

const optionalNumber = z.number().nullable().optional();

export const startupFilterSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  sector: z.string().optional(),
  founderType: z.enum(["FACULTY", "STUDENT", "FOUNDER", "ALUMNI"]).optional(),
  approvalStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  isOperational: z
    .enum(["true", "false"])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === "true")),
});

export const startupCreateSchema = z.object({
  slNo: z.number().int().positive(),
  incubateeName: z.string().min(2).max(255),
  sector: z.string().max(255).optional(),
  founderType: z.enum(["FACULTY", "STUDENT", "FOUNDER", "ALUMNI"]).optional(),
  contactName: z.string().max(255).optional(),
  contactEmail: z.string().email().optional(),
  contactMobile: z.string().max(20).optional(),
  address: z.string().max(1000).optional(),
  websiteUrl: z.string().max(255).optional(),
  sdgGoals: z.string().max(255).optional(),
  dateOfJoining: z.string().optional(),
  dateOfRegistration: z.string().optional(),
  cinNumber: z.string().max(50).optional(),
  yearsSurvived: optionalNumber,
  whatsappGroup: z.boolean().optional(),
  hasGraduated: z.boolean().optional(),
  dateOfGraduation: z.string().optional(),
  hasInvestmentAgreement: z.boolean().optional(),
  incubatorInvested: z.boolean().optional(),
  investmentAmountLakh: optionalNumber,
  investmentSource: z.string().max(100).optional(),
  fundsReceived: optionalNumber,
  stage: z.enum(["PRESEED", "INVESTMENT", "REVENUE"]).optional(),
  hasFollowonInvestment: z.boolean().optional(),
  externalInvestmentLakh: optionalNumber,
  crossed1CrRevenue: z.boolean().optional(),
  revenue1CrFy: z.string().max(10).optional(),
  flagCollegeFunding: z.boolean().optional(),
  flagGrant: z.boolean().optional(),
  flagAward: z.boolean().optional(),
  flagWomen: z.boolean().optional(),
  flagOutsideInvestment: z.boolean().optional(),
  mouStatus: z.enum(["ACTIVE", "NO", "EXPIRED", "SOON_TO_EXPIRE"]).optional(),
  mouStartDate: z.string().optional(),
  mouEndDate: z.string().optional(),
  founderCommunity: z.string().max(100).optional(),
  gstNumber: z.string().max(20).optional(),
  sectorDetail: z.string().max(255).optional(),
  ipr: z.object({
    patentsCount: z.number().int().min(0).nullable().optional(),
    copyrightsCount: z.number().int().min(0).nullable().optional(),
    trademarksCount: z.number().int().min(0).nullable().optional(),
    institute: z.string().max(255).nullable().optional(),
  }).optional(),
  isOperational: z.boolean().default(true),
  isOperationalAsOnDate: z.boolean().default(true),
});

export const startupPatchSchema = startupCreateSchema.partial();

export const fileSignSchema = z.object({
  startupId: z.string().uuid(),
  docType: z.enum([
    "INCORPORATION_CERTIFICATE",
    "MOU_AGREEMENT",
    "ITR",
    "DPIIT",
    "LOI",
    "ROC",
    "COMPANY_PAN",
    "COMPANY_AADHAR",
    "GST_CERTIFICATE",
    "SANCTION_ORDER",
    "INVESTMENT_PROOF",
    "GST_PROOF",
    "PATENTS_PROOF",
    "COPYRIGHTS_PROOF",
    "TRADEMARK_PROOF",
    "OTHER",
  ]),
  fileName: z.string().min(1).max(255),
  mimeType: z.enum(["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"]),
  fileSizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
});
