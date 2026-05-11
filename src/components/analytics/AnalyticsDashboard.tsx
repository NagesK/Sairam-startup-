"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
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
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Totals = {
  totalStartups: number;
  active: number;
  inactive: number;
  graduated: number;
  womenLed: number;
  crossed1Cr: number;
  followOn: number;
  totalInvestmentLakh: number;
  totalExternalInvestmentLakh: number;
  totalIprAssets: number;
};

type YearlyTrendPoint = {
  year: number;
  total: number;
  active: number;
  inactive: number;
  graduated: number;
};

type StatusPoint = {
  name: string;
  value: number;
};

type SectorPoint = {
  sector: string;
  total: number;
  active: number;
};

type FounderPoint = {
  name: string;
  value: number;
};

type MonthlyPoint = {
  month: string;
  total: number;
  active: number;
  inactive: number;
};

type Props = {
  totals: Totals;
  yearlyTrend: YearlyTrendPoint[];
  statusSplit: StatusPoint[];
  sectorComparison: SectorPoint[];
  founderDistribution: FounderPoint[];
  monthlyActivity: Record<string, MonthlyPoint[]>;
  availableYears: number[];
};

const PIE_COLORS = ["#10b981", "#ef4444", "#f59e0b", "#3b82f6", "#8b5cf6"];

const formatLakh = (value: number): string => {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
  });
};

const formatFounderLabel = (value: string): string => {
  return value === "UNKNOWN" ? "Unknown" : value;
};

const cardClass = "rounded-lg border border-gray-200 bg-white px-4 py-3";
const chartCardClass = "rounded-lg border border-gray-200 bg-white p-4";

export function AnalyticsDashboard({
  totals,
  yearlyTrend,
  statusSplit,
  sectorComparison,
  founderDistribution,
  monthlyActivity,
  availableYears,
}: Props) {
  const defaultYear = availableYears.length > 0 ? availableYears[availableYears.length - 1] : new Date().getUTCFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);

  const activeRate = totals.totalStartups > 0 ? Math.round((totals.active / totals.totalStartups) * 100) : 0;
  const monthlyData = monthlyActivity[String(selectedYear)] ?? [];

  const radarData = useMemo(
    () =>
      sectorComparison.map((item) => ({
        sector: item.sector.length > 14 ? `${item.sector.slice(0, 14)}...` : item.sector,
        Active: item.active,
        Total: item.total,
      })),
    [sectorComparison],
  );

  return (
    <div className="h-full overflow-auto bg-gray-100 p-3 md:p-4">
      <div className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Startup Analytics Dashboard</h2>
            <p className="text-xs text-slate-600">Real-time portfolio health, growth, and impact view</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-5 xl:grid-cols-10">
          <div className={cardClass}>
            <p className="text-2xl font-bold text-slate-900">{totals.totalStartups}</p>
            <p className="text-[11px] text-slate-600">Total</p>
          </div>
          <div className={cardClass}>
            <p className="text-2xl font-bold text-emerald-600">{totals.active}</p>
            <p className="text-[11px] text-slate-600">Active</p>
          </div>
          <div className={cardClass}>
            <p className="text-2xl font-bold text-rose-600">{totals.inactive}</p>
            <p className="text-[11px] text-slate-600">Inactive</p>
          </div>
          <div className={cardClass}>
            <p className="text-2xl font-bold text-blue-600">{totals.graduated}</p>
            <p className="text-[11px] text-slate-600">Graduated</p>
          </div>
          <div className={cardClass}>
            <p className="text-2xl font-bold text-amber-600">{activeRate}%</p>
            <p className="text-[11px] text-slate-600">Active Rate</p>
          </div>
          <div className={cardClass}>
            <p className="text-2xl font-bold text-fuchsia-600">{totals.womenLed}</p>
            <p className="text-[11px] text-slate-600">Women-led</p>
          </div>
          <div className={cardClass}>
            <p className="text-2xl font-bold text-indigo-600">{totals.crossed1Cr}</p>
            <p className="text-[11px] text-slate-600">Crossed 1Cr</p>
          </div>
          <div className={cardClass}>
            <p className="text-2xl font-bold text-cyan-700">{totals.followOn}</p>
            <p className="text-[11px] text-slate-600">Follow-on</p>
          </div>
          <div className={cardClass}>
            <p className="text-2xl font-bold text-orange-600">{formatLakh(totals.totalInvestmentLakh)}</p>
            <p className="text-[11px] text-slate-600">Incubator Inv. (L)</p>
          </div>
          <div className={cardClass}>
            <p className="text-2xl font-bold text-violet-700">{totals.totalIprAssets}</p>
            <p className="text-[11px] text-slate-600">Total IPR</p>
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-12">
          <div className={`${chartCardClass} lg:col-span-5`}>
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Yearly Trends</h3>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={yearlyTrend} margin={{ left: 4, right: 8, top: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" />
                  <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Line type="monotone" dataKey="active" stroke="#10b981" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="inactive" stroke="#ef4444" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`${chartCardClass} lg:col-span-3`}>
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Status Split</h3>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip />
                  <Pie data={statusSplit} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>
                    {statusSplit.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`${chartCardClass} lg:col-span-4`}>
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Department Performance (Sector)</h3>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="sector" tick={{ fontSize: 10 }} />
                  <Radar name="Active" dataKey="Active" fill="#10b981" stroke="#10b981" fillOpacity={0.4} />
                  <Radar name="Total" dataKey="Total" fill="#3b82f6" stroke="#3b82f6" fillOpacity={0.25} />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-12">
          <div className={`${chartCardClass} lg:col-span-6`}>
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Yearly Status Distribution</h3>
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearlyTrend} margin={{ left: 4, right: 8, top: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" />
                  <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="active" stackId="a" fill="#10b981" name="Active" />
                  <Bar dataKey="inactive" stackId="a" fill="#ef4444" name="Inactive" />
                  <Bar dataKey="graduated" stackId="a" fill="#f59e0b" name="Graduated" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`${chartCardClass} lg:col-span-6`}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-800">Monthly Activity</h3>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs text-slate-700"
              >
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData} margin={{ left: 4, right: 8, top: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Area type="monotone" dataKey="total" stroke="#3b82f6" fill="#bfdbfe" fillOpacity={0.7} />
                  <Area type="monotone" dataKey="active" stroke="#10b981" fill="#a7f3d0" fillOpacity={0.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-12">
          <div className={`${chartCardClass} lg:col-span-7`}>
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Sector Comparison (Top 8)</h3>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sectorComparison} layout="vertical" margin={{ left: 10, right: 12, top: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="sector" type="category" width={130} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="total" fill="#3b82f6" />
                  <Bar dataKey="active" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`${chartCardClass} lg:col-span-5`}>
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Founder Type Distribution</h3>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip />
                  <Pie data={founderDistribution} dataKey="value" nameKey="name" innerRadius={42} outerRadius={82}>
                    {founderDistribution.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend formatter={(value) => formatFounderLabel(String(value))} wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
            <p className="text-xs font-semibold text-blue-800">External Investment (Lakh)</p>
            <p className="mt-1 text-2xl font-bold text-blue-900">{formatLakh(totals.totalExternalInvestmentLakh)}</p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-xs font-semibold text-emerald-800">Follow-on Conversion</p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">
              {totals.totalStartups > 0 ? `${Math.round((totals.followOn / totals.totalStartups) * 100)}%` : "0%"}
            </p>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-semibold text-amber-800">Growth Milestone Rate</p>
            <p className="mt-1 text-2xl font-bold text-amber-900">
              {totals.totalStartups > 0 ? `${Math.round((totals.crossed1Cr / totals.totalStartups) * 100)}%` : "0%"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
