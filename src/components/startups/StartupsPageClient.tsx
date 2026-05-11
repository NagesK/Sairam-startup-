"use client";

import { useCallback, useState } from "react";
import { StartupTable } from "@/components/startups/StartupTable";
import { useExportState } from "@/lib/exportContext";
import type { AppRole } from "@/lib/rbac";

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
  const { setExportState } = useExportState();

  const handleKpiChange = useCallback((next: StartupKpis) => {
    setKpis(next);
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
        <div className="grid grid-cols-5 gap-2">
          <div className="bg-white border border-gray-200 rounded-md p-2">
            <div className="text-xl font-semibold text-gray-900">{kpis.total}</div>
            <div className="text-[10px] text-gray-600 mt-0.5">Total Startups</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-md p-2">
            <div className="text-xl font-semibold text-green-600">{kpis.active}</div>
            <div className="text-[10px] text-gray-600 mt-0.5">Active</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-md p-2">
            <div className="text-xl font-semibold text-red-600">{kpis.inactive}</div>
            <div className="text-[10px] text-gray-600 mt-0.5">Inactive</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-md p-2">
            <div className="text-xl font-semibold text-blue-600">{kpis.graduated}</div>
            <div className="text-[10px] text-gray-600 mt-0.5">Graduated</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-md p-2">
            <div className="text-xl font-semibold text-purple-600">{kpis.funded}</div>
            <div className="text-[10px] text-gray-600 mt-0.5">Funded</div>
          </div>
        </div>
      </div>

      <div className="flex-1 px-6 pb-6 overflow-hidden">
        <StartupTable
          rows={rows}
          totalRecords={rows.length}
          openNewRow={openNewRow}
          goLastPage={goLastPage}
          onKpiChange={handleKpiChange}
          role={role}
          onExportStateChange={handleExportStateChange}
        />
      </div>
    </div>
  );
}
