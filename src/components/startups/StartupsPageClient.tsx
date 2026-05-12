"use client";

import { useCallback, useState } from "react";
import { StartupTable } from "@/components/startups/StartupTable";
import { useExportState } from "@/lib/exportContext";
import type { AppRole } from "@/lib/rbac";

type RecordsQuickFilter = "all" | "active" | "inactive" | "graduated" | "funded";

type StartupRow = {
  id: string;
  slNo: number;
  [key: string]: unknown;
};

type StartupKpis = {
  total: number;
  active: number;
  inactive: number;
  graduated: number;
  funded: number;
};

export function StartupsPageClient({
  rows,
  openNewRow,
  goLastPage,
  dbUnavailable,
  initialKpis,
  role,
}: {
  rows: StartupRow[];
  openNewRow: boolean;
  goLastPage: boolean;
  dbUnavailable?: boolean;
  initialKpis: StartupKpis;
  role: AppRole | null;
}) {
  const [kpis, setKpis] = useState<StartupKpis>(initialKpis);
  const [quickFilter, setQuickFilter] = useState<RecordsQuickFilter>("all");
  const { setExportState } = useExportState();

  const handleKpiChange = useCallback((next: StartupKpis) => {
    setKpis(next);
  }, []);

  const handleQuickFilterChange = useCallback((nextFilter: RecordsQuickFilter) => {
    setQuickFilter(nextFilter);
  }, []);

  const handleExportStateChange = useCallback((state: {
    selectedRowIds: Set<string>;
    selectedColumns: Set<string>;
  }) => {
    setExportState({
      selectedRowIds: state.selectedRowIds,
      selectedColumns: state.selectedColumns,
      allRows: rows,
    });
  }, [rows, setExportState]);

  return (
    <div className="h-full flex flex-col">
      {dbUnavailable ? (
        <div className="mx-6 mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Unable to connect to the database right now. Recent changes may not be saved until the connection is restored.
        </div>
      ) : null}

      <div className="px-6 pt-3 pb-2">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <button
            type="button"
            onClick={() => handleQuickFilterChange("all")}
            aria-pressed={quickFilter === "all"}
            className={`text-left bg-white rounded-md p-2 transition-all ${quickFilter === "all" ? "border-2 border-slate-900 shadow-sm" : "border border-gray-200 hover:border-gray-300 hover:shadow-sm"}`}
          >
            <div className="text-xl font-semibold text-gray-900">{kpis.total}</div>
            <div className="text-[10px] text-gray-600 mt-0.5">Total Startups</div>
          </button>
          <button
            type="button"
            onClick={() => handleQuickFilterChange("active")}
            aria-pressed={quickFilter === "active"}
            className={`text-left bg-white rounded-md p-2 transition-all ${quickFilter === "active" ? "border-2 border-green-600 shadow-sm" : "border border-gray-200 hover:border-gray-300 hover:shadow-sm"}`}
          >
            <div className="text-xl font-semibold text-green-600">{kpis.active}</div>
            <div className="text-[10px] text-gray-600 mt-0.5">Active</div>
          </button>
          <button
            type="button"
            onClick={() => handleQuickFilterChange("inactive")}
            aria-pressed={quickFilter === "inactive"}
            className={`text-left bg-white rounded-md p-2 transition-all ${quickFilter === "inactive" ? "border-2 border-red-600 shadow-sm" : "border border-gray-200 hover:border-gray-300 hover:shadow-sm"}`}
          >
            <div className="text-xl font-semibold text-red-600">{kpis.inactive}</div>
            <div className="text-[10px] text-gray-600 mt-0.5">Inactive</div>
          </button>
          <button
            type="button"
            onClick={() => handleQuickFilterChange("graduated")}
            aria-pressed={quickFilter === "graduated"}
            className={`text-left bg-white rounded-md p-2 transition-all ${quickFilter === "graduated" ? "border-2 border-blue-600 shadow-sm" : "border border-gray-200 hover:border-gray-300 hover:shadow-sm"}`}
          >
            <div className="text-xl font-semibold text-blue-600">{kpis.graduated}</div>
            <div className="text-[10px] text-gray-600 mt-0.5">Graduated</div>
          </button>
          <button
            type="button"
            onClick={() => handleQuickFilterChange("funded")}
            aria-pressed={quickFilter === "funded"}
            className={`text-left bg-white rounded-md p-2 transition-all ${quickFilter === "funded" ? "border-2 border-purple-600 shadow-sm" : "border border-gray-200 hover:border-gray-300 hover:shadow-sm"}`}
          >
            <div className="text-xl font-semibold text-purple-600">{kpis.funded}</div>
            <div className="text-[10px] text-gray-600 mt-0.5">Funded</div>
          </button>
        </div>
      </div>

      <div className="flex-1 px-6 pb-6 overflow-hidden">
        <StartupTable
          rows={rows}
          totalRecords={rows.length}
          openNewRow={openNewRow}
          goLastPage={goLastPage}
          onKpiChange={handleKpiChange}
          quickFilter={quickFilter}
          role={role}
          onExportStateChange={handleExportStateChange}
        />
      </div>
    </div>
  );
}
