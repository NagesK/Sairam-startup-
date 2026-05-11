export default function AdminLoading() {
  return (
    <div className="h-full min-h-0 overflow-y-auto bg-slate-50 p-4">
      <div className="animate-pulse space-y-4">
        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <div className="h-7 w-56 rounded bg-gray-200" />

          <div className="mt-4 flex gap-6 border-b border-gray-200 pb-3">
            <div className="h-4 w-28 rounded bg-gray-200" />
            <div className="h-4 w-32 rounded bg-gray-200" />
            <div className="h-4 w-32 rounded bg-gray-200" />
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={`admin-kpi-${index}`} className="rounded border border-gray-200 p-3">
                <div className="h-6 w-16 rounded bg-gray-200" />
                <div className="mt-2 h-3 w-24 rounded bg-gray-200" />
              </div>
            ))}
          </div>

          <div className="mt-4 overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-200 bg-slate-50 px-3 py-2">
              <div className="h-3 w-36 rounded bg-gray-200" />
              <div className="h-3 w-24 rounded bg-gray-200" />
            </div>

            <div className="overflow-x-auto px-3 py-3">
              <div className="min-w-[1200px] space-y-2">
                <div className="grid grid-cols-8 gap-3">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={`head-${i}`} className="h-3 w-24 rounded bg-gray-200" />
                  ))}
                </div>

                {Array.from({ length: 10 }).map((_, row) => (
                  <div key={`row-${row}`} className="grid grid-cols-8 gap-3">
                    {Array.from({ length: 8 }).map((__, col) => (
                      <div key={`cell-${row}-${col}`} className="h-3 rounded bg-gray-100" />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
