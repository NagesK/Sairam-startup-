"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type OverviewData = {
  kpis: {
    totalStartups: number;
    operationalCount: number;
    graduatedCount: number;
    womenLedCount: number;
    incubatorInvestedCount: number;
    totalCapitalDeployedLakh: number;
  };
  operationalStatus: Array<{ name: string; value: number }>;
  graduationStatus: Array<{ name: string; value: number }>;
  founderCategory: Array<{ name: string; value: number }>;
  sdgGoals: Array<{ name: string; value: number }>;
  portfolioHealthMetrics: {
    operational: number;
    graduated: number;
    womenLed: number;
    withFunding: number;
    withGrant: number;
    withAward: number;
    withIpr: number;
    crossed1CrRevenue: number;
    total: number;
  };
};

type GrowthData = {
  yearJoinedDistribution: Array<{ year: number; count: number }>;
  yearRegisteredDistribution: Array<{ year: number; count: number }>;
  yearsSurvivedDistribution: Array<{ bucket: string; count: number }>;
  sectorBreakdown: Array<{ sector: string; count: number }>;
};

type FundingData = {
  investmentPipeline: Array<{ stage: string; count: number }>;
  achievementFlags: Array<{ flag: string; count: number }>;
  fundingPercentages: {
    collegeFundedPercent: number;
    grantPercent: number;
    awardPercent: number;
    total: number;
  };
};

type ComplianceData = {
  documentCompleteness: Array<{
    docType: string;
    count: number;
    total: number;
    colorCode: string;
  }>;
  membershipRates: {
    whatsappGroupCount: number;
    investmentAgreementCount: number;
    dpiitRegisteredCount: number;
    total: number;
  };
};

type StartupListFilter =
  | "all"
  | "operational"
  | "alumni"
  | "incubatorInvested"
  | "womenLed"
  | "capitalDeployed"
  | "collegeFunded"
  | "grant"
  | "award"
  | "whatsappGroup"
  | "dpiitRegistered";

type ProgressCardItem = {
  label: string;
  value: number;
  total: number;
  color: string;
  filter: StartupListFilter;
};

type StartupListRow = {
  id: string;
  startupName: string;
  founder: string;
  duration: string;
  active: boolean;
};

const COLORS = ["#10b981", "#ef4444", "#f59e0b", "#3b82f6", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16"];

const SDG_GOALS = [
  "No Poverty",
  "Zero Hunger",
  "Good Health and Well-Being",
  "Quality Education",
  "Gender Equality",
  "Clean Water and Sanitation",
  "Affordable and Clean Energy",
  "Decent Work and Economic Growth",
  "Industry, Innovation and Infrastructure",
  "Reduced Inequalities",
  "Sustainable Cities and Communities",
  "Responsible Consumption and Production",
  "Climate Action",
  "Life Below Water",
  "Life on Land",
  "Peace, Justice and Strong Institutions",
  "Partnerships for the Goals",
];

const formatLakh = (value: number): string => {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
};

const normalizeSdgText = (value: string): string =>
  value
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^a-z0-9 ]/g, "")
    .trim();

const getSdgIndexFromLabel = (label: string): number | null => {
  const numberMatch = label.match(/\b([1-9]|1[0-7])\b/);
  if (numberMatch) {
    return Number(numberMatch[1]) - 1;
  }

  const normalizedLabel = normalizeSdgText(label);
  const directMatchIndex = SDG_GOALS.findIndex((goal) => normalizeSdgText(goal) === normalizedLabel);
  if (directMatchIndex >= 0) {
    return directMatchIndex;
  }

  const containsMatchIndex = SDG_GOALS.findIndex((goal) => {
    const normalizedGoal = normalizeSdgText(goal);
    return normalizedLabel.includes(normalizedGoal) || normalizedGoal.includes(normalizedLabel);
  });

  return containsMatchIndex >= 0 ? containsMatchIndex : null;
};

const buildSdgDistribution = (sdgGoals: Array<{ name: string; value: number }>) => {
  const counts = SDG_GOALS.map(() => 0);

  for (const goal of sdgGoals) {
    const idx = getSdgIndexFromLabel(goal.name);
    if (idx !== null) {
      counts[idx] += goal.value;
    }
  }

  return SDG_GOALS.map((_, index) => ({
    goal: `Goal ${index + 1}`,
    value: counts[index],
  }));
};

const buildFounderCategoryData = (founderCategory: Array<{ name: string; value: number }>) => {
  const aggregate = new Map<string, number>([
    ["Alumni", 0],
    ["Faculty", 0],
    ["Student", 0],
    ["Incubatee", 0],
  ]);

  for (const entry of founderCategory) {
    const key = entry.name.toUpperCase();
    if (key === "ALUMNI") aggregate.set("Alumni", (aggregate.get("Alumni") ?? 0) + entry.value);
    if (key === "FACULTY") aggregate.set("Faculty", (aggregate.get("Faculty") ?? 0) + entry.value);
    if (key === "STUDENT") aggregate.set("Student", (aggregate.get("Student") ?? 0) + entry.value);
    if (key === "FOUNDER" || key === "INCUBATEE") {
      aggregate.set("Incubatee", (aggregate.get("Incubatee") ?? 0) + entry.value);
    }
  }

  return Array.from(aggregate.entries()).map(([name, value]) => ({ name, value }));
};

export function ComprehensiveAnalyticsDashboard() {
  const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
  const [growthData, setGrowthData] = useState<GrowthData | null>(null);
  const [fundingData, setFundingData] = useState<FundingData | null>(null);
  const [complianceData, setComplianceData] = useState<ComplianceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isListOpen, setIsListOpen] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [listFilter, setListFilter] = useState<StartupListFilter>("all");
  const [listRows, setListRows] = useState<StartupListRow[]>([]);
  const [hoverFilter, setHoverFilter] = useState<StartupListFilter | null>(null);
  const [hoverRows, setHoverRows] = useState<StartupListRow[]>([]);
  const [hoverLoading, setHoverLoading] = useState(false);
  const [hoverError, setHoverError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  const fetchAllData = useCallback(async () => {
    if (isFetchingRef.current) return;

    isFetchingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const [overviewResponse, growthResponse, fundingResponse, complianceResponse] = await Promise.all([
        fetch("/api/analytics/overview", { credentials: "include" }),
        fetch("/api/analytics/growth", { credentials: "include" }),
        fetch("/api/analytics/funding", { credentials: "include" }),
        fetch("/api/analytics/compliance", { credentials: "include" }),
      ]);

      const responses = [
        ["overview", overviewResponse],
        ["growth", growthResponse],
        ["funding", fundingResponse],
        ["compliance", complianceResponse],
      ] as const;

      if (responses.some(([, response]) => response.status === 401)) {
        setError("Your session has expired. Redirecting to login...");
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
        return;
      }

      if (!overviewResponse.ok || !growthResponse.ok || !fundingResponse.ok || !complianceResponse.ok) {
        const statusText = responses.map(([label, response]) => `${label}:${response.status}`).join(", ");
        throw new Error(`Failed to fetch analytics data (${statusText})`);
      }

      const [overview, growth, funding, compliance] = await Promise.all([
        overviewResponse.json(),
        growthResponse.json(),
        fundingResponse.json(),
        complianceResponse.json(),
      ]);

      setOverviewData(overview);
      setGrowthData(growth);
      setFundingData(funding);
      setComplianceData(compliance);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred while loading analytics data");
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const hasData = overviewData && growthData && fundingData && complianceData;

  const yearlyLinesData = hasData
    ? mergeYearSeries(growthData.yearJoinedDistribution, growthData.yearRegisteredDistribution)
    : [];

  const radarData = hasData
    ? buildPortfolioRadarData(overviewData.portfolioHealthMetrics)
    : [];

  const sdgChartData = hasData ? buildSdgDistribution(overviewData.sdgGoals) : [];
  const founderCategoryChartData = hasData ? buildFounderCategoryData(overviewData.founderCategory) : [];

  const roundStatusCards: ProgressCardItem[] = hasData
    ? [
        {
          label: "College Funded",
          value: fundingData.fundingPercentages.collegeFundedPercent,
          total: fundingData.fundingPercentages.total,
          color: "#0ea5e9",
          filter: "collegeFunded",
        },
        {
          label: "Grant Received",
          value: fundingData.fundingPercentages.grantPercent,
          total: fundingData.fundingPercentages.total,
          color: "#10b981",
          filter: "grant",
        },
        {
          label: "Award Received",
          value: fundingData.fundingPercentages.awardPercent,
          total: fundingData.fundingPercentages.total,
          color: "#f59e0b",
          filter: "award",
        },
        {
          label: "WhatsApp Group",
          value: complianceData.membershipRates.whatsappGroupCount,
          total: complianceData.membershipRates.total,
          color: "#8b5cf6",
          filter: "whatsappGroup",
        },
        {
          label: "DPIIT Registered",
          value: complianceData.membershipRates.dpiitRegisteredCount,
          total: complianceData.membershipRates.total,
          color: "#ef4444",
          filter: "dpiitRegistered",
        },
      ]
    : [];

  const listTitleMap: Record<StartupListFilter, string> = {
    all: "All Startup Records",
    operational: "Operational Startup Records",
    alumni: "Alumni Startup Records",
    incubatorInvested: "Incubator Invested Startup Records",
    womenLed: "Women-led Startup Records",
    capitalDeployed: "Capital Deployed Startup Records",
    collegeFunded: "College Funded Startup Records",
    grant: "Grant Received Startup Records",
    award: "Award Received Startup Records",
    whatsappGroup: "WhatsApp Group Startup Records",
    dpiitRegistered: "DPIIT Registered Startup Records",
  };

  const fetchStartupList = useCallback(async (filter: StartupListFilter) => {
    setListLoading(true);
    setListError(null);

    try {
      const response = await fetch(`/api/analytics/startups-list?filter=${filter}`, {
        credentials: "include",
      });

      if (response.status === 401) {
        setListError("Your session has expired. Redirecting to login...");
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
        return;
      }

      if (!response.ok) {
        throw new Error(`Failed to load startup list (status:${response.status})`);
      }

      const data = await response.json();
      setListRows(data.rows ?? []);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Failed to load startup list");
      setListRows([]);
    } finally {
      setListLoading(false);
    }
  }, []);

  const openListModal = useCallback(
    async (filter: StartupListFilter) => {
      setListFilter(filter);
      setIsListOpen(true);
      await fetchStartupList(filter);
    },
    [fetchStartupList]
  );

  const fetchHoverStartupList = useCallback(async (filter: StartupListFilter) => {
    setHoverLoading(true);
    setHoverError(null);

    try {
      const response = await fetch(`/api/analytics/startups-list?filter=${filter}`, {
        credentials: "include",
      });

      if (response.status === 401) {
        setHoverError("Your session has expired. Redirecting to login...");
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
        return;
      }

      if (!response.ok) {
        throw new Error(`Failed to load startup list (status:${response.status})`);
      }

      const data = await response.json();
      setHoverRows(data.rows ?? []);
    } catch (err) {
      setHoverError(err instanceof Error ? err.message : "Failed to load startup list");
      setHoverRows([]);
    } finally {
      setHoverLoading(false);
    }
  }, []);

  const handleProgressCardClick = useCallback(
    async (filter: StartupListFilter) => {
      if (hoverFilter === filter) {
        setHoverFilter(null);
        setHoverRows([]);
        setHoverError(null);
        setHoverLoading(false);
        return;
      }

      setHoverFilter(filter);
      await fetchHoverStartupList(filter);
    },
    [fetchHoverStartupList, hoverFilter]
  );

  const exportByFilter = async (filter: StartupListFilter, filePrefix: string) => {
    try {
      const response = await fetch(`/api/startups/export?format=excel&filter=${filter}`, {
        credentials: "include",
      });

      if (!response.ok) {
        alert("Export failed. Please try again.");
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${filePrefix}-startup-records.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export failed:", error);
      alert("Export failed. Please try again.");
    }
  };

  const exportListExcel = async () => {
    await exportByFilter(listFilter, listFilter);
  };

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-slate-100 p-2.5 md:p-3">
      <div className="mt-1">
        {hoverFilter && !isListOpen && <div className="fixed inset-0 z-30 bg-black/25" onClick={() => setHoverFilter(null)} />}

        {loading && (
          <DashboardLoadingSkeleton />
        )}

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Error loading data</h3>
                <p className="mt-1 text-sm text-red-700">{error}</p>
                <button
                  onClick={() => fetchAllData()}
                  className="mt-2 text-sm font-medium text-red-600 hover:text-red-500"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {!loading && !error && hasData && (
          <div className="mt-1.5 space-y-3">
            <h1 className="px-1 text-lg font-bold tracking-tight text-slate-900">Startup Analytics Dashboard</h1>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
              <CompactKPICard
                label="Total Startups"
                value={overviewData.kpis.totalStartups}
                accent="bg-sky-500"
                onClick={() => openListModal("all")}
              />
              <CompactKPICard
                label="Operational"
                value={overviewData.kpis.operationalCount}
                accent="bg-emerald-500"
                onClick={() => openListModal("operational")}
              />
              <CompactKPICard
                label="Graduated (Alumni)"
                value={overviewData.kpis.graduatedCount}
                accent="bg-indigo-500"
                onClick={() => openListModal("alumni")}
              />
              <CompactKPICard
                label="Women"
                value={overviewData.kpis.womenLedCount}
                accent="bg-rose-500"
                onClick={() => openListModal("womenLed")}
              />
              <CompactKPICard
                label="Incubator Invested"
                value={overviewData.kpis.incubatorInvestedCount}
                accent="bg-amber-500"
                onClick={() => openListModal("incubatorInvested")}
              />
              <CompactKPICard
                label="Capital Deployed (Lakh)"
                value={formatLakh(overviewData.kpis.totalCapitalDeployedLakh)}
                accent="bg-cyan-500"
                onClick={() => openListModal("capitalDeployed")}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {roundStatusCards.map((item, index) => {
                const isFirst = index === 0;
                const isLast = index === roundStatusCards.length - 1;

                const popupPositionClass = isFirst
                  ? "left-0"
                  : isLast
                    ? "right-0"
                    : "left-1/2 -translate-x-1/2";

                return (
                <div
                  key={item.label}
                  className={`relative cursor-pointer ${hoverFilter === item.filter ? "z-40" : ""}`}
                  onClick={() => handleProgressCardClick(item.filter)}
                >
                  <CircularProgress
                    label={item.label}
                    value={item.value}
                    total={item.total}
                    color={item.color}
                  />

                  {hoverFilter === item.filter && (
                    <div
                      className={`absolute top-full z-50 mt-3 w-[min(320px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl ${popupPositionClass}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between bg-slate-800 px-3 py-2 text-white">
                        <div>
                          <p className="text-xs font-semibold">{item.label}</p>
                          <p className="text-[11px] text-slate-200">{hoverRows.length} companies</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => exportByFilter(item.filter, item.filter)}
                          className="rounded border border-slate-600 px-2 py-1 text-[11px] font-medium hover:bg-slate-700"
                        >
                          Export
                        </button>
                      </div>

                      <div className="max-h-56 overflow-y-auto p-2">
                        {hoverLoading && <p className="p-2 text-xs text-slate-600">Loading companies...</p>}
                        {hoverError && <p className="p-2 text-xs text-red-600">{hoverError}</p>}

                        {!hoverLoading && !hoverError && hoverRows.length === 0 && (
                          <p className="p-2 text-xs text-slate-600">No companies found in this category.</p>
                        )}

                        {!hoverLoading && !hoverError && hoverRows.length > 0 && (
                          <div className="space-y-1">
                            {hoverRows.map((row) => (
                              <div key={row.id} className="rounded border border-slate-100 px-2 py-1.5 hover:bg-slate-50">
                                <p className="truncate text-xs font-semibold text-slate-900">{row.startupName}</p>
                                <p className="truncate text-[11px] text-slate-500">{row.founder}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <ChartCard title="Founder Category">
                <ResponsiveContainer width="100%" height={230}>
                  <PieChart>
                    <Pie
                      data={founderCategoryChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={2}
                    >
                      {founderCategoryChartData.map((entry, index) => (
                        <Cell key={`founder-${entry.name}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={30} wrapperStyle={{ fontSize: "11px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Portfolio Health Metrics (%)">
                <ResponsiveContainer width="100%" height={230}>
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Radar name="Health" dataKey="value" stroke="#10b981" fill="#10b981" fillOpacity={0.45} />
                    <Tooltip formatter={(value) => `${Number(value).toFixed(1)}%`} />
                  </RadarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Investment Pipeline">
                <ResponsiveContainer width="100%" height={230}>
                  <BarChart data={fundingData.investmentPipeline} layout="vertical" margin={{ top: 8, right: 16, left: 20, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis dataKey="stage" type="category" width={150} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                      {fundingData.investmentPipeline.map((entry, index) => (
                        <Cell key={`pipeline-${entry.stage}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <div className="xl:col-span-2">
                <ChartCard title="SDG Goal Distribution">
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={sdgChartData} margin={{ top: 10, right: 12, left: 0, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="goal"
                        interval={0}
                        angle={-55}
                        textAnchor="end"
                        height={95}
                        tick={{ fontSize: 10 }}
                      />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#0284c7" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>
              </div>

              <ChartCard title="Year Survived Distribution">
                <ResponsiveContainer width="100%" height={190}>
                  <BarChart data={growthData.yearsSurvivedDistribution} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#f97316" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            <ChartCard title="Joined Incubation Year vs Registration Year">
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={yearlyLinesData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="year" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={28} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Line
                    type="monotone"
                    dataKey="joined"
                    stroke="#10b981"
                    strokeWidth={1.8}
                    dot={{ r: 2 }}
                    name="Joined Incubation"
                  />
                  <Line
                    type="monotone"
                    dataKey="registered"
                    stroke="#2563eb"
                    strokeWidth={1.8}
                    dot={{ r: 2 }}
                    name="Registration"
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

          </div>
        )}
      </div>

      {isListOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/30 p-4 md:p-8">
          <div className="w-full max-w-5xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-slate-800 px-5 py-3 text-white">
              <div>
                <h3 className="text-lg font-semibold">{listTitleMap[listFilter]}</h3>
                <p className="text-xs text-slate-200">{listRows.length} records</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={exportListExcel}
                  className="rounded-md border border-slate-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
                >
                  Export
                </button>
                <button
                  onClick={() => setIsListOpen(false)}
                  className="rounded-md border border-slate-600 px-2.5 py-1 text-sm font-bold leading-none text-white hover:bg-slate-700"
                  aria-label="Close popup"
                >
                  X
                </button>
              </div>
            </div>

            <div className="max-h-[68vh] overflow-y-auto">
              {listLoading && <p className="p-5 text-sm text-slate-600">Loading startup list...</p>}
              {listError && <p className="p-5 text-sm text-red-600">{listError}</p>}

              {!listLoading && !listError && listRows.length === 0 && (
                <p className="p-5 text-sm text-slate-600">No records found.</p>
              )}

              {!listLoading && !listError && listRows.length > 0 && (
                <div className="divide-y divide-slate-200">
                  {listRows.map((row, index) => (
                    <div key={row.id} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="mt-1 text-xs font-semibold text-slate-400">{String(index + 1).padStart(2, "0")}</span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">{row.startupName}</p>
                          <p className="text-xs text-slate-500">{row.founder}</p>
                        </div>
                      </div>

                      <div className="ml-4 flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-xs font-medium text-slate-700">{row.duration}</p>
                          <p className="text-[11px] text-slate-400">Duration</p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            row.active ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {row.active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function mergeYearSeries(
  joined: Array<{ year: number; count: number }>,
  registered: Array<{ year: number; count: number }>
) {
  const years = new Set<number>();
  joined.forEach((item) => years.add(item.year));
  registered.forEach((item) => years.add(item.year));

  const joinedMap = new Map(joined.map((item) => [item.year, item.count]));
  const registeredMap = new Map(registered.map((item) => [item.year, item.count]));

  return Array.from(years)
    .sort((a, b) => a - b)
    .map((year) => ({
      year,
      joined: joinedMap.get(year) ?? 0,
      registered: registeredMap.get(year) ?? 0,
    }));
}

function buildPortfolioRadarData(metrics: OverviewData["portfolioHealthMetrics"]) {
  const denominator = metrics.total > 0 ? metrics.total : 1;

  return [
    { metric: "Operational", value: (metrics.operational / denominator) * 100 },
    { metric: "Graduated", value: (metrics.graduated / denominator) * 100 },
    { metric: "Women", value: (metrics.womenLed / denominator) * 100 },
    { metric: "Funded", value: (metrics.withFunding / denominator) * 100 },
    { metric: "Grant", value: (metrics.withGrant / denominator) * 100 },
    { metric: "Award", value: (metrics.withAward / denominator) * 100 },
    { metric: "IPR", value: (metrics.withIpr / denominator) * 100 },
    { metric: "1Cr+ Rev", value: (metrics.crossed1CrRevenue / denominator) * 100 },
  ];
}

function CompactKPICard({
  label,
  value,
  accent,
  onClick,
}: {
  label: string;
  value: number | string;
  accent: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-lg border border-slate-200 bg-white p-2.5 text-left shadow-sm transition ${
        onClick ? "cursor-pointer hover:border-slate-300 hover:shadow" : "cursor-default"
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <span className={`h-2.5 w-2.5 rounded-full ${accent}`}></span>
      </div>
      <div className="mt-1 text-xl font-bold text-slate-900 leading-tight">
        {value}
      </div>
    </button>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:p-4">
      <h3 className="mb-2 text-xs font-semibold text-slate-800">{title}</h3>
      {children}
    </div>
  );
}

function CircularProgress({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const percentage = total > 0 ? (value / total) * 100 : 0;
  const circumference = 2 * Math.PI * 44;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm flex flex-col items-center justify-center">
      <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-600">{label}</h4>
      <div className="relative flex items-center justify-center" style={{ width: "120px", height: "120px" }}>
        <svg className="-rotate-90 transform" width="110" height="110" viewBox="0 0 110 110">
          <circle cx="55" cy="55" r="45" stroke="#e5e7eb" strokeWidth="10" fill="none" />
          <circle
            cx="55"
            cy="55"
            r="45"
            stroke={color}
            strokeWidth="10"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute text-center">
          <div className="text-lg font-bold text-slate-900">{percentage.toFixed(1)}%</div>
          <div className="text-[10px] text-slate-500">
            {value}/{total}
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardLoadingSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      <div className="h-6 w-64 rounded bg-slate-200" />

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={`kpi-${index}`} className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm">
            <div className="h-3 w-20 rounded bg-slate-200" />
            <div className="mt-2 h-6 w-16 rounded bg-slate-200" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={`progress-${index}`} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mx-auto h-3 w-24 rounded bg-slate-200" />
            <div className="mx-auto mt-4 h-24 w-24 rounded-full bg-slate-200" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={`chart-top-${index}`} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:p-4">
            <div className="h-3 w-28 rounded bg-slate-200" />
            <div className="mt-3 h-52 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:p-4 xl:col-span-2">
          <div className="h-3 w-36 rounded bg-slate-200" />
          <div className="mt-3 h-56 rounded bg-slate-100" />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:p-4">
          <div className="h-3 w-40 rounded bg-slate-200" />
          <div className="mt-3 h-40 rounded bg-slate-100" />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:p-4">
        <div className="h-3 w-56 rounded bg-slate-200" />
        <div className="mt-3 h-56 rounded bg-slate-100" />
      </div>
    </div>
  );
}
