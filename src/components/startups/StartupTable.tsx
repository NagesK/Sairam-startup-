"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownWideNarrow, ArrowUpDown, ArrowUpNarrowWide, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { COLUMN_DEFINITIONS, exportToExcel, exportToPdf } from "@/lib/exportUtils";

type StartupDocument = {
  id: string;
  docType: string;
  fileName: string;
  mimeType: string;
  uploadedAt?: string | Date;
};

type StartupRow = {
  id: string;
  slNo: number;
  documents?: StartupDocument[];
  ipr?: {
    patentsCount: number;
    copyrightsCount: number;
    trademarksCount: number;
    institute: string | null;
  } | null;
  [key: string]: unknown;
};

type DocType =
  | "INCORPORATION_CERTIFICATE"
  | "MOU_AGREEMENT"
  | "ITR"
  | "DPIIT"
  | "LOI"
  | "ROC"
  | "COMPANY_PAN"
  | "COMPANY_AADHAR"
  | "SANCTION_ORDER"
  | "INVESTMENT_PROOF"
  | "GST_PROOF"
  | "PATENTS_PROOF"
  | "COPYRIGHTS_PROOF"
  | "TRADEMARK_PROOF";

const DOC_COLUMNS: Array<{ key: DocType; label: string; sticky?: { right: string; zIndex: number } }> = [
  { key: "ITR", label: "ITR" },
  { key: "LOI", label: "LOI" },
  { key: "ROC", label: "ROC" },
  { key: "COMPANY_PAN", label: "COMPANY PAN" },
  { key: "COMPANY_AADHAR", label: "COMPANY AADHAR" },
  { key: "INCORPORATION_CERTIFICATE", label: "Incorporation Certificate/Udayam", sticky: { right: "200px", zIndex: 23 } },
  { key: "MOU_AGREEMENT", label: "MOU Agreement", sticky: { right: "100px", zIndex: 22 } },
  { key: "DPIIT", label: "DPIIT", sticky: { right: "0px", zIndex: 21 } },
];

type DateFilterKey = "joining" | "registration";

type DateRangeFilter = {
  from: string;
  to: string;
};

const headerCheckboxClass = "rounded border-gray-300 text-sky-600 focus:ring-sky-500";
const headerButtonBaseClass = "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium leading-none transition-colors duration-150";
const headerButtonActiveClass = "border-sky-200 bg-sky-50 text-sky-700 shadow-sm";
const headerButtonInactiveClass = "border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50";
const headerChevronClass = "shrink-0 opacity-80";

const MOU_STATUS_OPTIONS: Array<{ value: "ACTIVE" | "EXPIRED" | "NO"; label: string }> = [
  { value: "ACTIVE", label: "Active" },
  { value: "EXPIRED", label: "Expired" },
  { value: "NO", label: "Not signed" },
];

const SDG_GOAL_OPTIONS = [
  "1. No Poverty",
  "2. Zero Hunger",
  "3. Good Health and Well-Being",
  "4. Quality Education",
  "5. Gender Equality",
  "6. Clean Water and Sanitation",
  "7. Affordable and Clean Energy",
  "8. Decent Work and Economic Growth",
  "9. Industry, Innovation and Infrastructure",
  "10. Reduced Inequalities",
  "11. Sustainable Cities and Communities",
  "12. Responsible Consumption and Production",
  "13. Climate Action",
  "14. Life Below Water",
  "15. Life on Land",
  "16. Peace, Justice and Strong Institutions",
  "17. Partnerships for the Goals",
] as const;

const STAGE_OPTIONS = [
  { value: "PRESEED", label: "Preseed" },
  { value: "INVESTMENT", label: "Investment" },
  { value: "REVENUE", label: "Revenue" },
] as const;

const formatMouStatus = (value: unknown) => {
  if (value === "ACTIVE") return "Active";
  if (value === "EXPIRED") return "Expired";
  if (value === "NO" || value === "NOT_SIGNED") return "Not signed";
  if (value === "SOON_TO_EXPIRE") return "Soon to be Expired";
  return String(value ?? "");
};

// Calculate MoU status based on date range
const calculateMouStatus = (startDate: Date | string | null | undefined, endDate: Date | string | null | undefined): "ACTIVE" | "EXPIRED" | "NO" => {
  // If both dates are empty, status is "Not signed"
  if (!startDate && !endDate) {
    return "NO";
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;

  if (start) start.setHours(0, 0, 0, 0);
  if (end) end.setHours(0, 0, 0, 0);

  // If today is within the range (or after start if no end date), it's active
  if (start && (!end || today <= end)) {
    if (!start || today >= start) {
      return "ACTIVE";
    }
  }

  // If today is after the end date, it's expired
  if (end && today > end) {
    return "EXPIRED";
  }

  // Default case
  return "NO";
};

// Get color classes for MoU status
const getMouStatusColorClass = (status: "ACTIVE" | "EXPIRED" | "NO"): string => {
  if (status === "ACTIVE") return "text-green-600 font-semibold";
  if (status === "EXPIRED") return "text-yellow-700 font-semibold";
  if (status === "NO") return "text-red-600 font-semibold";
  return "";
};
const formatDate = (date: Date | string | null | undefined) => {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC" }).format(new Date(date)).replace(/\//g, ".");
};

const toDateInputValue = (date: Date | string | null | undefined) => {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Helper function to format boolean values
const formatBoolean = (value: boolean, displayMode: "yesNo" | "yesBlank" | "activeInactive" = "yesNo") => {
  if (displayMode === "activeInactive") {
    return value ? "Active" : "Inactive";
  }
  if (displayMode === "yesBlank") {
    return value ? "Yes" : "";
  }
  return value ? "Yes" : "No";
};

// Helper function to format decimal values
const formatDecimal = (value: unknown) => {
  if (!value) return "";
  return value.toString();
};

const parseDateInputToTimestamp = (value: string) => {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.getTime();
};

const getUtcDayTimestamp = (value: Date | string | null | undefined) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
};

const matchesDateRange = (value: Date | string | null | undefined, range: DateRangeFilter) => {
  const hasFilter = Boolean(range.from || range.to);
  if (!hasFilter) return true;

  const timestamp = getUtcDayTimestamp(value);
  if (timestamp === null) return false;

  const fromTimestamp = parseDateInputToTimestamp(range.from);
  const toTimestamp = parseDateInputToTimestamp(range.to);

  if (fromTimestamp !== null && timestamp < fromTimestamp) return false;
  if (toTimestamp !== null && timestamp > toTimestamp) return false;
  return true;
};

const collectSearchableText = (value: unknown): string => {
  if (value === null || value === undefined) return "";

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value).toLowerCase();
  }

  if (value instanceof Date) {
    return value.toISOString().toLowerCase();
  }

  if (Array.isArray(value)) {
    return value.map(collectSearchableText).join(" ");
  }

  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).map(collectSearchableText).join(" ");
  }

  return String(value).toLowerCase();
};

const getInitialNewRowData = (slNo: string): Record<string, string> => ({
  slNo,
  incubateeName: "",
  contactName: "",
  contactEmail: "",
  contactMobile: "",
  address: "",
  websiteUrl: "",
  isOperational: "true",
  isOperationalAsOnDate: "true",
  sector: "",
  sdgGoals: "",
  dateOfJoining: "",
  dateOfRegistration: "",
  cinNumber: "",
  yearsSurvived: "",
  whatsappGroup: "false",
  hasGraduated: "false",
  dateOfGraduation: "",
  incubatorInvested: "false",
  hasInvestmentAgreement: "false",
  investmentAmountLakh: "",
  investmentSource: "",
  fundsReceived: "",
  stage: "",
  hasFollowonInvestment: "false",
  mouStatus: "",
  mouStartDate: "",
  mouEndDate: "",
  flagCollegeFunding: "false",
  flagGrant: "false",
  flagAward: "false",
  flagWomen: "false",
  flagOutsideInvestment: "false",
  crossed1CrRevenue: "false",
  revenue1CrFy: "",
  patentsCount: "0",
  copyrightsCount: "0",
  trademarksCount: "0",
  iprInstitute: "",
  founderType: "",
  founderCommunity: "",
  gstNumber: "",
  externalInvestmentLakh: "",
  sectorDetail: "",
});

const EXTENSION_TO_MIME: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const VALID_MIME_TYPES = new Set(["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"]);

export function StartupTable({
  rows,
  totalRecords,
  openNewRow = false,
  goLastPage = false,
  onKpiChange,
  quickFilter = "all",
  role,
  onExportStateChange,
}: {
  rows: StartupRow[];
  totalRecords: number;
  openNewRow?: boolean;
  goLastPage?: boolean;
  onKpiChange?: (kpis: {
    total: number;
    active: number;
    inactive: number;
    graduated: number;
    funded: number;
  }) => void;
  quickFilter?: "all" | "active" | "inactive" | "graduated" | "funded";
  role?: string | null;
  onExportStateChange?: (state: {
    selectedRowIds: Set<string>;
    selectedColumns: Set<string>;
  }) => void;
}) {
  const pageSize = 25;
  const canEditRecords = role === "ADMIN";
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [sortMode, setSortMode] = useState<"oldToNew" | "newToOld" | "alphabetical" | "joiningAsc" | "joiningDesc" | "registrationAsc" | "registrationDesc" | "fundsReceivedAsc" | "fundsReceivedDesc" | "yearsSurvivedAsc" | "yearsSurvivedDesc" | "graduationDateAsc" | "graduationDateDesc" | "quantumInvestmentAsc" | "quantumInvestmentDesc" | "mouStartAsc" | "mouStartDesc" | "mouEndAsc" | "mouEndDesc">("oldToNew");
  const [editingCell, setEditingCell] = useState<string | null>(null);
  const [cellValue, setCellValue] = useState<string>("");
  const [localData, setLocalData] = useState<StartupRow[]>(rows);
  const [uploadingMap, setUploadingMap] = useState<Record<string, boolean>>({});
  const [isCreating, setIsCreating] = useState(false);
  const [showNewRow, setShowNewRow] = useState(openNewRow);
  const [newRowDocuments, setNewRowDocuments] = useState<Partial<Record<DocType, File>>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [dateRangeFilters, setDateRangeFilters] = useState<Record<DateFilterKey, DateRangeFilter>>({
    joining: { from: "", to: "" },
    registration: { from: "", to: "" },
  });
  const [openDateFilterMenu, setOpenDateFilterMenu] = useState<DateFilterKey | null>(null);
  const [customDateFilterKey, setCustomDateFilterKey] = useState<DateFilterKey | null>(null);
  const [draftDateRange, setDraftDateRange] = useState<DateRangeFilter>({ from: "", to: "" });
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());
  const [selectedColumns, setSelectedColumns] = useState<Set<string>>(new Set());
  const [multiValueFilters, setMultiValueFilters] = useState<Record<string, Set<string>>>({});
  const [yesNoFilters, setYesNoFilters] = useState<Record<string, string | null>>({});
  const [openFilterMenu, setOpenFilterMenu] = useState<string | null>(null);
  const filterMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const suggestedSlNo = totalRecords + 1;
  const [newRowData, setNewRowData] = useState<Record<string, string>>(() => getInitialNewRowData(String(suggestedSlNo)));

  const resetNewRowForm = () => {
    setNewRowData(getInitialNewRowData(String(suggestedSlNo)));
    setNewRowDocuments({});
  };

  useEffect(() => {
    setShowNewRow(openNewRow);

    if (openNewRow) {
      setNewRowData(getInitialNewRowData(String(suggestedSlNo)));
      setNewRowDocuments({});
    }
  }, [openNewRow, suggestedSlNo]);

  useEffect(() => {
    if (onExportStateChange) {
      onExportStateChange({
        selectedRowIds,
        selectedColumns,
      });
    }
  }, [selectedRowIds, selectedColumns, onExportStateChange]);

  const filteredRows = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return localData.filter((row) => {
      if (quickFilter === "active" && !Boolean(row.isOperational)) return false;
      if (quickFilter === "inactive" && Boolean(row.isOperational)) return false;
      if (quickFilter === "graduated" && !Boolean(row.hasGraduated)) return false;
      if (quickFilter === "funded" && !Boolean(row.incubatorInvested)) return false;

      if (normalizedQuery) {
        const rowText = collectSearchableText(row);
        if (!rowText.includes(normalizedQuery)) {
          return false;
        }
      }

      const joiningRange = dateRangeFilters.joining;
      const registrationRange = dateRangeFilters.registration;

      if (!matchesDateRange(row.dateOfJoining as Date | string | null | undefined, joiningRange)) return false;
      if (!matchesDateRange(row.dateOfRegistration as Date | string | null | undefined, registrationRange)) return false;

      for (const [columnKey, filterValues] of Object.entries(multiValueFilters)) {
        if (!filterValues || filterValues.size === 0) continue;

        let rowValue: unknown = row[columnKey as keyof StartupRow];
        if (!rowValue) return false;

        const rowValueStr = String(rowValue).toLowerCase();
        const matches = Array.from(filterValues).some(val =>
          rowValueStr.includes(val.toLowerCase()) || val.toLowerCase().includes(rowValueStr)
        );
        if (!matches) return false;
      }

      for (const [columnKey, filterValue] of Object.entries(yesNoFilters)) {
        if (filterValue === null) continue;

        let rowValue: unknown = row[columnKey as keyof StartupRow];
        const isTruthy = Boolean(rowValue);
        const shouldBeTrue = filterValue === "yes";

        if (isTruthy !== shouldBeTrue) return false;
      }

      return true;
    });
  }, [dateRangeFilters, localData, quickFilter, searchQuery, multiValueFilters, yesNoFilters]);

  const sortedRows = useMemo(() => {
    const dataset = filteredRows.slice();
    if (sortMode === "alphabetical") {
      return dataset.sort((a, b) => String(a.incubateeName ?? "").localeCompare(String(b.incubateeName ?? ""), "en", { sensitivity: "base" }));
    }
    if (sortMode === "newToOld") {
      return dataset.sort((a, b) => Number(b.slNo) - Number(a.slNo));
    }
    if (sortMode === "joiningAsc") {
      return dataset.sort((a, b) => {
        const aTime = a.dateOfJoining ? new Date(String(a.dateOfJoining)).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.dateOfJoining ? new Date(String(b.dateOfJoining)).getTime() : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      });
    }
    if (sortMode === "joiningDesc") {
      return dataset.sort((a, b) => {
        const aTime = a.dateOfJoining ? new Date(String(a.dateOfJoining)).getTime() : Number.MIN_SAFE_INTEGER;
        const bTime = b.dateOfJoining ? new Date(String(b.dateOfJoining)).getTime() : Number.MIN_SAFE_INTEGER;
        return bTime - aTime;
      });
    }
    if (sortMode === "registrationAsc") {
      return dataset.sort((a, b) => {
        const aTime = a.dateOfRegistration ? new Date(String(a.dateOfRegistration)).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.dateOfRegistration ? new Date(String(b.dateOfRegistration)).getTime() : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      });
    }
    if (sortMode === "registrationDesc") {
      return dataset.sort((a, b) => {
        const aTime = a.dateOfRegistration ? new Date(String(a.dateOfRegistration)).getTime() : Number.MIN_SAFE_INTEGER;
        const bTime = b.dateOfRegistration ? new Date(String(b.dateOfRegistration)).getTime() : Number.MIN_SAFE_INTEGER;
        return bTime - aTime;
      });
    }
    if (sortMode === "fundsReceivedAsc") {
      return dataset.sort((a, b) => {
        const aVal = Number(a.fundsReceived ?? 0);
        const bVal = Number(b.fundsReceived ?? 0);
        return aVal - bVal;
      });
    }
    if (sortMode === "fundsReceivedDesc") {
      return dataset.sort((a, b) => {
        const aVal = Number(a.fundsReceived ?? 0);
        const bVal = Number(b.fundsReceived ?? 0);
        return bVal - aVal;
      });
    }
    if (sortMode === "yearsSurvivedAsc") {
      return dataset.sort((a, b) => {
        const aVal = Number(a.yearsSurvived ?? 0);
        const bVal = Number(b.yearsSurvived ?? 0);
        return aVal - bVal;
      });
    }
    if (sortMode === "yearsSurvivedDesc") {
      return dataset.sort((a, b) => {
        const aVal = Number(a.yearsSurvived ?? 0);
        const bVal = Number(b.yearsSurvived ?? 0);
        return bVal - aVal;
      });
    }
    if (sortMode === "graduationDateAsc") {
      return dataset.sort((a, b) => {
        const aTime = a.dateOfGraduation ? new Date(String(a.dateOfGraduation)).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.dateOfGraduation ? new Date(String(b.dateOfGraduation)).getTime() : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      });
    }
    if (sortMode === "graduationDateDesc") {
      return dataset.sort((a, b) => {
        const aTime = a.dateOfGraduation ? new Date(String(a.dateOfGraduation)).getTime() : Number.MIN_SAFE_INTEGER;
        const bTime = b.dateOfGraduation ? new Date(String(b.dateOfGraduation)).getTime() : Number.MIN_SAFE_INTEGER;
        return bTime - aTime;
      });
    }
    if (sortMode === "quantumInvestmentAsc") {
      return dataset.sort((a, b) => {
        const aVal = Number(a.investmentAmountLakh ?? 0);
        const bVal = Number(b.investmentAmountLakh ?? 0);
        return aVal - bVal;
      });
    }
    if (sortMode === "quantumInvestmentDesc") {
      return dataset.sort((a, b) => {
        const aVal = Number(a.investmentAmountLakh ?? 0);
        const bVal = Number(b.investmentAmountLakh ?? 0);
        return bVal - aVal;
      });
    }
    if (sortMode === "mouStartAsc") {
      return dataset.sort((a, b) => {
        const aTime = a.mouStartDate ? new Date(String(a.mouStartDate)).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.mouStartDate ? new Date(String(b.mouStartDate)).getTime() : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      });
    }
    if (sortMode === "mouStartDesc") {
      return dataset.sort((a, b) => {
        const aTime = a.mouStartDate ? new Date(String(a.mouStartDate)).getTime() : Number.MIN_SAFE_INTEGER;
        const bTime = b.mouStartDate ? new Date(String(b.mouStartDate)).getTime() : Number.MIN_SAFE_INTEGER;
        return bTime - aTime;
      });
    }
    if (sortMode === "mouEndAsc") {
      return dataset.sort((a, b) => {
        const aTime = a.mouEndDate ? new Date(String(a.mouEndDate)).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.mouEndDate ? new Date(String(b.mouEndDate)).getTime() : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      });
    }
    if (sortMode === "mouEndDesc") {
      return dataset.sort((a, b) => {
        const aTime = a.mouEndDate ? new Date(String(a.mouEndDate)).getTime() : Number.MIN_SAFE_INTEGER;
        const bTime = b.mouEndDate ? new Date(String(b.mouEndDate)).getTime() : Number.MIN_SAFE_INTEGER;
        return bTime - aTime;
      });
    }

    return dataset.sort((a, b) => Number(a.slNo) - Number(b.slNo));
  }, [filteredRows, sortMode]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const visibleRows = showAll
    ? sortedRows
    : sortedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const visibleRecordCount = showAll ? sortedRows.length : visibleRows.length;

  useEffect(() => {
    if (!showAll && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, showAll, totalPages]);

  useEffect(() => {
    if (goLastPage && !showAll) {
      setCurrentPage(totalPages);
    }
  }, [goLastPage, showAll, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, dateRangeFilters]);

  useEffect(() => {
    setLocalData(rows);
  }, [rows]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;

      const openMenuKeys = [openFilterMenu, openDateFilterMenu].filter(Boolean) as string[];
      if (openMenuKeys.length === 0) return;

      const clickedInsideMenu = openMenuKeys.some((key) => filterMenuRefs.current[key]?.contains(target));
      if (!clickedInsideMenu) {
        setOpenFilterMenu(null);
        setOpenDateFilterMenu(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [openDateFilterMenu, openFilterMenu]);

  useEffect(() => {
    if (!onKpiChange) return;

    const total = localData.length;
    const active = localData.filter((row) => Boolean(row.isOperational)).length;
    const inactive = total - active;
    const graduated = localData.filter((row) => Boolean(row.hasGraduated)).length;
    const funded = localData.filter((row) => Boolean(row.incubatorInvested)).length;

    onKpiChange({ total, active, inactive, graduated, funded });
  }, [localData, onKpiChange]);

  useEffect(() => {
    setCurrentPage(1);
  }, [quickFilter]);

  const parseBooleanValue = (value: string) => {
    const normalized = value.toLowerCase();
    return normalized === "yes" || normalized === "true" || normalized === "active" || normalized === "1";
  };

  const normalizeCellValue = (
    rawValue: string,
    type: "text" | "date" | "boolean" | "number"
  ): string | number | boolean | null => {
    if (type === "boolean") {
      return parseBooleanValue(rawValue);
    }

    if (type === "number") {
      if (rawValue.trim() === "") {
        return null;
      }
      const parsed = Number(rawValue);
      return Number.isNaN(parsed) ? null : parsed;
    }

    if (type === "date") {
      if (rawValue.trim() === "") return null;
      return rawValue;
    }

    return rawValue;
  };

  const handleCellClick = (
    cellId: string,
    currentValue: unknown,
    type: "text" | "date" | "boolean" | "number",
    booleanDisplayMode: "yesNo" | "yesBlank" | "activeInactive" = "yesNo"
  ) => {
    setEditingCell(cellId);

    if (type === "date") {
      setCellValue(toDateInputValue(currentValue as Date | string | null | undefined));
      return;
    }

    if (type === "boolean") {
      if (booleanDisplayMode === "yesBlank") {
        setCellValue(currentValue ? "true" : "");
      } else {
        setCellValue(currentValue ? "true" : "false");
      }
      return;
    }

    setCellValue(String(currentValue ?? ""));
  };

  const handleCellChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCellValue(e.target.value);
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCellValue(e.target.value);
  };

  const handleCellBlur = async (
    rowId: string,
    field: string,
    type: "text" | "date" | "boolean" | "number",
    rawValue?: string
  ) => {
    setEditingCell(null);
    const valueToPersist = rawValue ?? cellValue;
    const normalizedValue = normalizeCellValue(valueToPersist, type);
    const previousRow = localData.find((row) => row.id === rowId);

    // Update local state immediately for better UX
    setLocalData(prev => prev.map(row => {
      if (row.id === rowId) {
        const updatedRow = { ...row } as StartupRow & Record<string, unknown>;
        if (field.includes('ipr.')) {
          const iprField = field.split('.')[1];
          if (updatedRow.ipr) {
            (updatedRow.ipr as Record<string, unknown>)[iprField] = normalizedValue;
          }
        } else {
          updatedRow[field] = normalizedValue;
        }
        return updatedRow;
      }
      return row;
    }));

    // Send update to backend
    try {
      const response = await fetch(`/api/startups/${rowId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ [field]: normalizedValue }),
      });

      if (!response.ok) {
        let message = "Unable to save this change.";
        try {
          const body = await response.json();
          const details = typeof body?.details === "string" ? body.details : undefined;
          const error = typeof body?.error === "string" ? body.error : undefined;
          message = details || error || message;
        } catch {
          const bodyText = await response.text();
          if (bodyText) message = bodyText;
        }

        if (previousRow) {
          setLocalData(prev => prev.map(row => (row.id === rowId ? previousRow : row)));
        }
        alert(message);
      }
    } catch (error) {
      console.error("Failed to update cell:", error);
      // Revert on error
      if (previousRow) {
        setLocalData(prev => prev.map(row => (row.id === rowId ? previousRow : row)));
      } else {
        setLocalData(rows);
      }
      alert("Unable to save this change. Please check your connection and try again.");
    }
  };

  const openDateMenu = (key: DateFilterKey) => {
    setOpenFilterMenu(null);
    setOpenDateFilterMenu((current) => (current === key ? null : key));
  };

  const openFilterMenuFor = (key: string) => {
    setOpenDateFilterMenu(null);
    setOpenFilterMenu((current) => (current === key ? null : key));
  };

  const openCustomDateRangeDialog = (key: DateFilterKey) => {
    const existingRange = dateRangeFilters[key];
    setDraftDateRange(existingRange);
    setCustomDateFilterKey(key);
    setOpenDateFilterMenu(null);
  };

  const applyCustomDateRange = () => {
    if (!customDateFilterKey) return;

    let { from, to } = draftDateRange;
    if (from && to && from > to) {
      [from, to] = [to, from];
    }

    setDateRangeFilters((prev) => ({
      ...prev,
      [customDateFilterKey]: { from, to },
    }));
    setCurrentPage(1);
    setCustomDateFilterKey(null);
  };

  const resetDateRange = (key: DateFilterKey) => {
    setDateRangeFilters((prev) => ({
      ...prev,
      [key]: { from: "", to: "" },
    }));
    setCurrentPage(1);
    setOpenDateFilterMenu(null);
  };

  const hasActiveDateRange = (key: DateFilterKey) => Boolean(dateRangeFilters[key].from || dateRangeFilters[key].to);

  const getLatestDocument = (row: StartupRow, docType: DocType) => {
    const docs = (row.documents ?? []).filter((doc) => doc.docType === docType);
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
      if (!response.ok) {
        alert("Unable to open file");
        return;
      }

      const data = await response.json();
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch (error) {
      console.error("View document error:", error);
      alert("Unable to open file");
    }
  };

  const handleUploadDocument = async (row: StartupRow, docType: DocType, file: File, existingDocId?: string) => {
    const uploadKey = `${row.id}-${docType}`;
    setUploadingMap((prev) => ({ ...prev, [uploadKey]: true }));

    try {
      // Validate and normalize file type before calling sign API
      const fileName = file.name.toLowerCase();
      const mimeType = (file.type || "").toLowerCase();
      const extension = fileName.split('.').pop();

      const mimeFromExtension = extension ? EXTENSION_TO_MIME[extension] : undefined;
      const normalizedMime = mimeType === "image/jpg" ? "image/jpeg" : mimeType;
      const actualMimeType = VALID_MIME_TYPES.has(normalizedMime) ? normalizedMime : mimeFromExtension;

      if (!actualMimeType) {
        alert("Only PDF/JPG/JPEG/PNG/WEBP files are allowed");
        return;
      }

      if (existingDocId) {
        await fetch(`/api/files/${existingDocId}`, {
          method: "DELETE",
          credentials: "include",
        });
      }

      const signRes = await fetch("/api/files/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          startupId: row.id,
          docType,
          fileName: file.name,
          mimeType: actualMimeType,
          fileSizeBytes: file.size,
        }),
      });

      if (!signRes.ok) {
        const errorBody = await signRes.text();
        console.error("Unable to initialize upload", errorBody);
        alert("Unable to initialize upload");
        return;
      }

      const signData = await signRes.json();
      const uploadRes = await fetch(signData.signedUrl, {
        method: "PUT",
        headers: { "Content-Type": actualMimeType || "application/octet-stream" },
        body: file,
      });

      if (!uploadRes.ok) {
        alert("File upload failed");
        return;
      }

      const saveRes = await fetch("/api/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          startupId: row.id,
          docType,
          fileName: file.name,
          mimeType: actualMimeType,
          fileSizeBytes: file.size,
          path: signData.path,
        }),
      });

      if (!saveRes.ok) {
        alert("File metadata save failed");
        return;
      }

      const newDocument: StartupDocument = await saveRes.json();

      setLocalData((prev) =>
        prev.map((item) => {
          if (item.id !== row.id) return item;
          const filteredDocs = (item.documents ?? []).filter((doc) => doc.docType !== docType);
          return {
            ...item,
            documents: [...filteredDocs, newDocument],
          };
        })
      );
    } catch (error) {
      console.error("Upload document error:", error);
      alert("Document upload failed");
    } finally {
      setUploadingMap((prev) => ({ ...prev, [uploadKey]: false }));
    }
  };

  const renderDocumentCell = (row: StartupRow, docType: DocType, isLast = false, stickyConfig?: { right: string; zIndex: number }) => {
    const existingDoc = getLatestDocument(row, docType);
    const inputId = `${row.id}-${docType}-file`;
    const uploadKey = `${row.id}-${docType}`;
    const isUploading = Boolean(uploadingMap[uploadKey]);

    if (!canEditRecords) {
      return (
        <td
          className={`px-2 py-1 ${isLast ? "" : "border-r border-gray-200"} whitespace-nowrap ${stickyConfig ? 'sticky bg-white w-[100px] min-w-[100px]' : ''}`}
          style={stickyConfig ? { right: stickyConfig.right, zIndex: stickyConfig.zIndex } : undefined}
        >
          {existingDoc ? (
            <button
              type="button"
              onClick={() => handleViewDocument(existingDoc.id)}
              className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 hover:bg-blue-50"
            >
              View
            </button>
          ) : (
            <span className="text-[10px] text-gray-500">-</span>
          )}
        </td>
      );
    }

    return (
      <td 
        className={`px-2 py-1 ${isLast ? "" : "border-r border-gray-200"} whitespace-nowrap ${stickyConfig ? 'sticky bg-white w-[100px] min-w-[100px]' : ''}`}
        style={stickyConfig ? { right: stickyConfig.right, zIndex: stickyConfig.zIndex } : undefined}
      >
        <input
          id={inputId}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            await handleUploadDocument(row, docType, file, existingDoc?.id);
          }}
        />

        {!existingDoc ? (
          <label
            htmlFor={inputId}
            className="inline-flex cursor-pointer items-center rounded bg-green-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-green-700"
          >
            {isUploading ? "Uploading..." : "Upload"}
          </label>
        ) : (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleViewDocument(existingDoc.id)}
              className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 hover:bg-blue-50"
            >
              View
            </button>
            <label
              htmlFor={inputId}
              className="inline-flex cursor-pointer items-center rounded bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-blue-700"
            >
              {isUploading ? "Replacing..." : "Replace"}
            </label>
          </div>
        )}
      </td>
    );
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowId: string,
    field: string,
    type: "text" | "date" | "boolean" | "number"
  ) => {
    if (e.key === "Enter") {
      handleCellBlur(rowId, field, type);
    } else if (e.key === "Escape") {
      setEditingCell(null);
    }
  };

  const updateNewRowField = (field: string, value: string) => {
    setNewRowData((prev) => ({ ...prev, [field]: value }));
  };

  const uploadNewRowDocument = (docType: DocType, file?: File) => {
    setNewRowDocuments((prev) => {
      const next = { ...prev };
      if (!file) {
        delete next[docType];
        return next;
      }
      next[docType] = file;
      return next;
    });
  };

  const uploadDocumentForStartup = async (startupId: string, docType: DocType, file: File) => {
    const fileName = file.name.toLowerCase();
    const mimeType = (file.type || "").toLowerCase();
    const extension = fileName.split(".").pop();
    const mimeFromExtension = extension ? EXTENSION_TO_MIME[extension] : undefined;
    const normalizedMime = mimeType === "image/jpg" ? "image/jpeg" : mimeType;
    const actualMimeType = VALID_MIME_TYPES.has(normalizedMime) ? normalizedMime : mimeFromExtension;

    if (!actualMimeType) {
      throw new Error("Only PDF/JPG/JPEG/PNG/WEBP files are allowed");
    }

    const signRes = await fetch("/api/files/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        startupId,
        docType,
        fileName: file.name,
        mimeType: actualMimeType,
        fileSizeBytes: file.size,
      }),
    });

    if (!signRes.ok) {
      throw new Error("Unable to initialize upload");
    }

    const signData = await signRes.json();
    const uploadRes = await fetch(signData.signedUrl, {
      method: "PUT",
      headers: { "Content-Type": actualMimeType || "application/octet-stream" },
      body: file,
    });

    if (!uploadRes.ok) {
      throw new Error("File upload failed");
    }

    const saveRes = await fetch("/api/files", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        startupId,
        docType,
        fileName: file.name,
        mimeType: actualMimeType,
        fileSizeBytes: file.size,
        path: signData.path,
      }),
    });

    if (!saveRes.ok) {
      throw new Error("File metadata save failed");
    }
  };

  const getDateSortDirection = (column: "joining" | "registration") => {
    if (column === "joining") {
      if (sortMode === "joiningAsc") return "asc";
      if (sortMode === "joiningDesc") return "desc";
      return null;
    }

    if (sortMode === "registrationAsc") return "asc";
    if (sortMode === "registrationDesc") return "desc";
    return null;
  };

  const toggleDateSort = (column: "joining" | "registration") => {
    setCurrentPage(1);
    if (column === "joining") {
      setSortMode((prev) => (prev === "joiningAsc" ? "joiningDesc" : "joiningAsc"));
      return;
    }
    setSortMode((prev) => (prev === "registrationAsc" ? "registrationDesc" : "registrationAsc"));
  };

  const getNumericSortDirection = (column: string) => {
    const columnSortModes: Record<string, { asc: string; desc: string }> = {
      fundsReceived: { asc: "fundsReceivedAsc", desc: "fundsReceivedDesc" },
      yearsSurvived: { asc: "yearsSurvivedAsc", desc: "yearsSurvivedDesc" },
      dateOfGraduation: { asc: "graduationDateAsc", desc: "graduationDateDesc" },
      investmentAmountLakh: { asc: "quantumInvestmentAsc", desc: "quantumInvestmentDesc" },
      mouStartDate: { asc: "mouStartAsc", desc: "mouStartDesc" },
      mouEndDate: { asc: "mouEndAsc", desc: "mouEndDesc" },
    };

    const modes = columnSortModes[column];
    if (!modes) return null;
    if (sortMode === modes.asc) return "asc";
    if (sortMode === modes.desc) return "desc";
    return null;
  };

  const toggleNumericSort = (column: string) => {
    setCurrentPage(1);
    const columnSortModes: Record<string, { asc: string; desc: string }> = {
      fundsReceived: { asc: "fundsReceivedAsc", desc: "fundsReceivedDesc" },
      yearsSurvived: { asc: "yearsSurvivedAsc", desc: "yearsSurvivedDesc" },
      dateOfGraduation: { asc: "graduationDateAsc", desc: "graduationDateDesc" },
      investmentAmountLakh: { asc: "quantumInvestmentAsc", desc: "quantumInvestmentDesc" },
      mouStartDate: { asc: "mouStartAsc", desc: "mouStartDesc" },
      mouEndDate: { asc: "mouEndAsc", desc: "mouEndDesc" },
    };

    const modes = columnSortModes[column];
    if (!modes) return;
    setSortMode((prev) => (prev === modes.asc ? modes.desc : modes.asc) as typeof sortMode);
  };

  const toggleMultiValueFilter = (columnKey: string, value: string) => {
    setMultiValueFilters((prev) => {
      const current = new Set(prev[columnKey] || []);
      if (current.has(value)) {
        current.delete(value);
      } else {
        current.add(value);
      }
      const newFilters = { ...prev };
      if (current.size > 0) {
        newFilters[columnKey] = current;
      } else {
        delete newFilters[columnKey];
      }
      return newFilters;
    });
    setCurrentPage(1);
    setOpenFilterMenu(null);
  };

  const toggleYesNoFilter = (columnKey: string, value: string | null) => {
    setYesNoFilters((prev) => ({
      ...prev,
      [columnKey]: prev[columnKey] === value ? null : value,
    }));
    setCurrentPage(1);
    setOpenFilterMenu(null);
  };

  const clearSelectedColumns = () => {
    setSelectedColumns(new Set());
  };

  const handleCreateNewRow = async () => {
    if (!newRowData.incubateeName.trim()) {
      alert("Incubatee Name is required");
      return;
    }

    const payload = {
      slNo: Number(newRowData.slNo),
      incubateeName: newRowData.incubateeName.trim(),
      contactName: newRowData.contactName || undefined,
      contactEmail: newRowData.contactEmail || undefined,
      contactMobile: newRowData.contactMobile || undefined,
      address: newRowData.address || undefined,
      websiteUrl: newRowData.websiteUrl || undefined,
      isOperational: parseBooleanValue(newRowData.isOperational),
      isOperationalAsOnDate: parseBooleanValue(newRowData.isOperationalAsOnDate),
      sector: newRowData.sector || undefined,
      sdgGoals: newRowData.sdgGoals || undefined,
      dateOfJoining: newRowData.dateOfJoining || undefined,
      dateOfRegistration: newRowData.dateOfRegistration || undefined,
      cinNumber: newRowData.cinNumber || undefined,
      yearsSurvived: newRowData.yearsSurvived ? Number(newRowData.yearsSurvived) : undefined,
      whatsappGroup: parseBooleanValue(newRowData.whatsappGroup),
      hasGraduated: parseBooleanValue(newRowData.hasGraduated),
      dateOfGraduation: newRowData.dateOfGraduation || undefined,
      incubatorInvested: parseBooleanValue(newRowData.incubatorInvested),
      hasInvestmentAgreement: parseBooleanValue(newRowData.hasInvestmentAgreement),
      investmentAmountLakh: newRowData.investmentAmountLakh ? Number(newRowData.investmentAmountLakh) : undefined,
      investmentSource: newRowData.investmentSource || undefined,
      fundsReceived: newRowData.fundsReceived ? Number(newRowData.fundsReceived) : undefined,
      stage: newRowData.stage || undefined,
      hasFollowonInvestment: parseBooleanValue(newRowData.hasFollowonInvestment),
      mouStatus: newRowData.mouStatus || undefined,
      mouStartDate: newRowData.mouStartDate || undefined,
      mouEndDate: newRowData.mouEndDate || undefined,
      flagCollegeFunding: parseBooleanValue(newRowData.flagCollegeFunding),
      flagGrant: parseBooleanValue(newRowData.flagGrant),
      flagAward: parseBooleanValue(newRowData.flagAward),
      flagWomen: parseBooleanValue(newRowData.flagWomen),
      flagOutsideInvestment: parseBooleanValue(newRowData.flagOutsideInvestment),
      crossed1CrRevenue: parseBooleanValue(newRowData.crossed1CrRevenue),
      revenue1CrFy: newRowData.revenue1CrFy || undefined,
      founderType: newRowData.founderType || undefined,
      founderCommunity: newRowData.founderCommunity || undefined,
      gstNumber: newRowData.gstNumber || undefined,
      externalInvestmentLakh: newRowData.externalInvestmentLakh ? Number(newRowData.externalInvestmentLakh) : undefined,
      sectorDetail: newRowData.sectorDetail || undefined,
      ipr: {
        patentsCount: Number(newRowData.patentsCount || 0),
        copyrightsCount: Number(newRowData.copyrightsCount || 0),
        trademarksCount: Number(newRowData.trademarksCount || 0),
        institute: newRowData.iprInstitute || null,
      },
    };

    setIsCreating(true);
    try {
      const response = await fetch("/api/startups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(errorText);

        let message = "Unable to create new startup row";
        try {
          const parsedError = JSON.parse(errorText) as { error?: string; details?: string };
          message = parsedError.details || parsedError.error || message;
        } catch {
          if (errorText) {
            message = errorText;
          }
        }

        alert(message);
        return;
      }

      const createdStartup = await response.json();

      const failedUploads: string[] = [];
      const proofDocuments: Array<{ key: DocType; label: string }> = [
        { key: "SANCTION_ORDER", label: "Sanction Order" },
        { key: "INVESTMENT_PROOF", label: "Quantum of investment proof" },
        { key: "GST_PROOF", label: "GST Proof" },
        { key: "PATENTS_PROOF", label: "Patents proof" },
        { key: "COPYRIGHTS_PROOF", label: "Copyrights proof" },
        { key: "TRADEMARK_PROOF", label: "Trademark proof" },
      ];
      
      for (const doc of DOC_COLUMNS) {
        const selectedFile = newRowDocuments[doc.key];
        if (!selectedFile) continue;

        try {
          await uploadDocumentForStartup(createdStartup.id, doc.key, selectedFile);
        } catch (error) {
          console.error(`Failed to upload ${doc.label}:`, error);
          failedUploads.push(doc.label);
        }
      }

      for (const doc of proofDocuments) {
        const selectedFile = newRowDocuments[doc.key];
        if (!selectedFile) continue;

        try {
          await uploadDocumentForStartup(createdStartup.id, doc.key, selectedFile);
        } catch (error) {
          console.error(`Failed to upload ${doc.label}:`, error);
          failedUploads.push(doc.label);
        }
      }

      if (failedUploads.length > 0) {
        alert(`Startup created, but some files failed to upload: ${failedUploads.join(", ")}`);
      }

      setShowNewRow(false);
      resetNewRowForm();
      window.location.href = "/startups?last=1";
    } catch (error) {
      console.error("Create row error:", error);
      alert("Unable to create new startup row");
    } finally {
      setIsCreating(false);
    }
  };

  // Editable cell renderer
  const renderEditableCell = (
    rowId: string,
    field: string,
    value: unknown,
    type: "text" | "date" | "boolean" | "number" = "text",
    booleanDisplayMode: "yesNo" | "yesBlank" | "activeInactive" = "yesNo",
    extraTdClass = ""
  ) => {
    const cellId = `${rowId}-${field}`;
    const isEditing = editingCell === cellId;
    const isFounderTypeField = field === "founderType";
    const isSdgGoalsField = field === "sdgGoals";
    const isStageField = field === "stage";
    const displayValue = type === "boolean" ? formatBoolean(Boolean(value), booleanDisplayMode) :
                        type === "date" ? formatDate(value instanceof Date ? value : value ? new Date(String(value)) : null) :
                        type === "number" ? formatDecimal(value) :
                        String(value ?? "");

    return (
      <td
        className={`px-2 py-1 border-r border-gray-200 text-gray-900 whitespace-nowrap select-none ${canEditRecords ? "cursor-pointer hover:bg-blue-50" : "cursor-default"} ${extraTdClass}`}
        onMouseDown={(e) => {
          if (!canEditRecords) return;
          if (isEditing) return;
          e.preventDefault();
          handleCellClick(cellId, value, type, booleanDisplayMode);
        }}
      >
        {isEditing ? (
          type === "boolean" ? (
            <select
              value={cellValue}
              onChange={(e) => {
                setCellValue(e.target.value);
                handleCellBlur(rowId, field, type, e.target.value);
              }}
              autoFocus
              className="w-full bg-white border border-gray-300 rounded px-1 py-0.5 outline-none"
            >
              {booleanDisplayMode === "yesBlank" ? <option value=""> </option> : null}
              <option value="true">{booleanDisplayMode === "activeInactive" ? "Active" : "Yes"}</option>
              {booleanDisplayMode !== "yesBlank" ? (
                <option value="false">{booleanDisplayMode === "activeInactive" ? "Inactive" : "No"}</option>
              ) : null}
            </select>
          ) : isFounderTypeField ? (
            <select
              value={cellValue}
              onChange={(e) => {
                setCellValue(e.target.value);
              }}
              onBlur={() => handleCellBlur(rowId, field, "text")}
              autoFocus
              className="w-full bg-white border border-gray-300 rounded px-1 py-0.5 outline-none"
            >
              <option value="">Select</option>
              <option value="FACULTY">FACULTY</option>
              <option value="STUDENT">STUDENT</option>
              <option value="FOUNDER">INCUBATEE</option>
              <option value="ALUMNI">ALUMNI</option>
            </select>
          ) : isSdgGoalsField ? (
            <select
              value={cellValue}
              onChange={(e) => {
                setCellValue(e.target.value);
                handleCellBlur(rowId, field, "text", e.target.value);
              }}
              autoFocus
              className="w-full bg-white border border-gray-300 rounded px-1 py-0.5 outline-none"
            >
              <option value="">Select SDG Goal</option>
              {SDG_GOAL_OPTIONS.map((goal) => (
                <option key={goal} value={goal}>
                  {goal}
                </option>
              ))}
            </select>
          ) : isStageField ? (
            <select
              value={cellValue}
              onChange={(e) => {
                setCellValue(e.target.value);
                handleCellBlur(rowId, field, "text", e.target.value);
              }}
              autoFocus
              className="w-full bg-white border border-gray-300 rounded px-1 py-0.5 outline-none"
            >
              <option value="">Select</option>
              {STAGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              type={type === "date" ? "date" : type === "number" ? "number" : "text"}
              value={cellValue}
              onChange={handleCellChange}
              onBlur={() => {
                handleCellBlur(rowId, field, type);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleCellBlur(rowId, field, type);
                } else if (e.key === "Escape") {
                  setEditingCell(null);
                }
              }}
              autoFocus
              className="w-full bg-transparent border-none outline-none focus:bg-white px-1"
            />
          )
        ) : (
          <span>{displayValue}</span>
        )}
      </td>
    );
  };

  const renderMouStatusCell = (
    rowId: string,
    value: unknown,
    startDate: Date | string | null | undefined,
    endDate: Date | string | null | undefined,
    extraTdClass = ""
  ) => {
    const field = "mouStatus";
    
    const hasDateRange = Boolean(startDate || endDate);
    const storedStatus = typeof value === "string" ? value.toUpperCase() : "";
    const calculatedStatus = hasDateRange ? calculateMouStatus(startDate, endDate) : (storedStatus as "ACTIVE" | "EXPIRED" | "NO") || "NO";
    const colorClass = getMouStatusColorClass(calculatedStatus);

    return (
      <td
        className={`px-2 py-1 border-r border-gray-200 whitespace-nowrap select-none ${extraTdClass}`}
      >
        <span className={colorClass}>{formatMouStatus(calculatedStatus)}</span>
      </td>
    );
  };

  const toggleRowSelection = (rowId: string) => {
    setSelectedRowIds(prev => {
      const next = new Set(prev);
      if (next.has(rowId)) {
        next.delete(rowId);
      } else {
        next.add(rowId);
      }
      return next;
    });
  };

  const toggleAllRows = () => {
    if (selectedRowIds.size === visibleRows.length) {
      setSelectedRowIds(new Set());
    } else {
      setSelectedRowIds(new Set(visibleRows.map(row => String(row.id))));
    }
  };

  const toggleColumnSelection = (columnKey: string) => {
    setSelectedColumns(prev => {
      const next = new Set(prev);
      if (next.has(columnKey)) {
        next.delete(columnKey);
      } else {
        next.add(columnKey);
      }
      return next;
    });
  };

  const renderColumnHeader = (label: string, columnKey: string, extraClasses = "") => {
    const isChecked = selectedColumns.has(columnKey);
    return (
      <div className={`inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-700 ${extraClasses}`.trim()}>
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => toggleColumnSelection(columnKey)}
          title={`Select ${label} column for export`}
          className={headerCheckboxClass}
        />
        <span>{label}</span>
      </div>
    );
  };

  const renderDateColumnHeader = (label: string, columnKey: string, dateFilterKey: "joining" | "registration") => {
    const isChecked = selectedColumns.has(columnKey);
    return (
      <div className="relative inline-flex items-center gap-1.5" ref={(node) => { filterMenuRefs.current[dateFilterKey] = node; }}>
        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-700">
          <input
            type="checkbox"
            checked={isChecked}
            onChange={() => toggleColumnSelection(columnKey)}
            title={`Select ${label} column for export`}
            className={headerCheckboxClass}
          />
        </div>
        <button
          type="button"
          onClick={() => toggleDateSort(dateFilterKey)}
          className={`${headerButtonBaseClass} border-transparent bg-transparent px-0 py-0 text-[11px] text-gray-700 hover:text-sky-700`}
          title={`Sort by ${label}`}
        >
          <span>{label}</span>
          {getDateSortDirection(dateFilterKey) === "asc" ? <ArrowUpNarrowWide size={12} className={headerChevronClass} /> : null}
          {getDateSortDirection(dateFilterKey) === "desc" ? <ArrowDownWideNarrow size={12} className={headerChevronClass} /> : null}
          {getDateSortDirection(dateFilterKey) === null ? <ArrowUpDown size={12} className="text-gray-500" /> : null}
        </button>
        <button
          type="button"
          onClick={() => openDateMenu(dateFilterKey)}
          className={`${headerButtonBaseClass} ${hasActiveDateRange(dateFilterKey) ? headerButtonActiveClass : headerButtonInactiveClass}`}
          aria-label={`Open ${label} filter`}
        >
          <ChevronDown size={12} className={headerChevronClass} />
        </button>
      </div>
    );
  };

  const renderSortableColumnHeader = (label: string, columnKey: string) => {
    const isChecked = selectedColumns.has(columnKey);
    const sortDir = getNumericSortDirection(columnKey);
    return (
      <div className="relative inline-flex items-center gap-1.5">
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => toggleColumnSelection(columnKey)}
          title={`Select ${label} column for export`}
          className={headerCheckboxClass}
        />
        <button
          type="button"
          onClick={() => toggleNumericSort(columnKey)}
          className={`${headerButtonBaseClass} border-transparent bg-transparent px-0 py-0 text-[11px] text-gray-700 hover:text-sky-700`}
          title={`Sort by ${label}`}
        >
          <span>{label}</span>
          {sortDir === "asc" ? <ArrowUpNarrowWide size={12} className={headerChevronClass} /> : null}
          {sortDir === "desc" ? <ArrowDownWideNarrow size={12} className={headerChevronClass} /> : null}
          {sortDir === null ? <ArrowUpDown size={12} className="text-gray-500" /> : null}
        </button>
      </div>
    );
  };

  const renderFilterableColumnHeader = (label: string, columnKey: string, options: ReadonlyArray<{ value: string; label: string }>) => {
    const isChecked = selectedColumns.has(columnKey);
    const hasFilter = multiValueFilters[columnKey] && multiValueFilters[columnKey].size > 0;
    return (
      <div className="relative inline-flex items-center gap-1.5" ref={(node) => { filterMenuRefs.current[columnKey] = node; }}>
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => toggleColumnSelection(columnKey)}
          title={`Select ${label} column for export`}
          className={headerCheckboxClass}
        />
        <button
          type="button"
          onClick={() => openFilterMenuFor(columnKey)}
          className={`${headerButtonBaseClass} ${hasFilter ? headerButtonActiveClass : headerButtonInactiveClass}`}
          title={`Filter ${label}`}
        >
          <span>{label}</span>
          <ChevronDown size={12} className={headerChevronClass} />
        </button>
        {openFilterMenu === columnKey ? (
          <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-md border border-gray-200 bg-white p-1 shadow-lg" role="menu">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => toggleMultiValueFilter(columnKey, option.value)}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-sky-50"
              >
                <input
                  type="checkbox"
                  checked={multiValueFilters[columnKey]?.has(option.value) ?? false}
                  onChange={() => {}}
                  className={headerCheckboxClass}
                />
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    );
  };

  const renderYesNoFilterHeader = (label: string, columnKey: string) => {
    const isChecked = selectedColumns.has(columnKey);
    const filterValue = yesNoFilters[columnKey];
    const hasFilter = filterValue !== null;
    return (
      <div className="relative inline-flex items-center gap-1.5" ref={(node) => { filterMenuRefs.current[columnKey] = node; }}>
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => toggleColumnSelection(columnKey)}
          title={`Select ${label} column for export`}
          className={headerCheckboxClass}
        />
        <button
          type="button"
          onClick={() => openFilterMenuFor(columnKey)}
          className={`${headerButtonBaseClass} ${hasFilter ? headerButtonActiveClass : headerButtonInactiveClass}`}
          title={`Filter ${label}`}
        >
          <span>{label}</span>
          <ChevronDown size={12} className={headerChevronClass} />
        </button>
        {openFilterMenu === columnKey ? (
          <div className="absolute left-0 top-full z-50 mt-1 w-32 rounded-md border border-gray-200 bg-white p-1 shadow-lg" role="menu">
            <button
              type="button"
              onClick={() => toggleYesNoFilter(columnKey, "yes")}
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-sky-50"
            >
              <input
                type="checkbox"
                checked={filterValue === "yes"}
                onChange={() => {}}
                className={headerCheckboxClass}
              />
              <span>Yes</span>
            </button>
            <button
              type="button"
              onClick={() => toggleYesNoFilter(columnKey, "no")}
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-sky-50"
            >
              <input
                type="checkbox"
                checked={filterValue === "no"}
                onChange={() => {}}
                className={headerCheckboxClass}
              />
              <span>No</span>
            </button>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-white border border-gray-200 rounded-md">
      {/* Pagination Header - eMoU style */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-gray-200 bg-gray-50">
        <div className="text-xs text-gray-700">
          <span className="font-medium">{visibleRecordCount}</span> of <span className="font-medium">{totalRecords}</span> records
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search table"
              className="w-52 rounded border border-gray-300 bg-white px-2 py-0.5 text-xs text-gray-900 outline-none focus:border-blue-500"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-500 hover:bg-gray-100"
                aria-label="Clear search"
              >
                <X size={12} />
              </button>
            ) : null}
          </div>
          {!showAll ? (
            <>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-2 py-0.5 text-[11px] border border-gray-300 rounded text-gray-700 disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs text-gray-700">
                Page <span className="font-medium">{currentPage}</span> of <span className="font-medium">{totalPages}</span>
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage >= totalPages}
                className="px-2 py-0.5 text-[11px] border border-gray-300 rounded text-gray-700 disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </>
          ) : (
            <span className="text-xs text-gray-700">
              Showing all rows
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              const nextShowAll = !showAll;
              setShowAll(nextShowAll);
              if (!nextShowAll) {
                setCurrentPage(1);
              }
            }}
            className="px-2 py-0.5 text-[11px] bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {showAll ? "Paginated" : "Show All"}
          </button>
          {selectedColumns.size > 0 ? (
            <div className="flex items-center gap-2">
              <div className="text-xs text-gray-600 px-2 py-0.5 bg-blue-50 rounded border border-blue-200">
                {selectedColumns.size} column(s) selected
              </div>
              <button
                type="button"
                onClick={clearSelectedColumns}
                className="px-2 py-0.5 text-[11px] bg-red-600 text-white rounded hover:bg-red-700"
              >
                Clear
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Table - Scrollable */}
      <div className="flex-1 overflow-auto">
        <table className="min-w-full divide-y divide-gray-200 text-[11px]">
          <thead className="sticky top-0 z-50 bg-slate-50 shadow-sm [&_th]:bg-slate-50 [&_th]:py-2.5 [&_th]:text-[12px] [&_th]:font-bold [&_th]:text-slate-900 [&_th]:border-l [&_th]:border-slate-200">
            <tr>
              <th className="sticky left-0 top-0 z-40 w-[40px] min-w-[40px] max-w-[40px] bg-slate-100 px-1 py-1.5 text-center text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={visibleRows.length > 0 && selectedRowIds.size === visibleRows.length}
                  onChange={toggleAllRows}
                  title="Select/deselect all visible rows"
                  className="rounded"
                />
              </th>
              <th className="sticky left-[40px] top-0 z-40 w-[72px] min-w-[72px] max-w-[72px] bg-slate-100 px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                {renderColumnHeader("SL. NO", "slNo")}
              </th>
              <th className="sticky left-[112px] top-0 z-40 min-w-[220px] bg-slate-100 px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                {renderColumnHeader("Incubatee Name (Startup)", "incubateeName")}
              </th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                {renderColumnHeader("Contact Person Name", "contactName")}
              </th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                {renderColumnHeader("Active Email ID", "contactEmail")}
              </th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                {renderColumnHeader("Active Mobile Number", "contactMobile")}
              </th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                {renderFilterableColumnHeader("MoU status", "mouStatus", MOU_STATUS_OPTIONS.map(o => ({ value: o.value, label: o.label })))}
              </th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                {renderSortableColumnHeader("MoU Starting Date", "mouStartDate")}
              </th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                {renderSortableColumnHeader("MoU Ending Date", "mouEndDate")}
              </th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                <div className="relative inline-flex items-center gap-1.5" ref={(node) => { filterMenuRefs.current.joining = node; }}>
                  <input
                    type="checkbox"
                    checked={selectedColumns.has("dateOfJoining")}
                    onChange={() => toggleColumnSelection("dateOfJoining")}
                    title="Select Date of Joining Incubator column for export"
                    className={headerCheckboxClass}
                  />
                  <button
                    type="button"
                    onClick={() => toggleDateSort("joining")}
                    className={`${headerButtonBaseClass} border-transparent bg-transparent px-0 py-0 text-[11px] text-gray-700 hover:text-sky-700`}
                    title="Sort by Date of Joining"
                  >
                    <span>Date of Joining Incubator</span>
                    {getDateSortDirection("joining") === "asc" ? <ArrowUpNarrowWide size={12} className={headerChevronClass} /> : null}
                    {getDateSortDirection("joining") === "desc" ? <ArrowDownWideNarrow size={12} className={headerChevronClass} /> : null}
                    {getDateSortDirection("joining") === null ? <ArrowUpDown size={12} className="text-gray-500" /> : null}
                  </button>
                  <button
                    type="button"
                    onClick={() => openDateMenu("joining")}
                    className={`${headerButtonBaseClass} ${hasActiveDateRange("joining") ? headerButtonActiveClass : headerButtonInactiveClass}`}
                    aria-label="Open joining date filter"
                  >
                    <ChevronDown size={12} className={headerChevronClass} />
                  </button>
                  {openDateFilterMenu === "joining" ? (
                    <div className="absolute left-0 top-full z-50 mt-1 w-52 rounded-md border border-gray-200 bg-white p-1 shadow-lg">
                      <button
                        type="button"
                        onClick={() => openCustomDateRangeDialog("joining")}
                        className="block w-full rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-blue-50"
                      >
                        Customize date range
                      </button>
                      <button
                        type="button"
                        onClick={() => resetDateRange("joining")}
                        className="block w-full rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-blue-50"
                      >
                        Reset
                      </button>
                    </div>
                  ) : null}
                </div>
              </th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">
                <div className="relative inline-flex items-center gap-1.5" ref={(node) => { filterMenuRefs.current.registration = node; }}>
                  <input
                    type="checkbox"
                    checked={selectedColumns.has("dateOfRegistration")}
                    onChange={() => toggleColumnSelection("dateOfRegistration")}
                    title="Select Date of Registration column for export"
                    className={headerCheckboxClass}
                  />
                  <button
                    type="button"
                    onClick={() => toggleDateSort("registration")}
                    className={`${headerButtonBaseClass} border-transparent bg-transparent px-0 py-0 text-[11px] text-gray-700 hover:text-sky-700`}
                    title="Sort by Date of Registration"
                  >
                    <span>Date of Registration</span>
                    {getDateSortDirection("registration") === "asc" ? <ArrowUpNarrowWide size={12} className={headerChevronClass} /> : null}
                    {getDateSortDirection("registration") === "desc" ? <ArrowDownWideNarrow size={12} className={headerChevronClass} /> : null}
                    {getDateSortDirection("registration") === null ? <ArrowUpDown size={12} className="text-gray-500" /> : null}
                  </button>
                  <button
                    type="button"
                    onClick={() => openDateMenu("registration")}
                    className={`${headerButtonBaseClass} ${hasActiveDateRange("registration") ? headerButtonActiveClass : headerButtonInactiveClass}`}
                    aria-label="Open registration date filter"
                  >
                    <ChevronDown size={12} className={headerChevronClass} />
                  </button>
                  {openDateFilterMenu === "registration" ? (
                    <div className="absolute left-0 top-full z-50 mt-1 w-52 rounded-md border border-gray-200 bg-white p-1 shadow-lg">
                      <button
                        type="button"
                        onClick={() => openCustomDateRangeDialog("registration")}
                        className="block w-full rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-blue-50"
                      >
                        Customize date range
                      </button>
                      <button
                        type="button"
                        onClick={() => resetDateRange("registration")}
                        className="block w-full rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-blue-50"
                      >
                        Reset
                      </button>
                    </div>
                  ) : null}
                </div>
              </th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Active/Inactive", "isOperational")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("Address for Communication", "address")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("Incubatee Website URL", "websiteUrl")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderSortableColumnHeader("Funds Received", "fundsReceived")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("Sanction Order", "sanctionOrder")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderFilterableColumnHeader("Stage", "stage", STAGE_OPTIONS)}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("Sector of Startups", "sector")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderFilterableColumnHeader("SDG goals", "sdgGoals", SDG_GOAL_OPTIONS.map(g => ({ value: g, label: g })))}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("Corporate Identification Number (CIN)", "cinNumber")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("GST NO", "gstNumber")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("GST Proof", "gstProof")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("External Investment (INR Lakhs)", "externalInvestmentLakh")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 whitespace-nowrap">{renderColumnHeader("Sector Detail", "sectorDetail")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Is the Incubatee operational as on date", "isOperationalAsOnDate")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderSortableColumnHeader("Years survived by Incubatee from joining", "yearsSurvived")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Whatsapp group", "whatsappGroup")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Has the Incubatee Graduated from Incubator", "hasGraduated")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderSortableColumnHeader("Date of Graduation", "dateOfGraduation")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Has the Incubator Invested in Incubatee?", "incubatorInvested")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Has incubator signed investment agreement?", "hasInvestmentAgreement")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderSortableColumnHeader("Quantum of Investment made by Incubator", "investmentAmountLakh")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Quantum of investment proof", "investmentProof")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("Source of Investment made by Incubator", "investmentSource")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Has Incubatee raised follow on investment?", "hasFollowonInvestment")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("COLLEGE Funding", "flagCollegeFunding")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("GRANT", "flagGrant")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("AWARD", "flagAward")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("WOMEN", "flagWomen")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Investement OUTSIDE", "flagOutsideInvestment")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Crossed revenue of INR 1 Cr (last 1 year)", "crossed1CrRevenue")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("Financial Year crossed INR 1 Cr", "revenue1CrFy")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("No. of Patents", "patentsCount")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Patents proof", "patentsProof")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("No. of Copyrights", "copyrightsCount")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Copyrights proof", "copyrightsProof")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("No. of Trademarks", "trademarksCount")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderYesNoFilterHeader("Trademark proof", "trademarkProof")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("IPR Institute", "iprInstitute")}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderFilterableColumnHeader("Faculty /Student/Founder", "founderType", [{ value: "FACULTY", label: "Faculty" }, { value: "STUDENT", label: "Student" }, { value: "FOUNDER", label: "Incubatee" }, { value: "ALUMNI", label: "Alumni" }])}</th>
              <th className="px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap">{renderColumnHeader("FOUNDER Community", "founderCommunity")}</th>
              {DOC_COLUMNS.map((doc) => (
                <th 
                  key={doc.key} 
                  className={`px-2 py-1.5 text-left text-[10px] font-medium text-gray-700 border-r border-gray-200 whitespace-nowrap ${doc.sticky ? 'sticky top-0 bg-slate-100 w-[100px] min-w-[100px]' : ''}`}
                  style={doc.sticky ? { right: doc.sticky.right, zIndex: doc.sticky.zIndex + 30, top: 0 } : undefined}
                >
                  {doc.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {false ? (
              <tr className="bg-slate-50 [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-gray-900 [&_input]:outline-none [&_select]:border-0 [&_select]:bg-transparent [&_select]:text-gray-900 [&_select]:outline-none">
                <td className="sticky left-0 z-20 w-[40px] min-w-[40px] max-w-[40px] bg-slate-50 px-1 py-1 border-r border-gray-200">
                </td>
                <td className="sticky left-[40px] z-20 w-[72px] min-w-[72px] max-w-[72px] bg-slate-50 px-2 py-1 border-r border-gray-200">
                  <input className="w-16 px-1 py-0.5" value={newRowData.slNo} onChange={(e) => updateNewRowField("slNo", e.target.value)} />
                </td>
                <td className="sticky left-[112px] z-10 min-w-[220px] bg-slate-50 px-2 py-1 border-r border-gray-200">
                  <div className="relative min-h-[34px] pr-28">
                    <input className="w-44 px-1 py-0.5" value={newRowData.incubateeName} onChange={(e) => updateNewRowField("incubateeName", e.target.value)} />
                    <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-1">
                      <button type="button" onClick={handleCreateNewRow} disabled={isCreating} className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">{isCreating ? "Saving" : "Save"}</button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNewRow(false);
                          setNewRowData((prev) => ({
                            ...prev,
                            slNo: String(suggestedSlNo),
                            incubateeName: "",
                            contactName: "",
                            contactEmail: "",
                            contactMobile: "",
                            address: "",
                            websiteUrl: "",
                            sector: "",
                            sdgGoals: "",
                            dateOfJoining: "",
                            dateOfRegistration: "",
                            cinNumber: "",
                            yearsSurvived: "",
                            dateOfGraduation: "",
                            investmentAmountLakh: "",
                            investmentSource: "",
                            fundsReceived: "",
                            stage: "",
                            mouStatus: "",
                            mouStartDate: "",
                            mouEndDate: "",
                            revenue1CrFy: "",
                            patentsCount: "0",
                            copyrightsCount: "0",
                            trademarksCount: "0",
                            iprInstitute: "",
                            founderType: "",
                            founderCommunity: "",
                            gstNumber: "",
                            externalInvestmentLakh: "",
                            sectorDetail: "",
                          }));
                        }}
                        className="rounded border border-gray-300 px-2 py-0.5 text-[10px] font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-32 px-1 py-0.5" value={newRowData.contactName} onChange={(e) => updateNewRowField("contactName", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-40 rounded border px-1 py-0.5" value={newRowData.contactEmail} onChange={(e) => updateNewRowField("contactEmail", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-28 rounded border px-1 py-0.5" value={newRowData.contactMobile} onChange={(e) => updateNewRowField("contactMobile", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200">
                  <select className="rounded border px-1 py-0.5" value={newRowData.mouStatus} onChange={(e) => updateNewRowField("mouStatus", e.target.value)}>
                    <option value="">Select</option>
                    <option value="ACTIVE">Active</option>
                    <option value="NO">Not signed</option>
                    <option value="EXPIRED">Expired</option>
                  </select>
                </td>
                <td className="px-2 py-1 border-r border-gray-200"><input type="date" className="rounded border px-1 py-0.5" value={newRowData.mouStartDate} onChange={(e) => updateNewRowField("mouStartDate", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><input type="date" className="rounded border px-1 py-0.5" value={newRowData.mouEndDate} onChange={(e) => updateNewRowField("mouEndDate", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><input type="date" className="rounded border px-1 py-0.5" value={newRowData.dateOfJoining} onChange={(e) => updateNewRowField("dateOfJoining", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><input type="date" className="rounded border px-1 py-0.5" value={newRowData.dateOfRegistration} onChange={(e) => updateNewRowField("dateOfRegistration", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200">
                  <select className="rounded border px-1 py-0.5" value={newRowData.isOperational} onChange={(e) => updateNewRowField("isOperational", e.target.value)}><option value="true">Active</option><option value="false">Inactive</option></select>
                </td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-44 rounded border px-1 py-0.5" value={newRowData.address} onChange={(e) => updateNewRowField("address", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-40 rounded border px-1 py-0.5" value={newRowData.websiteUrl} onChange={(e) => updateNewRowField("websiteUrl", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-28 rounded border px-1 py-0.5" value={newRowData.sector} onChange={(e) => updateNewRowField("sector", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200">
                  <select className="w-56 rounded border px-1 py-0.5" value={newRowData.sdgGoals} onChange={(e) => updateNewRowField("sdgGoals", e.target.value)}>
                    <option value="">Select SDG Goal</option>
                    {SDG_GOAL_OPTIONS.map((goal) => (
                      <option key={`new-${goal}`} value={goal}>{goal}</option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-28 rounded border px-1 py-0.5" value={newRowData.cinNumber} onChange={(e) => updateNewRowField("cinNumber", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-20 rounded border px-1 py-0.5" value={newRowData.gstNumber} onChange={(e) => updateNewRowField("gstNumber", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200">Save row first</td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-24 rounded border px-1 py-0.5" value={newRowData.externalInvestmentLakh} onChange={(e) => updateNewRowField("externalInvestmentLakh", e.target.value)} /></td>
                <td className="px-2 py-1 whitespace-nowrap">
                  <input className="w-24 rounded border px-1 py-0.5" value={newRowData.sectorDetail} onChange={(e) => updateNewRowField("sectorDetail", e.target.value)} />
                </td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.isOperationalAsOnDate} onChange={(e) => updateNewRowField("isOperationalAsOnDate", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-20 rounded border px-1 py-0.5" value={newRowData.yearsSurvived} onChange={(e) => updateNewRowField("yearsSurvived", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.whatsappGroup} onChange={(e) => updateNewRowField("whatsappGroup", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.hasGraduated} onChange={(e) => updateNewRowField("hasGraduated", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><input type="date" className="rounded border px-1 py-0.5" value={newRowData.dateOfGraduation} onChange={(e) => updateNewRowField("dateOfGraduation", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.incubatorInvested} onChange={(e) => updateNewRowField("incubatorInvested", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.hasInvestmentAgreement} onChange={(e) => updateNewRowField("hasInvestmentAgreement", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-24 rounded border px-1 py-0.5" value={newRowData.investmentAmountLakh} onChange={(e) => updateNewRowField("investmentAmountLakh", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200">Save row first</td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-24 rounded border px-1 py-0.5" value={newRowData.investmentSource} onChange={(e) => updateNewRowField("investmentSource", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><input type="number" className="w-24 rounded border px-1 py-0.5" value={newRowData.fundsReceived} onChange={(e) => updateNewRowField("fundsReceived", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200">Save row first</td>
                <td className="px-2 py-1 border-r border-gray-200">
                  <select className="rounded border px-1 py-0.5" value={newRowData.stage} onChange={(e) => updateNewRowField("stage", e.target.value)}>
                    <option value="">Select</option>
                    {STAGE_OPTIONS.map((option) => (
                      <option key={`new-${option.value}`} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.hasFollowonInvestment} onChange={(e) => updateNewRowField("hasFollowonInvestment", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.flagCollegeFunding} onChange={(e) => updateNewRowField("flagCollegeFunding", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.flagGrant} onChange={(e) => updateNewRowField("flagGrant", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.flagAward} onChange={(e) => updateNewRowField("flagAward", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.flagWomen} onChange={(e) => updateNewRowField("flagWomen", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.flagOutsideInvestment} onChange={(e) => updateNewRowField("flagOutsideInvestment", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><select className="rounded border px-1 py-0.5" value={newRowData.crossed1CrRevenue} onChange={(e) => updateNewRowField("crossed1CrRevenue", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select></td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-24 rounded border px-1 py-0.5" value={newRowData.revenue1CrFy} onChange={(e) => updateNewRowField("revenue1CrFy", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-16 rounded border px-1 py-0.5" value={newRowData.patentsCount} onChange={(e) => updateNewRowField("patentsCount", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200">Save row first</td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-16 rounded border px-1 py-0.5" value={newRowData.copyrightsCount} onChange={(e) => updateNewRowField("copyrightsCount", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200">Save row first</td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-16 rounded border px-1 py-0.5" value={newRowData.trademarksCount} onChange={(e) => updateNewRowField("trademarksCount", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200">Save row first</td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-24 rounded border px-1 py-0.5" value={newRowData.iprInstitute} onChange={(e) => updateNewRowField("iprInstitute", e.target.value)} /></td>
                <td className="px-2 py-1 border-r border-gray-200">
                  <select className="rounded border px-1 py-0.5" value={newRowData.founderType} onChange={(e) => updateNewRowField("founderType", e.target.value)}>
                    <option value="">Select</option>
                    <option value="FACULTY">FACULTY</option>
                    <option value="STUDENT">STUDENT</option>
                    <option value="FOUNDER">INCUBATEE</option>
                    <option value="ALUMNI">ALUMNI</option>
                  </select>
                </td>
                <td className="px-2 py-1 border-r border-gray-200"><input className="w-20 rounded border px-1 py-0.5" value={newRowData.founderCommunity} onChange={(e) => updateNewRowField("founderCommunity", e.target.value)} /></td>
                {DOC_COLUMNS.map((doc) => (
                  <td 
                    key={`new-${doc.key}`} 
                    className={`px-2 py-1 border-r border-gray-200 text-[10px] text-gray-500 ${doc.sticky ? 'sticky bg-slate-50 w-[100px] min-w-[100px]' : ''}`}
                    style={doc.sticky ? { right: doc.sticky.right, zIndex: doc.sticky.zIndex } : undefined}
                  >
                    Save row first
                  </td>
                ))}
              </tr>
            ) : null}

            {visibleRows.map((row, index) => (
              <tr key={row.id} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                <td className="sticky left-0 z-20 w-[40px] min-w-[40px] max-w-[40px] bg-white px-1 py-1 border-r border-gray-200 text-center">
                  <input
                    type="checkbox"
                    checked={selectedRowIds.has(String(row.id))}
                    onChange={() => toggleRowSelection(String(row.id))}
                    title="Select this row"
                    className="rounded"
                  />
                </td>
                <td className="sticky left-[40px] z-20 w-[72px] min-w-[72px] max-w-[72px] bg-white px-2 py-1 border-r border-gray-200 text-gray-900 whitespace-nowrap">{showAll ? index + 1 : (currentPage - 1) * pageSize + index + 1}</td>
                {renderEditableCell(row.id, "incubateeName", row.incubateeName, "text", "yesNo", "sticky left-[112px] z-10 min-w-[220px] bg-white")}
                {renderEditableCell(row.id, "contactName", row.contactName)}
                {renderEditableCell(row.id, "contactEmail", row.contactEmail)}
                {renderEditableCell(row.id, "contactMobile", row.contactMobile)}
                {renderMouStatusCell(row.id, row.mouStatus, row.mouStartDate as Date | string | null | undefined, row.mouEndDate as Date | string | null | undefined)}
                {renderEditableCell(row.id, "mouStartDate", row.mouStartDate, "date")}
                {renderEditableCell(row.id, "mouEndDate", row.mouEndDate, "date")}
                {renderEditableCell(row.id, "dateOfJoining", row.dateOfJoining, "date")}
                {renderEditableCell(row.id, "dateOfRegistration", row.dateOfRegistration, "date")}
                {renderEditableCell(row.id, "isOperational", row.isOperational, "boolean", "activeInactive")}
                {renderEditableCell(row.id, "address", row.address)}
                {renderEditableCell(row.id, "websiteUrl", row.websiteUrl)}
                {renderEditableCell(row.id, "fundsReceived", row.fundsReceived, "number")}
                {renderDocumentCell(row, "SANCTION_ORDER", false)}
                {renderEditableCell(row.id, "stage", row.stage)}
                {renderEditableCell(row.id, "sector", row.sector)}
                {renderEditableCell(row.id, "sdgGoals", row.sdgGoals)}
                {renderEditableCell(row.id, "cinNumber", row.cinNumber)}
                {renderEditableCell(row.id, "gstNumber", row.gstNumber)}
                {renderDocumentCell(row, "GST_PROOF", false)}
                {renderEditableCell(row.id, "externalInvestmentLakh", row.externalInvestmentLakh, "number")}
                {renderEditableCell(row.id, "sectorDetail", row.sectorDetail)}
                {renderEditableCell(row.id, "isOperationalAsOnDate", row.isOperationalAsOnDate, "boolean", "yesNo")}
                {renderEditableCell(row.id, "yearsSurvived", row.yearsSurvived, "number")}
                {renderEditableCell(row.id, "whatsappGroup", row.whatsappGroup, "boolean")}
                {renderEditableCell(row.id, "hasGraduated", row.hasGraduated, "boolean")}
                {renderEditableCell(row.id, "dateOfGraduation", row.dateOfGraduation, "date")}
                {renderEditableCell(row.id, "incubatorInvested", row.incubatorInvested, "boolean")}
                {renderEditableCell(row.id, "hasInvestmentAgreement", row.hasInvestmentAgreement, "boolean")}
                {renderEditableCell(row.id, "investmentAmountLakh", row.investmentAmountLakh, "number")}
                {renderDocumentCell(row, "INVESTMENT_PROOF", false)}
                {renderEditableCell(row.id, "investmentSource", row.investmentSource)}
                {renderEditableCell(row.id, "hasFollowonInvestment", row.hasFollowonInvestment, "boolean")}
                {renderEditableCell(row.id, "flagCollegeFunding", row.flagCollegeFunding, "boolean", "yesBlank")}
                {renderEditableCell(row.id, "flagGrant", row.flagGrant, "boolean", "yesBlank")}
                {renderEditableCell(row.id, "flagAward", row.flagAward, "boolean", "yesBlank")}
                {renderEditableCell(row.id, "flagWomen", row.flagWomen, "boolean", "yesBlank")}
                {renderEditableCell(row.id, "flagOutsideInvestment", row.flagOutsideInvestment, "boolean", "yesBlank")}
                {renderEditableCell(row.id, "crossed1CrRevenue", row.crossed1CrRevenue, "boolean")}
                {renderEditableCell(row.id, "revenue1CrFy", row.revenue1CrFy)}
                {renderEditableCell(row.id, "ipr.patentsCount", row.ipr?.patentsCount ?? 0, "number")}
                {renderDocumentCell(row, "PATENTS_PROOF", false)}
                {renderEditableCell(row.id, "ipr.copyrightsCount", row.ipr?.copyrightsCount ?? 0, "number")}
                {renderDocumentCell(row, "COPYRIGHTS_PROOF", false)}
                {renderEditableCell(row.id, "ipr.trademarksCount", row.ipr?.trademarksCount ?? 0, "number")}
                {renderDocumentCell(row, "TRADEMARK_PROOF", false)}
                {renderEditableCell(row.id, "ipr.institute", row.ipr?.institute ?? "")}
                {renderEditableCell(row.id, "founderType", row.founderType)}
                {renderEditableCell(row.id, "founderCommunity", row.founderCommunity)}
                {DOC_COLUMNS.map((doc) => (
                  <Fragment key={`${row.id}-${doc.key}`}>
                    {renderDocumentCell(row, doc.key, false, doc.sticky)}
                  </Fragment>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showNewRow ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-6xl rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">New Startup Entry</h3>
                <p className="text-xs text-gray-500">Fill the form and submit to create a new startup record.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowNewRow(false);
                  resetNewRowForm();
                }}
                className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close new startup form"
              >
                <X size={16} />
              </button>
            </div>

            <div className="max-h-[70vh] overflow-auto px-4 py-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <label className="text-xs font-medium text-gray-700">SL. No
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.slNo} onChange={(e) => updateNewRowField("slNo", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Incubatee Name
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.incubateeName} onChange={(e) => updateNewRowField("incubateeName", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Contact Person Name
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.contactName} onChange={(e) => updateNewRowField("contactName", e.target.value)} />
                </label>

                <label className="text-xs font-medium text-gray-700">Active Email ID
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.contactEmail} onChange={(e) => updateNewRowField("contactEmail", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Active Mobile Number
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.contactMobile} onChange={(e) => updateNewRowField("contactMobile", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Address for Communication
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.address} onChange={(e) => updateNewRowField("address", e.target.value)} />
                </label>

                <label className="text-xs font-medium text-gray-700">Incubatee Website URL
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.websiteUrl} onChange={(e) => updateNewRowField("websiteUrl", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Funds Received
                  <input type="number" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.fundsReceived} onChange={(e) => updateNewRowField("fundsReceived", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Stage
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.stage} onChange={(e) => updateNewRowField("stage", e.target.value)}>
                    <option value="">Select</option>
                    {STAGE_OPTIONS.map((option) => (
                      <option key={`new-modal-${option.value}`} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-medium text-gray-700">MoU Status
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.mouStatus} onChange={(e) => updateNewRowField("mouStatus", e.target.value)}>
                    <option value="">Select</option>
                    <option value="ACTIVE">Active</option>
                    <option value="NO">Not signed</option>
                    <option value="EXPIRED">Expired</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-gray-700">MoU Start Date
                  <input type="date" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.mouStartDate} onChange={(e) => updateNewRowField("mouStartDate", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">MoU End Date
                  <input type="date" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.mouEndDate} onChange={(e) => updateNewRowField("mouEndDate", e.target.value)} />
                </label>

                <label className="text-xs font-medium text-gray-700">Date of Joining Incubator
                  <input type="date" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.dateOfJoining} onChange={(e) => updateNewRowField("dateOfJoining", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Date of Registration
                  <input type="date" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.dateOfRegistration} onChange={(e) => updateNewRowField("dateOfRegistration", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Active/Inactive
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.isOperational} onChange={(e) => updateNewRowField("isOperational", e.target.value)}>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </label>

                <label className="text-xs font-medium text-gray-700">Sector of Startups
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.sector} onChange={(e) => updateNewRowField("sector", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">SDG Goals
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.sdgGoals} onChange={(e) => updateNewRowField("sdgGoals", e.target.value)}>
                    <option value="">Select SDG Goal</option>
                    {SDG_GOAL_OPTIONS.map((goal) => (
                      <option key={`new-modal-${goal}`} value={goal}>{goal}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-medium text-gray-700">CIN Number
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.cinNumber} onChange={(e) => updateNewRowField("cinNumber", e.target.value)} />
                </label>

                <label className="text-xs font-medium text-gray-700">GST No
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.gstNumber} onChange={(e) => updateNewRowField("gstNumber", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">External Investment (INR Lakhs)
                  <input type="number" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.externalInvestmentLakh} onChange={(e) => updateNewRowField("externalInvestmentLakh", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Sector Detail
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.sectorDetail} onChange={(e) => updateNewRowField("sectorDetail", e.target.value)} />
                </label>

                <label className="text-xs font-medium text-gray-700">Operational as on date
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.isOperationalAsOnDate} onChange={(e) => updateNewRowField("isOperationalAsOnDate", e.target.value)}>
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-gray-700">Years Survived
                  <input type="number" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.yearsSurvived} onChange={(e) => updateNewRowField("yearsSurvived", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Whatsapp Group
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.whatsappGroup} onChange={(e) => updateNewRowField("whatsappGroup", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>
                </label>

                <label className="text-xs font-medium text-gray-700">Has Graduated
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.hasGraduated} onChange={(e) => updateNewRowField("hasGraduated", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>
                </label>
                <label className="text-xs font-medium text-gray-700">Date of Graduation
                  <input type="date" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.dateOfGraduation} onChange={(e) => updateNewRowField("dateOfGraduation", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Incubator Invested
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.incubatorInvested} onChange={(e) => updateNewRowField("incubatorInvested", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>
                </label>

                <label className="text-xs font-medium text-gray-700">Investment Agreement Signed
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.hasInvestmentAgreement} onChange={(e) => updateNewRowField("hasInvestmentAgreement", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>
                </label>
                <label className="text-xs font-medium text-gray-700">Investment Amount (Lakhs)
                  <input type="number" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.investmentAmountLakh} onChange={(e) => updateNewRowField("investmentAmountLakh", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">Investment Source
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.investmentSource} onChange={(e) => updateNewRowField("investmentSource", e.target.value)} />
                </label>

                <label className="text-xs font-medium text-gray-700">Follow On Investment
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.hasFollowonInvestment} onChange={(e) => updateNewRowField("hasFollowonInvestment", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>
                </label>
                <label className="text-xs font-medium text-gray-700">College Funding
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.flagCollegeFunding} onChange={(e) => updateNewRowField("flagCollegeFunding", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>
                </label>
                <label className="text-xs font-medium text-gray-700">Grant
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.flagGrant} onChange={(e) => updateNewRowField("flagGrant", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>
                </label>

                <label className="text-xs font-medium text-gray-700">Award
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.flagAward} onChange={(e) => updateNewRowField("flagAward", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>
                </label>
                <label className="text-xs font-medium text-gray-700">Women
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.flagWomen} onChange={(e) => updateNewRowField("flagWomen", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>
                </label>
                <label className="text-xs font-medium text-gray-700">Investment Outside
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.flagOutsideInvestment} onChange={(e) => updateNewRowField("flagOutsideInvestment", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>
                </label>

                <label className="text-xs font-medium text-gray-700">Crossed 1 Cr Revenue
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.crossed1CrRevenue} onChange={(e) => updateNewRowField("crossed1CrRevenue", e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>
                </label>
                <label className="text-xs font-medium text-gray-700">Revenue 1 Cr FY
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.revenue1CrFy} onChange={(e) => updateNewRowField("revenue1CrFy", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">No. of Patents
                  <input type="number" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.patentsCount} onChange={(e) => updateNewRowField("patentsCount", e.target.value)} />
                </label>

                <label className="text-xs font-medium text-gray-700">No. of Copyrights
                  <input type="number" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.copyrightsCount} onChange={(e) => updateNewRowField("copyrightsCount", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">No. of Trademarks
                  <input type="number" className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.trademarksCount} onChange={(e) => updateNewRowField("trademarksCount", e.target.value)} />
                </label>
                <label className="text-xs font-medium text-gray-700">IPR Institute
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.iprInstitute} onChange={(e) => updateNewRowField("iprInstitute", e.target.value)} />
                </label>

                <label className="text-xs font-medium text-gray-700">Founder Type
                  <select className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.founderType} onChange={(e) => updateNewRowField("founderType", e.target.value)}>
                    <option value="">Select</option>
                    <option value="FACULTY">FACULTY</option>
                    <option value="STUDENT">STUDENT</option>
                    <option value="FOUNDER">INCUBATEE</option>
                    <option value="ALUMNI">ALUMNI</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-gray-700">Founder Community
                  <input className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm" value={newRowData.founderCommunity} onChange={(e) => updateNewRowField("founderCommunity", e.target.value)} />
                </label>
              </div>

              <div className="mt-5 rounded border border-gray-200 p-3">
                <h4 className="mb-2 text-xs font-semibold text-gray-800">Documents</h4>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {DOC_COLUMNS.map((doc) => (
                    <label key={`new-upload-${doc.key}`} className="text-xs font-medium text-gray-700">
                      {doc.label}
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        className="mt-1 block w-full rounded border border-gray-300 px-2 py-1 text-xs"
                        onChange={(e) => uploadNewRowDocument(doc.key, e.target.files?.[0])}
                      />
                      <span className="mt-1 block text-[10px] text-gray-500">
                        {newRowDocuments[doc.key]?.name || "No file selected"}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="mt-5 rounded border border-gray-200 p-3">
                <h4 className="mb-2 text-xs font-semibold text-gray-800">Proof Documents</h4>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <label className="text-xs font-medium text-gray-700">
                    Sanction Order
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      className="mt-1 block w-full rounded border border-gray-300 px-2 py-1 text-xs"
                      onChange={(e) => uploadNewRowDocument("SANCTION_ORDER", e.target.files?.[0])}
                    />
                    <span className="mt-1 block text-[10px] text-gray-500">
                      {newRowDocuments["SANCTION_ORDER"]?.name || "No file selected"}
                    </span>
                  </label>
                  <label className="text-xs font-medium text-gray-700">
                    Quantum of Investment Proof
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      className="mt-1 block w-full rounded border border-gray-300 px-2 py-1 text-xs"
                      onChange={(e) => uploadNewRowDocument("INVESTMENT_PROOF", e.target.files?.[0])}
                    />
                    <span className="mt-1 block text-[10px] text-gray-500">
                      {newRowDocuments["INVESTMENT_PROOF"]?.name || "No file selected"}
                    </span>
                  </label>
                  <label className="text-xs font-medium text-gray-700">
                    GST Proof
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      className="mt-1 block w-full rounded border border-gray-300 px-2 py-1 text-xs"
                      onChange={(e) => uploadNewRowDocument("GST_PROOF", e.target.files?.[0])}
                    />
                    <span className="mt-1 block text-[10px] text-gray-500">
                      {newRowDocuments["GST_PROOF"]?.name || "No file selected"}
                    </span>
                  </label>
                  <label className="text-xs font-medium text-gray-700">
                    Patents Proof
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      className="mt-1 block w-full rounded border border-gray-300 px-2 py-1 text-xs"
                      onChange={(e) => uploadNewRowDocument("PATENTS_PROOF", e.target.files?.[0])}
                    />
                    <span className="mt-1 block text-[10px] text-gray-500">
                      {newRowDocuments["PATENTS_PROOF"]?.name || "No file selected"}
                    </span>
                  </label>
                  <label className="text-xs font-medium text-gray-700">
                    Copyrights Proof
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      className="mt-1 block w-full rounded border border-gray-300 px-2 py-1 text-xs"
                      onChange={(e) => uploadNewRowDocument("COPYRIGHTS_PROOF", e.target.files?.[0])}
                    />
                    <span className="mt-1 block text-[10px] text-gray-500">
                      {newRowDocuments["COPYRIGHTS_PROOF"]?.name || "No file selected"}
                    </span>
                  </label>
                  <label className="text-xs font-medium text-gray-700">
                    Trademark Proof
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      className="mt-1 block w-full rounded border border-gray-300 px-2 py-1 text-xs"
                      onChange={(e) => uploadNewRowDocument("TRADEMARK_PROOF", e.target.files?.[0])}
                    />
                    <span className="mt-1 block text-[10px] text-gray-500">
                      {newRowDocuments["TRADEMARK_PROOF"]?.name || "No file selected"}
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-200 px-4 py-3">
              <button
                type="button"
                onClick={() => {
                  setShowNewRow(false);
                  resetNewRowForm();
                }}
                className="rounded border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateNewRow}
                disabled={isCreating}
                className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isCreating ? "Submitting..." : "Submit"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {customDateFilterKey ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-4 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Custom date range</h3>
                <p className="text-xs text-gray-500">Filter the records by a date range.</p>
              </div>
              <button
                type="button"
                onClick={() => setCustomDateFilterKey(null)}
                className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close date range dialog"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-medium text-gray-700">
                From date
                <input
                  type="date"
                  value={draftDateRange.from}
                  onChange={(e) => setDraftDateRange((prev) => ({ ...prev, from: e.target.value }))}
                  className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:border-blue-500"
                />
              </label>
              <label className="block text-xs font-medium text-gray-700">
                To date
                <input
                  type="date"
                  value={draftDateRange.to}
                  onChange={(e) => setDraftDateRange((prev) => ({ ...prev, to: e.target.value }))}
                  className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:border-blue-500"
                />
              </label>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCustomDateFilterKey(null)}
                className="rounded border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyCustomDateRange}
                className="rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
