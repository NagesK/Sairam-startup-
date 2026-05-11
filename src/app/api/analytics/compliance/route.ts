import { NextResponse } from "next/server";
import { requireAuth, toServerError } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const DOCUMENT_TYPES = [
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
] as const;

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  INCORPORATION_CERTIFICATE: "Incorporation Certificate",
  MOU_AGREEMENT: "MOU Agreement",
  ITR: "ITR",
  DPIIT: "DPIIT",
  LOI: "LOI",
  ROC: "ROC",
  COMPANY_PAN: "Company PAN",
  COMPANY_AADHAR: "Company Aadhar",
  GST_CERTIFICATE: "GST Number",
  SANCTION_ORDER: "Sanction Order",
  INVESTMENT_PROOF: "Investment Proof",
  GST_PROOF: "GST Proof",
  PATENTS_PROOF: "Patents Proof",
  COPYRIGHTS_PROOF: "Copyrights Proof",
  TRADEMARK_PROOF: "Trademark Proof",
};

export async function GET() {
  const authResult = await requireAuth("VIEWER");
  if ("error" in authResult) return authResult.error;

  try {
    const [totalStartups, whatsappGroupCount, investmentAgreementCount, allDocuments] = await Promise.all([
      prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED" } }),
      prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", whatsappGroup: true } }),
      prisma.startup.count({ where: { deletedAt: null, approvalStatus: "APPROVED", hasInvestmentAgreement: true } }),
      prisma.startupDocument.findMany({
        where: {
          startup: {
            deletedAt: null,
            approvalStatus: "APPROVED",
          },
        },
        select: {
          docType: true,
          startupId: true,
        },
      }),
    ]);

    const documentCompletenessMap = new Map<string, Set<string>>();

    for (const doc of allDocuments) {
      if (!documentCompletenessMap.has(doc.docType)) {
        documentCompletenessMap.set(doc.docType, new Set());
      }
      documentCompletenessMap.get(doc.docType)!.add(doc.startupId);
    }

    const documentCompleteness = DOCUMENT_TYPES.map((docType) => {
      const uniqueStartups = documentCompletenessMap.get(docType)?.size || 0;
      const label = DOCUMENT_TYPE_LABELS[docType] || docType;

      let colorCode = "red";
      if (uniqueStartups >= 40) {
        colorCode = "green";
      } else if (uniqueStartups >= 20) {
        colorCode = "yellow";
      }

      return {
        docType: label,
        count: uniqueStartups,
        total: totalStartups,
        colorCode,
      };
    });

    const dpiitRegisteredCount = documentCompletenessMap.get("DPIIT")?.size || 0;

    const membershipRates = {
      whatsappGroupCount,
      investmentAgreementCount,
      dpiitRegisteredCount,
      total: totalStartups,
    };

    return NextResponse.json({
      documentCompleteness,
      membershipRates,
    });
  } catch (error) {
    return toServerError(error);
  }
}
