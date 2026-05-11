"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { formatRoleLabel } from "@/lib/rbac";

type AdminUser = {
  id: string;
  fullName: string;
  email: string;
  role: "ADMIN" | "MANAGER" | "VIEWER";
  department?: Department | null;
  isActive: boolean;
  createdAt: string | Date;
};

type Department =
  | "CSE"
  | "ECE"
  | "MECH"
  | "CIVIL"
  | "EEE"
  | "IT"
  | "AIDS"
  | "CSBS"
  | "EI"
  | "MECHATRONICS"
  | "CCE"
  | "AIML"
  | "CYBERSECURITY"
  | "IOT"
  | "EICE"
  | "CSE_MTECH";

type FounderType = "FACULTY" | "STUDENT" | "FOUNDER" | "ALUMNI";
type StartupStage = "PRESEED" | "INVESTMENT" | "REVENUE";
type MouStatus = "ACTIVE" | "NO" | "EXPIRED" | "SOON_TO_EXPIRE";
type DocumentType =
  | "INCORPORATION_CERTIFICATE"
  | "MOU_AGREEMENT"
  | "ITR"
  | "DPIIT"
  | "LOI"
  | "ROC"
  | "COMPANY_PAN"
  | "COMPANY_AADHAR"
  | "GST_CERTIFICATE"
  | "SANCTION_ORDER"
  | "INVESTMENT_PROOF"
  | "GST_PROOF"
  | "PATENTS_PROOF"
  | "COPYRIGHTS_PROOF"
  | "TRADEMARK_PROOF"
  | "OTHER";

type StartupRecord = {
  id: string;
  slNo: number;
  incubateeName: string;
  contactName: string | null;
  contactEmail: string | null;
  contactMobile: string | null;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  dateOfRegistration?: string | Date | null;
  dateOfJoining?: string | Date | null;
  isOperational?: boolean;
  isOperationalAsOnDate?: boolean;
  yearsSurvived?: unknown;
  websiteUrl?: string | null;
  sector?: string | null;
  sectorDetail?: string | null;
  sdgGoals?: string | null;
  address?: string | null;
  founderType?: FounderType | null;
  whatsappGroup?: boolean;
  founderCommunity?: string | null;
  cinNumber?: string | null;
  gstNumber?: string | null;
  hasGraduated?: boolean;
  dateOfGraduation?: string | Date | null;
  hasInvestmentAgreement?: boolean;
  incubatorInvested?: boolean;
  investmentAmountLakh?: unknown;
  investmentSource?: string | null;
  fundsReceived?: unknown;
  stage?: StartupStage | null;
  hasFollowonInvestment?: boolean;
  externalInvestmentLakh?: unknown;
  crossed1CrRevenue?: boolean;
  revenue1CrFy?: string | null;
  flagCollegeFunding?: boolean;
  flagGrant?: boolean;
  flagAward?: boolean;
  flagWomen?: boolean;
  flagOutsideInvestment?: boolean;
  mouStatus?: MouStatus | null;
  mouStartDate?: string | Date | null;
  mouEndDate?: string | Date | null;
  createdAt: string | Date;
  ipr?: {
    patentsCount?: number;
    copyrightsCount?: number;
    trademarksCount?: number;
    institute?: string | null;
  } | null;
  documents?: {
    id: string;
    docType: DocumentType;
    fileName?: string;
    uploadedAt?: string | Date;
  }[];
};

type AdminConsoleProps = {
  users: AdminUser[];
  pendingStartups: StartupRecord[];
  approvedStartups: StartupRecord[];
};

const tabs = [
  { key: "users", label: "User Management" },
  { key: "pending", label: "Pending Approvals" },
  { key: "approved", label: "Approved Records" },
] as const;

type TabKey = (typeof tabs)[number]["key"];

const departmentOptions: Department[] = [
  "CSE",
  "ECE",
  "MECH",
  "CIVIL",
  "EEE",
  "IT",
  "AIDS",
  "CSBS",
  "EI",
  "MECHATRONICS",
  "CCE",
  "AIML",
  "CYBERSECURITY",
  "IOT",
  "EICE",
  "CSE_MTECH",
];

const departmentLabel: Record<Department, string> = {
  CSE: "CSE",
  ECE: "ECE",
  MECH: "MECH",
  CIVIL: "CIVIL",
  EEE: "EEE",
  IT: "IT",
  AIDS: "AIDS",
  CSBS: "CSBS",
  EI: "E&I",
  MECHATRONICS: "MECHATRONICS",
  CCE: "CCE",
  AIML: "AIML",
  CYBERSECURITY: "CYBERSECURITY",
  IOT: "IOT",
  EICE: "EICE",
  CSE_MTECH: "CSE MTECH",
};

const PAGE_SIZE = 25;

type StartupColumn = {
  key: string;
  label: string;
  render: (startup: StartupRecord) => string;
};

const toDisplay = (value: unknown) => {
  if (value === null || value === undefined || value === "") {
    return "-";
  }
  return String(value);
};

const formatDate = (value: string | Date | null | undefined) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-IN");
};

const yesNo = (value: boolean | undefined | null) => {
  if (value === undefined || value === null) return "-";
  return value ? "Yes" : "No";
};

const activeInactive = (value: boolean | undefined | null) => {
  if (value === undefined || value === null) return "-";
  return value ? "Active" : "Inactive";
};

const hasDocument = (startup: StartupRecord, docType: DocumentType) => startup.documents?.some((doc) => doc.docType === docType) ?? false;

const documentStatusLabel = (startup: StartupRecord, docType: DocumentType) =>
  hasDocument(startup, docType) ? "Document uploaded" : "Not uploaded";

const DOCUMENT_COLUMN_CONFIG: Record<string, { docType: DocumentType; label: string }> = {
  docItr: { docType: "ITR", label: "ITR" },
  docLoi: { docType: "LOI", label: "LOI" },
  docRoc: { docType: "ROC", label: "ROC" },
  docPan: { docType: "COMPANY_PAN", label: "COMPANY PAN" },
  docAadhar: { docType: "COMPANY_AADHAR", label: "COMPANY AADHAR" },
  docIncorp: { docType: "INCORPORATION_CERTIFICATE", label: "Incorporation Certificate/Udayam" },
  docMou: { docType: "MOU_AGREEMENT", label: "MOU Agreement" },
  docDpiit: { docType: "DPIIT", label: "DPIIT" },
};

const startupColumns: StartupColumn[] = [
  { key: "slNo", label: "SL. NO", render: (startup) => toDisplay(startup.slNo) },
  { key: "incubateeName", label: "Incubatee Name (Startup)", render: (startup) => toDisplay(startup.incubateeName) },
  { key: "contactName", label: "Contact Person Name", render: (startup) => toDisplay(startup.contactName) },
  { key: "contactEmail", label: "Active Email ID", render: (startup) => toDisplay(startup.contactEmail) },
  { key: "contactMobile", label: "Active Mobile Number", render: (startup) => toDisplay(startup.contactMobile) },
  { key: "mouStatus", label: "MoU status", render: (startup) => toDisplay(startup.mouStatus) },
  { key: "mouStartDate", label: "MoU Starting Date", render: (startup) => formatDate(startup.mouStartDate) },
  { key: "mouEndDate", label: "MoU Ending Date", render: (startup) => formatDate(startup.mouEndDate) },
  { key: "dateOfJoining", label: "Date of Joining Incubator", render: (startup) => formatDate(startup.dateOfJoining) },
  { key: "dateOfRegistration", label: "Date of Registration", render: (startup) => formatDate(startup.dateOfRegistration) },
  { key: "address", label: "Address for Communication", render: (startup) => toDisplay(startup.address) },
  { key: "websiteUrl", label: "Incubatee Website URL", render: (startup) => toDisplay(startup.websiteUrl) },
  { key: "fundsReceived", label: "Funds Received", render: (startup) => toDisplay(startup.fundsReceived) },
  { key: "stage", label: "Stage", render: (startup) => toDisplay(startup.stage) },
  { key: "isOperational", label: "Active/Inactive", render: (startup) => activeInactive(startup.isOperational) },
  { key: "sector", label: "Sector of Startups", render: (startup) => toDisplay(startup.sector) },
  { key: "sdgGoals", label: "SDG goals", render: (startup) => toDisplay(startup.sdgGoals) },
  { key: "cinNumber", label: "Corporate Identification Number (CIN)", render: (startup) => toDisplay(startup.cinNumber) },
  { key: "gstNumber", label: "GST NO", render: (startup) => toDisplay(startup.gstNumber) },
  { key: "externalInvestmentLakh", label: "External Investment (INR Lakhs)", render: (startup) => toDisplay(startup.externalInvestmentLakh) },
  { key: "sectorDetail", label: "Sector Detail", render: (startup) => toDisplay(startup.sectorDetail) },
  { key: "isOperationalAsOnDate", label: "Is the Incubatee operational as on date", render: (startup) => yesNo(startup.isOperationalAsOnDate) },
  { key: "yearsSurvived", label: "Years survived by Incubatee from joining", render: (startup) => toDisplay(startup.yearsSurvived) },
  { key: "whatsappGroup", label: "Whatsapp group", render: (startup) => yesNo(startup.whatsappGroup) },
  { key: "hasGraduated", label: "Has the Incubatee Graduated from Incubator", render: (startup) => yesNo(startup.hasGraduated) },
  { key: "dateOfGraduation", label: "Date of Graduation", render: (startup) => formatDate(startup.dateOfGraduation) },
  { key: "incubatorInvested", label: "Has the Incubator Invested in Incubatee?", render: (startup) => yesNo(startup.incubatorInvested) },
  { key: "hasInvestmentAgreement", label: "Has incubator signed investment agreement?", render: (startup) => yesNo(startup.hasInvestmentAgreement) },
  { key: "investmentAmountLakh", label: "Quantum of Investment made by Incubator", render: (startup) => toDisplay(startup.investmentAmountLakh) },
  { key: "investmentSource", label: "Source of Investment made by Incubator", render: (startup) => toDisplay(startup.investmentSource) },
  { key: "hasFollowonInvestment", label: "Has Incubatee raised follow on investment?", render: (startup) => yesNo(startup.hasFollowonInvestment) },
  { key: "flagCollegeFunding", label: "COLLEGE Funding", render: (startup) => yesNo(startup.flagCollegeFunding) },
  { key: "flagGrant", label: "GRANT", render: (startup) => yesNo(startup.flagGrant) },
  { key: "flagAward", label: "AWARD", render: (startup) => yesNo(startup.flagAward) },
  { key: "flagWomen", label: "WOMEN", render: (startup) => yesNo(startup.flagWomen) },
  { key: "flagOutsideInvestment", label: "Investement OUTSIDE", render: (startup) => yesNo(startup.flagOutsideInvestment) },
  { key: "crossed1CrRevenue", label: "Crossed revenue of INR 1 Cr (last 1 year)", render: (startup) => yesNo(startup.crossed1CrRevenue) },
  { key: "revenue1CrFy", label: "Financial Year crossed INR 1 Cr", render: (startup) => toDisplay(startup.revenue1CrFy) },
  { key: "iprPatents", label: "No. of Patents", render: (startup) => toDisplay(startup.ipr?.patentsCount) },
  { key: "iprCopyrights", label: "No. of Copyrights", render: (startup) => toDisplay(startup.ipr?.copyrightsCount) },
  { key: "iprTrademarks", label: "No. of Trademarks", render: (startup) => toDisplay(startup.ipr?.trademarksCount) },
  { key: "iprInstitute", label: "IPR Institute", render: (startup) => toDisplay(startup.ipr?.institute) },
  { key: "founderType", label: "Faculty /Student/Founder", render: (startup) => toDisplay(startup.founderType) },
  { key: "founderCommunity", label: "FOUNDER Community", render: (startup) => toDisplay(startup.founderCommunity) },
  { key: "docItr", label: "ITR", render: (startup) => documentStatusLabel(startup, "ITR") },
  { key: "docLoi", label: "LOI", render: (startup) => documentStatusLabel(startup, "LOI") },
  { key: "docRoc", label: "ROC", render: (startup) => documentStatusLabel(startup, "ROC") },
  { key: "docPan", label: "COMPANY PAN", render: (startup) => documentStatusLabel(startup, "COMPANY_PAN") },
  { key: "docAadhar", label: "COMPANY AADHAR", render: (startup) => documentStatusLabel(startup, "COMPANY_AADHAR") },
  { key: "docIncorp", label: "Incorporation Certificate/Udayam", render: (startup) => documentStatusLabel(startup, "INCORPORATION_CERTIFICATE") },
  { key: "docMou", label: "MOU Agreement", render: (startup) => documentStatusLabel(startup, "MOU_AGREEMENT") },
  { key: "docDpiit", label: "DPIIT", render: (startup) => documentStatusLabel(startup, "DPIIT") },
];

export function AdminConsole({ users: initialUsers, pendingStartups: initialPendingStartups, approvedStartups: initialApprovedStartups }: AdminConsoleProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("users");
  const [users, setUsers] = useState(initialUsers);
  const [pendingStartups, setPendingStartups] = useState(initialPendingStartups);
  const [approvedStartups, setApprovedStartups] = useState(initialApprovedStartups);
  const [showUserForm, setShowUserForm] = useState(false);
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [userError, setUserError] = useState("");
  const [userSuccess, setUserSuccess] = useState("");
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [resendingCredentialsUserId, setResendingCredentialsUserId] = useState<string | null>(null);
  const [startupActionId, setStartupActionId] = useState<string | null>(null);
  const [startupActionError, setStartupActionError] = useState("");
  const [detailStartup, setDetailStartup] = useState<StartupRecord | null>(null);
  const [deleteStartupTarget, setDeleteStartupTarget] = useState<StartupRecord | null>(null);
  const [rejectStartupTarget, setRejectStartupTarget] = useState<StartupRecord | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [pendingPage, setPendingPage] = useState(1);
  const [approvedPage, setApprovedPage] = useState(1);
  const [pendingShowAll, setPendingShowAll] = useState(false);
  const [approvedShowAll, setApprovedShowAll] = useState(false);
  const [userForm, setUserForm] = useState({
    fullName: "",
    email: "",
    role: "HOD" as "HOD" | "ADMIN",
    department: "" as Department | "",
  });

  const counts = useMemo(
    () => ({
      totalUsers: users.length,
      admins: users.filter((user) => user.role === "ADMIN").length,
      hod: users.filter((user) => user.role === "MANAGER").length,
      pending: pendingStartups.length,
      approved: approvedStartups.length,
    }),
    [approvedStartups.length, pendingStartups.length, users],
  );

  const saveUser = async () => {
    setUserError("");
    setUserSuccess("");
    if (!userForm.fullName.trim() || !userForm.email.trim() || !userForm.department) {
      setUserError("Display name, email, and department are required.");
      return;
    }

    setIsSavingUser(true);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: userForm.fullName.trim(),
          email: userForm.email.trim(),
          role: userForm.role,
          department: userForm.department,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : "Unable to create user");
      }

      setUsers((prev) => [
        {
          id: data.id,
          fullName: data.fullName,
          email: data.email,
          role: data.role,
          department: data.department,
          isActive: data.isActive,
          createdAt: data.createdAt ?? new Date().toISOString(),
        },
        ...prev,
      ]);
      if (typeof data?.onboarding?.message === "string") {
        setUserSuccess(data.onboarding.message);
      } else {
        setUserSuccess("User created successfully.");
      }
      setShowUserForm(false);
      setUserForm({ fullName: "", email: "", role: "HOD", department: "" });
    } catch (error) {
      setUserError(error instanceof Error ? error.message : "Unable to create user");
    } finally {
      setIsSavingUser(false);
    }
  };

  const resendCredentials = async (userId: string) => {
    setUserError("");
    setUserSuccess("");
    setResendingCredentialsUserId(userId);

    try {
      const response = await fetch(`/api/admin/users/${userId}/credentials`, {
        method: "POST",
        credentials: "include",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof payload?.error === "string" ? payload.error : "Unable to resend credentials");
      }

      const message = typeof payload?.onboarding?.message === "string"
        ? payload.onboarding.message
        : "Credentials refreshed successfully.";
      setUserSuccess(message);
    } catch (error) {
      setUserError(error instanceof Error ? error.message : "Unable to resend credentials");
    } finally {
      setResendingCredentialsUserId(null);
    }
  };

  const deleteUser = async (userId: string) => {
    setDeletingUserId(userId);
    try {
      const response = await fetch(`/api/admin/users?id=${userId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof payload?.error === "string" ? payload.error : "Unable to delete user");
      }
      setUsers((prev) => prev.filter((user) => user.id !== userId));
    } catch (error) {
      setUserError(error instanceof Error ? error.message : "Unable to delete user");
    } finally {
      setDeletingUserId(null);
    }
  };

  const updateStartupStatus = async (
    startupId: string,
    approvalStatus: StartupRecord["approvalStatus"],
    rejectionReason?: string,
  ) => {
    setStartupActionError("");
    setStartupActionId(startupId);
    try {
      const response = await fetch(`/api/startups/${startupId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approvalStatus, rejectionReason }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(typeof body?.error === "string" ? body.error : "Unable to update status");
      }

      setPendingStartups((prev) => prev.filter((item) => item.id !== startupId));
      setApprovedStartups((prev) => prev.filter((item) => item.id !== startupId));

      const updated = await response.json();
      if (updated.approvalStatus === "PENDING") {
        setPendingStartups((prev) => [updated, ...prev]);
      } else if (updated.approvalStatus === "APPROVED") {
        setApprovedStartups((prev) => [updated, ...prev]);
      }
    } catch (error) {
      setStartupActionError(error instanceof Error ? error.message : "Unable to update status");
    } finally {
      setStartupActionId(null);
    }
  };

  const deleteStartup = async (startupId: string) => {
    setStartupActionError("");
    setStartupActionId(startupId);
    try {
      const response = await fetch(`/api/startups/${startupId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof payload?.error === "string" ? payload.error : "Unable to delete startup");
      }

      setPendingStartups((prev) => prev.filter((item) => item.id !== startupId));
      setApprovedStartups((prev) => prev.filter((item) => item.id !== startupId));
      setDeleteStartupTarget(null);
    } catch (error) {
      setStartupActionError(error instanceof Error ? error.message : "Unable to delete startup");
    } finally {
      setStartupActionId(null);
    }
  };

  const startupDetailEntries = (startup: StartupRecord) =>
    startupColumns.map((column) => ({
      key: column.key,
      label: column.label,
      value: column.render(startup),
    }));

  const getLatestDocument = (startup: StartupRecord, docType: DocumentType) => {
    const docs = (startup.documents ?? []).filter((doc) => doc.docType === docType);
    if (docs.length === 0) return null;

    return docs.sort((a, b) => {
      const aTime = a.uploadedAt ? new Date(a.uploadedAt).getTime() : 0;
      const bTime = b.uploadedAt ? new Date(b.uploadedAt).getTime() : 0;
      return bTime - aTime;
    })[0];
  };

  const handleViewDocument = async (documentId: string) => {
    try {
      const response = await fetch(`/api/files/${documentId}`, { credentials: "include" });
      const payload = await response.json();

      if (!response.ok || !payload?.url) {
        throw new Error(typeof payload?.error === "string" ? payload.error : "Unable to open document");
      }

      window.open(payload.url, "_blank", "noopener,noreferrer");
    } catch (error) {
      setStartupActionError(error instanceof Error ? error.message : "Unable to open document");
    }
  };

  const renderPagination = (
    currentPage: number,
    setPage: (nextPage: number) => void,
    totalRows: number,
    showAll: boolean,
    setShowAll: (value: boolean) => void,
  ) => {
    const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
    return (
      <div className="flex items-center justify-between gap-3 border-t border-gray-200 bg-white px-3 py-2 text-xs text-gray-600">
        <span>{showAll ? `Showing all ${totalRows} records` : `Page ${currentPage} of ${totalPages}`}</span>
        <div className="flex items-center gap-2">
          {!showAll ? (
            <>
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                className="rounded border border-gray-300 p-1 text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Previous page"
                title="Previous page"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                className="rounded border border-gray-300 p-1 text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Next page"
                title="Next page"
              >
                <ChevronRight size={14} />
              </button>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => {
              if (showAll) {
                setShowAll(false);
                setPage(1);
                return;
              }
              setShowAll(true);
            }}
            className="rounded border border-blue-300 bg-blue-50 px-2 py-1 font-semibold text-blue-700 hover:bg-blue-100"
          >
            {showAll ? "Paginated" : "Show all"}
          </button>
        </div>
      </div>
    );
  };

  const renderStartupTable = (
    rows: StartupRecord[],
    emptyText: string,
    mode: "pending" | "approved",
    currentPage: number,
    setPage: (nextPage: number) => void,
    showAll: boolean,
    setShowAll: (value: boolean) => void,
  ) => {
    const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    const visibleRows = showAll ? rows : rows.slice(start, start + PAGE_SIZE);

    return (
      <div className="overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm">
        <div className="max-h-[64vh] overflow-auto">
          <table className="min-w-[3600px] divide-y divide-gray-200 text-[11px]">
            <thead className="sticky top-0 z-40 bg-slate-50 shadow-sm [&_th]:border-r [&_th]:border-gray-200 [&_th]:bg-slate-100 [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left [&_th]:text-[10px] [&_th]:font-medium [&_th]:uppercase [&_th]:text-gray-700 [&_th]:whitespace-nowrap">
              <tr>
                {startupColumns.map((column, columnIndex) => (
                  <th
                    key={column.key}
                    className={
                      columnIndex === 0
                        ? "sticky left-0 z-50 min-w-[72px] max-w-[72px] bg-slate-100"
                        : columnIndex === 1
                          ? "sticky left-[72px] z-50 min-w-[220px] bg-slate-100"
                          : undefined
                    }
                  >
                    {column.label}
                  </th>
                ))}
                <th className="sticky right-0 z-50 min-w-[240px] border-l border-gray-300 bg-slate-100">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {visibleRows.length > 0 ? (
                visibleRows.map((startup, index) => (
                  <tr key={startup.id} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                    {startupColumns.map((column, columnIndex) => {
                      const stickyCellBase =
                        columnIndex === 0
                          ? "sticky left-0 z-30 min-w-[72px] max-w-[72px] border-r border-gray-200"
                          : columnIndex === 1
                            ? "sticky left-[72px] z-30 min-w-[220px] border-r border-gray-200"
                            : "border-r border-gray-200";
                      const rowBg = index % 2 === 0 ? "bg-white" : "bg-gray-50";
                      const displayRowNumber = showAll ? index + 1 : (safePage - 1) * PAGE_SIZE + index + 1;
                      if (column.key === "slNo") {
                        return (
                          <td key={`${startup.id}-${column.key}`} className={`whitespace-nowrap px-2 py-1 text-[11px] text-gray-700 ${stickyCellBase} ${rowBg}`}>
                            {displayRowNumber}
                          </td>
                        );
                      }

                      const docConfig = DOCUMENT_COLUMN_CONFIG[column.key];
                      if (docConfig) {
                        const latestDoc = getLatestDocument(startup, docConfig.docType);
                        return (
                          <td key={`${startup.id}-${column.key}`} className={`whitespace-nowrap px-2 py-1 text-[11px] text-gray-700 ${stickyCellBase} ${rowBg}`}>
                            <div className="flex items-center gap-2">
                              <span>{latestDoc ? "Document uploaded" : "Not uploaded"}</span>
                              {latestDoc ? (
                                <button
                                  type="button"
                                  onClick={() => handleViewDocument(latestDoc.id)}
                                  className="rounded bg-blue-700 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm hover:bg-blue-800"
                                >
                                  View
                                </button>
                              ) : null}
                            </div>
                          </td>
                        );
                      }

                      return (
                        <td key={`${startup.id}-${column.key}`} className={`whitespace-nowrap px-2 py-1 text-[11px] text-gray-700 ${stickyCellBase} ${rowBg}`}>
                          {column.render(startup)}
                        </td>
                      );
                    })}
                    <td className="sticky right-0 z-20 border-l border-gray-300 bg-white px-2 py-1 align-middle">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailStartup(startup)}
                          className="rounded bg-blue-700 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm hover:bg-blue-800"
                        >
                          View details
                        </button>

                        {mode === "pending" ? (
                          <>
                            <button
                              type="button"
                              disabled={startupActionId === startup.id}
                              onClick={() => updateStartupStatus(startup.id, "APPROVED")}
                              className="rounded bg-emerald-700 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {startupActionId === startup.id ? "Approving..." : "Approve"}
                            </button>
                            <button
                              type="button"
                              disabled={startupActionId === startup.id}
                              onClick={() => {
                                setRejectStartupTarget(startup);
                                setRejectReason("");
                              }}
                              className="rounded bg-rose-700 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={startupActionId === startup.id}
                              onClick={() => updateStartupStatus(startup.id, "PENDING")}
                              className="rounded bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              To pending
                            </button>
                            <button
                              type="button"
                              disabled={startupActionId === startup.id}
                              onClick={() => setDeleteStartupTarget(startup)}
                              className="rounded bg-red-700 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-3 py-3 text-sm text-gray-500" colSpan={startupColumns.length + 1}>
                    {emptyText}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {renderPagination(safePage, setPage, rows.length, showAll, setShowAll)}
      </div>
    );
  };

  const renderUserTable = () => (
    <div className="overflow-auto rounded-md border border-gray-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-gray-200 text-[11px]">
        <thead className="bg-slate-50 shadow-sm [&_th]:border-r [&_th]:border-gray-200 [&_th]:bg-slate-100 [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left [&_th]:text-[10px] [&_th]:font-medium [&_th]:uppercase [&_th]:text-gray-700 [&_th]:whitespace-nowrap">
          <tr>
            <th>S.No</th>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Department</th>
            <th>Created At</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {users.length > 0 ? (
            users.map((user, index) => (
              <tr key={user.id} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                <td className="px-2 py-1 text-gray-700">{index + 1}</td>
                <td className="px-2 py-1 font-medium text-gray-900">{user.fullName}</td>
                <td className="px-2 py-1 text-gray-700">{user.email}</td>
                <td className="px-2 py-1 text-gray-700">
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                    {formatRoleLabel(user.role === "MANAGER" ? "MANAGER" : user.role)}
                  </span>
                </td>
                <td className="px-2 py-1 text-gray-700">{user.department ? departmentLabel[user.department] : "-"}</td>
                <td className="px-2 py-1 text-gray-700">{new Date(user.createdAt).toLocaleDateString("en-IN")}</td>
                <td className="px-2 py-1">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => resendCredentials(user.id)}
                      disabled={resendingCredentialsUserId === user.id}
                      className="text-blue-600 hover:text-blue-700 disabled:opacity-60"
                    >
                      {resendingCredentialsUserId === user.id ? "Sending..." : "Resend credentials"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteUser(user.id)}
                      disabled={deletingUserId === user.id}
                      className="text-red-600 hover:text-red-700 disabled:opacity-60"
                    >
                      {deletingUserId === user.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td className="px-2 py-3 text-sm text-gray-500" colSpan={7}>
                No users found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Admin Dashboard</h1>
          </div>
        </div>

        <div className="mt-4 border-b border-gray-200">
          <div className="flex flex-wrap gap-8">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`pb-3 text-sm font-medium transition-colors ${
                  activeTab === tab.key
                    ? "border-b-2 border-blue-600 text-blue-600"
                    : "border-b-2 border-transparent text-gray-600 hover:text-gray-900"
                }`}
              >
                {tab.label}
                {tab.key === "approved" ? (
                  <span className="ml-2 inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">
                    {counts.approved}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        {activeTab === "users" ? (
          <>
            <div className="mt-6 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">User Management</h2>
                
              </div>
              <button
                type="button"
                onClick={() => setShowUserForm(true)}
                className="flex items-center gap-2 rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <span>+</span> New User
              </button>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <div className="rounded border border-blue-200 bg-white p-3">
                <div className="text-2xl font-semibold text-gray-900">{counts.totalUsers}</div>
                <div className="text-xs text-gray-600">Total Users</div>
              </div>
              <div className="rounded border border-blue-200 bg-white p-3">
                <div className="text-2xl font-semibold text-violet-600">{counts.admins}</div>
                <div className="text-xs text-gray-600">Admins</div>
              </div>
              <div className="rounded border border-blue-200 bg-white p-3">
                <div className="text-2xl font-semibold text-emerald-600">{counts.hod}</div>
                <div className="text-xs text-gray-600">HOD Users</div>
              </div>
            </div>

            <div className="mt-4">{renderUserTable()}</div>
            {userSuccess ? <div className="mt-3 rounded border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">{userSuccess}</div> : null}
            {userError ? <div className="mt-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{userError}</div> : null}
          </>
        ) : null}

        {activeTab === "pending" ? (
          <div className="mt-4">
            {renderStartupTable(pendingStartups, "No pending approvals.", "pending", pendingPage, setPendingPage, pendingShowAll, setPendingShowAll)}
          </div>
        ) : null}

        {activeTab === "approved" ? (
          <div className="mt-4">
            {renderStartupTable(approvedStartups, "No approved records.", "approved", approvedPage, setApprovedPage, approvedShowAll, setApprovedShowAll)}
          </div>
        ) : null}

        {startupActionError ? (
          <div className="mt-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{startupActionError}</div>
        ) : null}
      </div>

      {showUserForm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex items-start justify-between bg-slate-950 px-6 py-5 text-white">
              <div>
                <h3 className="text-2xl font-semibold">Create New User</h3>
                <p className="mt-1 text-sm text-slate-300">Add a new user to the system</p>
              </div>
              <button
                type="button"
                onClick={() => setShowUserForm(false)}
                className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="space-y-4 px-6 py-5">
              <div className="rounded-md border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                <p className="font-semibold">Automated Email Delivery</p>
                <p className="text-xs text-blue-700">Welcome email with credentials and verification link will be sent automatically</p>
              </div>

              <div className="rounded-lg border border-gray-200 p-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="block text-xs font-semibold text-gray-600">
                    Email Address <span className="text-red-500">*</span>
                    <input
                      type="email"
                      value={userForm.email}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="user@sairam.edu.in"
                      className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-gray-600">
                    Display Name <span className="text-red-500">*</span>
                    <input
                      value={userForm.fullName}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, fullName: e.target.value }))}
                      placeholder="Dr. John Doe"
                      className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-gray-600">
                    Role <span className="text-red-500">*</span>
                    <select
                      value={userForm.role}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, role: e.target.value as "HOD" | "ADMIN" }))}
                      className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="HOD">HOD User</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </label>

                  <label className="block text-xs font-semibold text-gray-600">
                    Department <span className="text-red-500">*</span>
                    <select
                      value={userForm.department}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, department: e.target.value as Department | "" }))}
                      className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="">Select Department</option>
                      {departmentOptions.map((department) => (
                        <option key={department} value={department}>
                          {departmentLabel[department]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              {userError ? <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{userError}</div> : null}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowUserForm(false)}
                  className="rounded px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveUser}
                  disabled={isSavingUser}
                  className="flex items-center gap-2 rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  <span>✓</span>
                  {isSavingUser ? "Creating..." : "Create User"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {detailStartup ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-5xl overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Startup details</h3>
                <p className="text-xs text-gray-600">{detailStartup.incubateeName}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailStartup(null)}
                className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close details"
              >
                ×
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto p-5">
              <div className="overflow-hidden rounded-md border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200 text-[12px]">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="w-64 px-3 py-2 text-left font-semibold text-gray-700">Field</th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-700">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {startupDetailEntries(detailStartup).map((entry, index) => (
                      <tr key={entry.key} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                        <td className="px-3 py-2 font-medium text-gray-700">{entry.label}</td>
                        <td className="px-3 py-2 text-gray-700">
                          {DOCUMENT_COLUMN_CONFIG[entry.key] ? (
                            <div className="flex items-center gap-2">
                              <span>{entry.value || "-"}</span>
                              {(() => {
                                const latestDoc = getLatestDocument(detailStartup, DOCUMENT_COLUMN_CONFIG[entry.key].docType);
                                if (!latestDoc) return null;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => handleViewDocument(latestDoc.id)}
                                    className="rounded bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-blue-700"
                                  >
                                    View
                                  </button>
                                );
                              })()}
                            </div>
                          ) : (
                            entry.value || "-"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {rejectStartupTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl">
            <div className="border-b border-gray-200 px-5 py-4">
              <h3 className="text-lg font-semibold text-gray-900">Reject startup record</h3>
              <p className="mt-1 text-sm text-gray-600">Reason to reject {rejectStartupTarget.incubateeName}.</p>
            </div>
            <div className="space-y-3 px-5 py-4">
              <label className="block text-xs font-semibold text-gray-600">
                Reason
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={4}
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  placeholder="Enter rejection reason"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRejectStartupTarget(null);
                    setRejectReason("");
                  }}
                  className="rounded px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!rejectReason.trim() || startupActionId === rejectStartupTarget.id}
                  onClick={async () => {
                    await updateStartupStatus(rejectStartupTarget.id, "REJECTED", rejectReason.trim());
                    setRejectStartupTarget(null);
                    setRejectReason("");
                  }}
                  className="rounded bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {startupActionId === rejectStartupTarget.id ? "Rejecting..." : "Reject"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {deleteStartupTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl">
            <div className="border-b border-gray-200 px-5 py-4">
              <h3 className="text-lg font-semibold text-gray-900">Delete startup record</h3>
              <p className="mt-1 text-sm text-gray-600">
                Are you sure to delete the {deleteStartupTarget.incubateeName}&apos;s entire detail.
              </p>
            </div>
            <div className="flex justify-end gap-2 px-5 py-4">
              <button
                type="button"
                onClick={() => setDeleteStartupTarget(null)}
                className="rounded px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={startupActionId === deleteStartupTarget.id}
                onClick={() => deleteStartup(deleteStartupTarget.id)}
                className="rounded bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {startupActionId === deleteStartupTarget.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
