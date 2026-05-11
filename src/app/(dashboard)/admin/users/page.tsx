import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminConsole } from "@/components/admin/AdminConsole";

const startupAdminTableSelect = {
  id: true,
  slNo: true,
  incubateeName: true,
  approvalStatus: true,
  dateOfRegistration: true,
  dateOfJoining: true,
  isOperational: true,
  isOperationalAsOnDate: true,
  yearsSurvived: true,
  websiteUrl: true,
  sector: true,
  sectorDetail: true,
  sdgGoals: true,
  address: true,
  founderType: true,
  contactName: true,
  contactEmail: true,
  contactMobile: true,
  whatsappGroup: true,
  founderCommunity: true,
  cinNumber: true,
  gstNumber: true,
  hasGraduated: true,
  dateOfGraduation: true,
  hasInvestmentAgreement: true,
  incubatorInvested: true,
  investmentAmountLakh: true,
  investmentSource: true,
  fundsReceived: true,
  stage: true,
  hasFollowonInvestment: true,
  externalInvestmentLakh: true,
  crossed1CrRevenue: true,
  revenue1CrFy: true,
  flagCollegeFunding: true,
  flagGrant: true,
  flagAward: true,
  flagWomen: true,
  flagOutsideInvestment: true,
  mouStatus: true,
  mouStartDate: true,
  mouEndDate: true,
  createdAt: true,
  ipr: {
    select: {
      patentsCount: true,
      copyrightsCount: true,
      trademarksCount: true,
      institute: true,
    },
  },
  documents: {
    select: {
      id: true,
      docType: true,
      fileName: true,
      uploadedAt: true,
    },
  },
} as const;

export default async function AdminUsersPage() {
  const auth = await getAuthContext();
  if (!auth) {
    redirect("/login");
  }

  if (auth.role !== "ADMIN") {
    redirect("/startups");
  }

  const [users, pendingStartups, approvedStartups] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        department: true,
        isActive: true,
        createdAt: true,
      },
    }),
    prisma.startup.findMany({
      where: { deletedAt: null, approvalStatus: "PENDING" },
      orderBy: { createdAt: "desc" },
      select: startupAdminTableSelect,
    }),
    prisma.startup.findMany({
      where: { deletedAt: null, approvalStatus: "APPROVED" },
      orderBy: { createdAt: "desc" },
      select: startupAdminTableSelect,
    }),
  ]);

  return <AdminConsole users={users} pendingStartups={pendingStartups} approvedStartups={approvedStartups} />;
}
