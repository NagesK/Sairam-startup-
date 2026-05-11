"use client";

import { useEffect, useState } from "react";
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

// SDG Goals mapping with numbers and names
const SDG_GOALS_MAP: Record<number, string> = {
  1: "No Poverty",
  2: "Zero Hunger",
  3: "Good Health and Well-being",
  4: "Quality Education",
  5: "Gender Equality",
  6: "Clean Water and Sanitation",
  7: "Affordable and Clean Energy",
  8: "Decent Work and Economic Growth",
  9: "Industry, Innovation and Infrastructure",
  10: "Reduced Inequalities",
  11: "Sustainable Cities and Communities",
  12: "Responsible Consumption and Production",
  13: "Climate Action",
  14: "Life Below Water",
  15: "Life on Land",
  16: "Peace, Justice and Strong Institutions",
  17: "Partnerships for the Goals",
};

// SDG Colors (matching official UN colors)
const SDG_COLORS: Record<number, string> = {
  1: "#E5243B", 2: "#DDA63A", 3: "#4C9F38", 4: "#C5192D",
  5: "#FF3A21", 6: "#26BDE2", 7: "#FCC30B", 8: "#A21942",
  9: "#FD6925", 10: "#DD1367", 11: "#FD9D24", 12: "#BF8B2E",
  13: "#3F7E44", 14: "#0A97D9", 15: "#56C02B", 16: "#00689D",
  17: "#19486A",
};

type DashboardData = {
  kpis: {
    totalStartups: number;
    operationalCount: number;
    graduatedCount: number;
    womenLedCount: number;
    incubatorInvestedCount: number;
    totalCapitalDeployedLakh: number;
  };
  founderCategory: Array<{ name: string; value: number }>;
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
  sdgGoals: Array<{ name: string; value: number }>;
  investmentPipeline: Array<{ stage: string; count: number }>;
  yearsSurvivedDistribution: Array<{ bucket: string; count: number }>;
  yearJoinedDistribution: Array<{ year: number; count: number }>;
  yearRegisteredDistribution: Array<{ year: number; count: number }>;
  fundingPercentages: {
    collegeFundedPercent: number;
    grantPercent: number;
    awardPercent: number;
    total: number;
  };
  membershipRates: {
    whatsappGroupCount: number;
    investmentAgreementCount: number;
    dpiitRegisteredCount: number;
    total: number;
  };
};

const DONUT_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16"];

const formatLakh = (value: number): string => {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
};

export function ComprehensiveAnalyticsDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAllData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch all data in parallel
      const [overviewRes, growthRes, fundingRes, complianceRes] = await Promise.all([
        fetch("/api/analytics/overview", { credentials: "include" }),
        fetch("/api/analytics/growth", { credentials: "include" }),
        fetch("/api/analytics/funding", { credentials: "include" }),
        fetch("/api/analytics/compliance", { credentials: "include" }),
      ]);

      if (!overviewRes.ok || !growthRes.ok || !fundingRes.ok || !complianceRes.ok) {
        throw new Error("Failed to fetch analytics data");
      }

      const [overviewData, growthData, fundingData, complianceData] = await Promise.all([
        overviewRes.json(),
        growthRes.json(),
        fundingRes.json(),
        complianceRes.json(),
      ]);

      // Combine all data
      const combinedData: DashboardData = {
        kpis: overviewData.kpis,
        founderCategory: overviewData.founderCategory,
        portfolioHealthMetrics: overviewData.portfolioHealthMetrics,
        sdgGoals: overviewData.sdgGoals,
        investmentPipeline: fundingData.investmentPipeline,
        yearsSurvivedDistribution: growthData.yearsSurvivedDistribution,
        yearJoinedDistribution: growthData.yearJoinedDistribution,
        yearRegisteredDistribution: growthData.yearRegisteredDistribution,
        fundingPercentages: fundingData.fundingPercentages,
        membershipRates: complianceData.membershipRates,
      };

      setData(combinedData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-4 text-sm text-gray-600">Loading Analytics Dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="rounded-lg bg-red-50 border border-red-200 p-6 max-w-md">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-6 w-6 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error loading dashboard</h3>
              <p className="mt-2 text-sm text-red-700">{error}</p>
              <button
                onClick={fetchAllData}
                className="mt-3 text-sm font-medium text-red-600 hover:text-red-500"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="h-full overflow-auto bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Analytics Dashboard</h1>
            <p className="text-sm text-slate-600 mt-1">Real-time insights and comprehensive analytics</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6 space-y-6">
        {/* KPI Cards Section */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <CompactKPICard
            label="Total Startups"
            value={data.kpis.totalStartups}
            icon="📊"
            color="bg-blue-500"
          />
          <CompactKPICard
            label="Operational"
            value={data.kpis.operationalCount}
            icon="✅"
            color="bg-emerald-500"
          />
          <CompactKPICard
            label="Graduated (Alumni)"
            value={data.kpis.graduatedCount}
            icon="🎓"
            color="bg-purple-500"
          />
          <CompactKPICard
            label="Women Led"
            value={data.kpis.womenLedCount}
            icon="👩‍💼"
            color="bg-pink-500"
          />
          <CompactKPICard
            label="Incubator Invested"
            value={data.kpis.incubatorInvestedCount}
            icon="💼"
            color="bg-amber-500"
          />
          <CompactKPICard
            label="Capital Deployed"
            value={`₹${formatLakh(data.kpis.totalCapitalDeployedLakh)}L`}
            icon="💰"
            color="bg-cyan-500"
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Founder Category Donut Chart */}
          <ChartCard title="Founder Category Distribution">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.founderCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  fill="#8884d8"
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`}
                >
                  {data.founderCategory.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={DONUT_COLORS[index % DONUT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Portfolio Health Metrics Radar Chart */}
          <ChartCard title="Portfolio Health Metrics">
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart
                data={[
                  { metric: "Operational", value: (data.portfolioHealthMetrics.operational / data.portfolioHealthMetrics.total) * 100 },
                  { metric: "Graduated", value: (data.portfolioHealthMetrics.graduated / data.portfolioHealthMetrics.total) * 100 },
                  { metric: "Women-Led", value: (data.portfolioHealthMetrics.womenLed / data.portfolioHealthMetrics.total) * 100 },
                  { metric: "Funding", value: (data.portfolioHealthMetrics.withFunding / data.portfolioHealthMetrics.total) * 100 },
                  { metric: "Grant", value: (data.portfolioHealthMetrics.withGrant / data.portfolioHealthMetrics.total) * 100 },
                  { metric: "Award", value: (data.portfolioHealthMetrics.withAward / data.portfolioHealthMetrics.total) * 100 },
                  { metric: "IPR", value: (data.portfolioHealthMetrics.withIpr / data.portfolioHealthMetrics.total) * 100 },
                  { metric: "₹1Cr Rev", value: (data.portfolioHealthMetrics.crossed1CrRevenue / data.portfolioHealthMetrics.total) * 100 },
                ]}
              >
                <PolarGrid />
                <PolarAngleAxis dataKey="metric" />
                <PolarRadiusAxis angle={90} domain={[0, 100]} />
                <Radar name="Portfolio" dataKey="value" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
                <Tooltip formatter={(value) => `${Number(value).toFixed(1)}%`} />
              </RadarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* SDG Goal Distribution - Full Width Bar Chart */}
        <ChartCard title="SDG Goal Distribution">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={prepareSDGData(data.sdgGoals)}
              margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="label" 
                angle={-45} 
                textAnchor="end" 
                height={100}
                interval={0}
                tick={{ fontSize: 11 }}
              />
              <YAxis label={{ value: 'Number of Startups', angle: -90, position: 'insideLeft' }} />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {prepareSDGData(data.sdgGoals).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Investment Pipeline and Year Survived */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Investment Pipeline Funnel */}
          <ChartCard title="Investment Pipeline Funnel">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.investmentPipeline} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="stage" type="category" width={120} />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Year Survived Distribution */}
          <ChartCard title="Years Survived Distribution">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.yearsSurvivedDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="bucket" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Multi-line Chart: Joined Incubation Year vs Year of Registration */}
        <ChartCard title="Joined Incubation Year vs Year of Registration">
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={prepareYearComparisonData(data.yearJoinedDistribution, data.yearRegisteredDistribution)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="joined" stroke="#3b82f6" strokeWidth={2} name="Joined Incubation" />
              <Line type="monotone" dataKey="registered" stroke="#10b981" strokeWidth={2} name="Year of Registration" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Round Loading Status Charts */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          <CircularStatusCard
            label="College Funded"
            value={data.fundingPercentages.collegeFundedPercent}
            total={data.fundingPercentages.total}
            color="#f59e0b"
          />
          <CircularStatusCard
            label="Grant Received"
            value={data.fundingPercentages.grantPercent}
            total={data.fundingPercentages.total}
            color="#10b981"
          />
          <CircularStatusCard
            label="Award Received"
            value={data.fundingPercentages.awardPercent}
            total={data.fundingPercentages.total}
            color="#8b5cf6"
          />
          <CircularStatusCard
            label="WhatsApp Group"
            value={data.membershipRates.whatsappGroupCount}
            total={data.membershipRates.total}
            color="#06b6d4"
          />
          <CircularStatusCard
            label="DPIIT Registered"
            value={data.membershipRates.dpiitRegisteredCount}
            total={data.membershipRates.total}
            color="#ef4444"
          />
        </div>
      </div>
    </div>
  );
}

// Helper function to prepare SDG data with numbers
function prepareSDGData(sdgGoals: Array<{ name: string; value: number }>) {
  return sdgGoals.map((goal) => {
    // Extract SDG number from name (assuming format like "SDG 1" or just number)
    const match = goal.name.match(/\d+/);
    const sdgNumber = match ? parseInt(match[0]) : null;
    const sdgName = sdgNumber && SDG_GOALS_MAP[sdgNumber] 
      ? `${sdgNumber}. ${SDG_GOALS_MAP[sdgNumber]}` 
      : goal.name;
    
    return {
      label: sdgName,
      value: goal.value,
      color: sdgNumber ? SDG_COLORS[sdgNumber] : "#6b7280",
    };
  });
}

// Helper function to prepare year comparison data
function prepareYearComparisonData(
  joinedData: Array<{ year: number; count: number }>,
  registeredData: Array<{ year: number; count: number }>
) {
  const allYears = new Set([
    ...joinedData.map(d => d.year),
    ...registeredData.map(d => d.year)
  ]);

  const joinedMap = new Map(joinedData.map(d => [d.year, d.count]));
  const registeredMap = new Map(registeredData.map(d => [d.year, d.count]));

  return Array.from(allYears)
    .sort()
    .map(year => ({
      year,
      joined: joinedMap.get(year) || 0,
      registered: registeredMap.get(year) || 0,
    }));
}

// Compact KPI Card Component
function CompactKPICard({ 
  label, 
  value, 
  icon, 
  color 
}: { 
  label: string; 
  value: number | string; 
  icon: string; 
  color: string;
}) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <div className={`${color} text-white text-lg w-8 h-8 rounded flex items-center justify-center`}>
          {icon}
        </div>
      </div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-600 mt-1">{label}</div>
    </div>
  );
}

// Chart Card Component
function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow">
      <h3 className="text-base font-semibold text-slate-900 mb-4">{title}</h3>
      {children}
    </div>
  );
}

// Circular Status Card Component
function CircularStatusCard({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  const percentage = total > 0 ? (value / total) * 100 : 0;
  const circumference = 2 * Math.PI * 40;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex flex-col items-center">
        <div className="relative w-24 h-24">
          <svg className="transform -rotate-90 w-24 h-24">
            <circle
              cx="48"
              cy="48"
              r="40"
              stroke="#e5e7eb"
              strokeWidth="8"
              fill="none"
            />
            <circle
              cx="48"
              cy="48"
              r="40"
              stroke={color}
              strokeWidth="8"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-lg font-bold text-slate-900">{percentage.toFixed(0)}%</span>
          </div>
        </div>
        <div className="mt-3 text-center">
          <div className="text-sm font-medium text-slate-900">{label}</div>
          <div className="text-xs text-slate-600 mt-1">
            {value} / {total}
          </div>
        </div>
      </div>
    </div>
  );
}
