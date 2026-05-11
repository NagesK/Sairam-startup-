"use client";

import React, { createContext, useContext } from 'react';

export type TableExportState = {
  selectedRowIds: Set<string>;
  selectedColumns: Set<string>;
  allRows: Record<string, unknown>[];
};

type ExportContextType = {
  exportState: TableExportState | null;
  setExportState: (state: TableExportState) => void;
};

const ExportContext = createContext<ExportContextType | undefined>(undefined);

export function ExportProvider({ children }: { children: React.ReactNode }) {
  const [exportState, setExportState] = React.useState<TableExportState | null>(null);

  return (
    <ExportContext.Provider value={{ exportState, setExportState }}>
      {children}
    </ExportContext.Provider>
  );
}

export function useExportState() {
  const context = useContext(ExportContext);
  if (!context) {
    throw new Error('useExportState must be used within ExportProvider');
  }
  return context;
}
