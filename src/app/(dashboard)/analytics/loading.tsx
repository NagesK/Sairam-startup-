export default function AnalyticsLoading() {
  return (
    <div className="h-full min-h-0 overflow-y-auto bg-slate-100 p-2.5 md:p-3">
      <div className="mt-1 animate-pulse space-y-3">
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
    </div>
  );
}
