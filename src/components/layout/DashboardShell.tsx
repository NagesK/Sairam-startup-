"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { useExportState } from "@/lib/exportContext";
import { COLUMN_DEFINITIONS, exportToExcel } from "@/lib/exportUtils";
import type { AppRole } from "@/lib/rbac";

type ImportJob = {
  id: string;
  fileName: string;
  status: "queued" | "processing" | "completed" | "failed";
  totalRows: number;
  processedRows: number;
  upserted: number;
  failedRows: number;
  skippedRows: number;
  errors: Array<{ row: number; message: string }>;
  message?: string;
};

type AppNotification = {
  id: string;
  type: "STATUS_UPDATE" | "NEW_ENTRY";
  message: string;
  createdAt: string;
};

const getSeenStorageKey = (userId: string) => `startup-tracker-seen-notifications-${userId}`;

const getSeenNotificationIds = (userId: string) => {
  if (typeof window === "undefined") return new Set<string>();
  const raw = window.localStorage.getItem(getSeenStorageKey(userId));
  if (!raw) return new Set<string>();
  try {
    const parsed = JSON.parse(raw) as string[];
    return new Set(parsed);
  } catch {
    return new Set<string>();
  }
};

const setSeenNotificationIds = (userId: string, seenIds: Set<string>) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(getSeenStorageKey(userId), JSON.stringify(Array.from(seenIds).slice(-400)));
};

export function DashboardShell({ children, role }: { children: React.ReactNode; role: AppRole | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { exportState } = useExportState();
  const isAnalyticsPage = pathname.startsWith("/analytics");
  const isStartupsRecordsPage = pathname === "/startups";
  const isAdminPage = pathname.startsWith("/admin");
  const isAdmin = role === "ADMIN";
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importJob, setImportJob] = useState<ImportJob | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationUserId, setNotificationUserId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const notificationContainerRef = useRef<HTMLDivElement>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const notificationTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const notificationPreviewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousNotificationIdsRef = useRef<Set<string>>(new Set());
  const hasFetchedNotificationsRef = useRef(false);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
      }
      if (notificationTimerRef.current) {
        clearInterval(notificationTimerRef.current);
      }
      if (notificationPreviewTimerRef.current) {
        clearTimeout(notificationPreviewTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (!showNotifications) return;
      const target = event.target as Node | null;
      if (!target) return;

      if (notificationContainerRef.current?.contains(target)) {
        return;
      }

      setShowNotifications(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [showNotifications]);

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", { credentials: "include" });
      if (!response.ok) return;

      const payload = await response.json();
      const userId = typeof payload?.userId === "string" ? payload.userId : null;
      const rows: AppNotification[] = Array.isArray(payload?.notifications) ? payload.notifications : [];
      if (!userId) return;

      setNotificationUserId(userId);
      setNotifications(rows);

      const seenIds = getSeenNotificationIds(userId);
      const unseenRows = rows.filter((row) => !seenIds.has(row.id));
      setUnreadCount(unseenRows.length);

      const latestIds = new Set(rows.map((row) => row.id));
      const hasNewArrival = hasFetchedNotificationsRef.current
        ? rows.some((row) => !previousNotificationIdsRef.current.has(row.id))
        : false;

      if (hasNewArrival) {
        setShowNotifications(true);
        if (notificationPreviewTimerRef.current) {
          clearTimeout(notificationPreviewTimerRef.current);
        }
        notificationPreviewTimerRef.current = setTimeout(() => {
          setShowNotifications(false);
        }, 5000);
      }

      previousNotificationIdsRef.current = latestIds;
      hasFetchedNotificationsRef.current = true;
    } catch (error) {
      console.error("Notification fetch failed:", error);
    }
  }, []);

  useEffect(() => {
    void fetchNotifications();

    if (notificationTimerRef.current) {
      clearInterval(notificationTimerRef.current);
    }

    notificationTimerRef.current = setInterval(() => {
      void fetchNotifications();
    }, 15000);

    return () => {
      if (notificationTimerRef.current) {
        clearInterval(notificationTimerRef.current);
        notificationTimerRef.current = null;
      }
    };
  }, [fetchNotifications, role]);

  const markNotificationsRead = () => {
    if (!notificationUserId) return;
    const seenIds = getSeenNotificationIds(notificationUserId);
    notifications.forEach((item) => seenIds.add(item.id));
    setSeenNotificationIds(notificationUserId, seenIds);
    setUnreadCount(0);
  };

  const handleBellClick = () => {
    setShowNotifications((prev) => {
      const next = !prev;
      if (next) {
        markNotificationsRead();
      }
      return next;
    });
  };

  const renderNotificationBell = () => (
    <div ref={notificationContainerRef} className="relative">
      <button
        type="button"
        onClick={handleBellClick}
        className="relative inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-700 transition-colors hover:bg-gray-100"
        aria-label="Notifications"
        title="Notifications"
      >
        <Bell size={16} />
        {unreadCount > 0 ? (
          <span className="absolute right-[3px] top-[3px] inline-flex h-2.5 w-2.5 rounded-full bg-red-600" />
        ) : null}
      </button>
      {showNotifications ? (
        <div className="absolute right-0 z-30 mt-2 w-80 origin-top-right rounded-md border border-gray-200 bg-white shadow-xl">
          <div className="absolute -top-1 right-3 h-2 w-2 rotate-45 border-l border-t border-gray-200 bg-white" />
          <div className="border-b border-gray-100 px-3 py-2 text-xs font-semibold text-gray-800">Notifications</div>
          <div className="max-h-[196px] overflow-y-auto">
            {notifications.length > 0 ? (
              notifications.map((notification) => (
                <div key={notification.id} className="border-b border-gray-100 px-3 py-2 text-xs text-gray-700">
                  <p>{notification.message}</p>
                  <p className="mt-0.5 text-[10px] text-gray-500">{new Date(notification.createdAt).toLocaleString("en-IN")}</p>
                </div>
              ))
            ) : (
              <div className="px-3 py-3 text-xs text-gray-500">No notifications yet.</div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const startPolling = (jobId: string) => {
    stopPolling();

    pollTimerRef.current = setInterval(async () => {
      try {
        const statusResponse = await fetch(`/api/startups/import/${jobId}`, {
          credentials: "include",
        });

        if (!statusResponse.ok) {
          return;
        }

        const status: ImportJob = await statusResponse.json();
        setImportJob(status);

        if (status.status === "completed") {
          stopPolling();
          setIsImporting(false);

          const topErrors = (status.errors ?? [])
            .slice(0, 5)
            .map((error) => `Row ${error.row}: ${error.message}`)
            .join("\n");

          const errorSuffix = status.failedRows > 0
            ? `\n${status.failedRows} rows failed.${topErrors ? `\n\nExamples:\n${topErrors}` : ""}`
            : "";
          const skippedSuffix = status.skippedRows > 0
            ? `\n${status.skippedRows} rows skipped (empty or junk startup name).`
            : "";
          alert(`Import completed. ${status.upserted} rows imported.${skippedSuffix}${errorSuffix}`);
          window.location.reload();
        }

        if (status.status === "failed") {
          stopPolling();
          setIsImporting(false);
          alert("Import job failed. Please try again or check server logs.");
        }
      } catch (error) {
        console.error("Import status polling failed:", error);
      }
    }, 1000);
  };

  const handleExport = async (format: "excel" | "pdf") => {
    setShowExportDropdown(false);
    try {
      let rowsToExport: Record<string, unknown>[] = [];
      let columnsToExport: string[] = [];

      if (exportState && isStartupsRecordsPage) {
        // If rows are selected on the records page, export only selected rows
        if (exportState.selectedRowIds.size > 0) {
          rowsToExport = exportState.allRows.filter(row =>
            exportState.selectedRowIds.has(String(row.id))
          );
          // If columns are selected, only export those columns
          if (exportState.selectedColumns.size > 0) {
            columnsToExport = Array.from(exportState.selectedColumns);
          }
          // Export selected rows/columns using the utility function
          const timestamp = new Date().toISOString().split('T')[0];
          const filename = `startup-export-${timestamp}`;
          
          if (format === 'excel') {
            exportToExcel(rowsToExport, columnsToExport, `${filename}.xlsx`);
          } else {
            const response = await fetch("/api/startups/export", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              credentials: "include",
              body: JSON.stringify({
                rows: rowsToExport,
                columns: columnsToExport,
                filename: `${filename}.pdf`,
              }),
            });

            if (!response.ok) {
              alert("PDF export failed. Please try again.");
              return;
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${filename}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
          }
          return;
        }
      }

      // Default behavior: export all records from API
      const response = await fetch(`/api/startups/export?format=${format}`, {
        credentials: "include",
      });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `startups-export.${format === "pdf" ? "pdf" : "xlsx"}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert("Export failed. Please try again.");
      }
    } catch (error) {
      console.error("Export error:", error);
      alert("Export failed. Please try again.");
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const _handleDeleteAllRecords = async () => {
    const confirmed = window.confirm(
      "Delete all startup records? This action cannot be undone.",
    );
    if (!confirmed) return;

    try {
      const response = await fetch("/api/startups?all=true", {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json();
      if (!response.ok) {
        alert(result.error || "Failed to delete records");
        return;
      }

      alert(`Deleted ${result.deletedCount ?? 0} records.`);
      window.location.href = "/startups";
    } catch (error) {
      console.error("Delete all records error:", error);
      alert("Failed to delete records");
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportJob(null);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/startups/import", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const result = await response.json();

      if (response.ok && result.jobId) {
        setImportJob({
          id: result.jobId,
          fileName: file.name,
          status: "queued",
          totalRows: result.totalRows ?? 0,
          processedRows: 0,
          upserted: 0,
          failedRows: 0,
          skippedRows: 0,
          errors: [],
          message: "Import queued",
        });
        startPolling(result.jobId);
      } else {
        setIsImporting(false);
        console.error("Import error:", result);
        const errorMsg = result.details || result.error || "Unknown error";
        alert(`Import failed: ${errorMsg}\n\nPlease check the browser console for more details.`);
      }
    } catch (error) {
      setIsImporting(false);
      console.error("Import exception:", error);
      alert(`Import failed: ${error instanceof Error ? error.message : "Network error"}\n\nPlease check the browser console for more details.`);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      alert("Logout failed. Please try again.");
    }
  };

  return (
    <div className="h-screen overflow-hidden bg-gray-50 flex flex-col">
      {/* Navbar - eMoU style */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="px-6 py-2">
          <div className="flex items-center justify-between">
            {/* Logo and Title */}
            <div>
              <h1 className="text-lg font-bold text-gray-900">Sri Sairam Startup Tracker</h1>
              <p className="text-[10px] text-gray-500 mt-0.5">Centralized startup details Management System</p>
            </div>

            {/* Navigation Buttons */}
            <div className="flex items-center gap-1.5">
              {isAnalyticsPage ? (
                <>
                  {renderNotificationBell()}
                  <Link
                    href="/startups"
                    className="px-3 py-1 text-xs font-medium bg-slate-800 text-white hover:bg-slate-700 rounded-md transition-colors"
                  >
                    Back to Records
                  </Link>
                  {isAdmin ? (
                    <Link
                      href="/admin"
                      className="px-3 py-1 text-xs font-medium rounded-md transition-colors text-gray-700 hover:bg-gray-100"
                    >
                      Admin
                    </Link>
                  ) : null}
                </>
              ) : isStartupsRecordsPage ? (
                <>
                  {renderNotificationBell()}
                  <Link
                    href="/analytics"
                    className="px-3 py-1 text-xs font-medium rounded-md transition-colors text-gray-700 hover:bg-gray-100"
                  >
                    Dashboard
                  </Link>

                  {isAdmin ? (
                    <Link
                      href="/admin"
                      className="px-3 py-1 text-xs font-medium rounded-md transition-colors text-gray-700 hover:bg-gray-100"
                    >
                      Admin
                    </Link>
                  ) : null}

                  {isAdmin ? (
                    <>
                      <div className="relative">
                        <button
                          onClick={() => setShowExportDropdown(!showExportDropdown)}
                          className="px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-md transition-colors flex items-center gap-1"
                        >
                          Export
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>

                        {showExportDropdown && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setShowExportDropdown(false)}
                            />
                            <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-200 rounded-md shadow-lg z-20">
                              <button
                                onClick={() => handleExport("excel")}
                                className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100 transition-colors"
                              >
                                Export as Excel
                              </button>
                              <button
                                onClick={() => handleExport("pdf")}
                                className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100 transition-colors border-t border-gray-100"
                              >
                                Export as PDF
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      <button
                        onClick={handleImportClick}
                        disabled={isImporting}
                        className="px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-md transition-colors disabled:opacity-50"
                      >
                        {isImporting ? "Importing..." : "Import"}
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleFileChange}
                        className="hidden"
                      />

                      <button
                        type="button"
                        onClick={() => router.push("/startups?new=1")}
                        className="px-3 py-1 text-xs font-medium bg-green-600 text-white hover:bg-green-700 rounded-md transition-colors"
                      >
                        New Entry
                      </button>

                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => router.push("/startups?new=1")}
                      className="px-3 py-1 text-xs font-medium bg-green-600 text-white hover:bg-green-700 rounded-md transition-colors"
                    >
                      New Entry
                    </button>
                  )}
                </>
              ) : isAdminPage ? (
                <>
                  {renderNotificationBell()}
                  <Link
                    href="/startups"
                    className="px-3 py-1 text-xs font-medium bg-slate-800 text-white hover:bg-slate-700 rounded-md transition-colors"
                  >
                    Back to Records
                  </Link>
                </>
              ) : (
                <>
                  {renderNotificationBell()}
                  <Link
                    href="/startups"
                    className="px-3 py-1 text-xs font-medium bg-slate-800 text-white hover:bg-slate-700 rounded-md transition-colors"
                  >
                    Back to Records
                  </Link>
                </>
              )}

              <button
                onClick={handleLogout}
                className="px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md transition-colors"
              >
                Logout
              </button>
            </div>
          </div>

          {isStartupsRecordsPage && importJob && (importJob.status === "queued" || importJob.status === "processing") ? (
            <div className="mt-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2">
              <div className="flex items-center justify-between text-[11px] text-blue-900">
                <span className="font-medium">Bulk import in progress</span>
                <span>
                  {importJob.processedRows} / {importJob.totalRows} rows
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-blue-100">
                <div
                  className="h-full bg-blue-600 transition-all"
                  style={{
                    width: `${importJob.totalRows > 0 ? Math.min(100, Math.round((importJob.processedRows / importJob.totalRows) * 100)) : 0}%`,
                  }}
                />
              </div>
              <p className="mt-1 text-[10px] text-blue-800">
                This may take a while for large Excel files. You can continue using the app while import runs.
              </p>
            </div>
          ) : null}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-h-0 overflow-hidden">{children}</main>
    </div>
  );
}
