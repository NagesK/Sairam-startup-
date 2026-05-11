export default function StartupsLoading() {
  return (
    <div className="h-full flex flex-col">
      <div className="px-6 pt-3 pb-2 animate-pulse">
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={`kpi-${index}`} className="bg-white border border-gray-200 rounded-md p-2">
              <div className="h-6 w-14 rounded bg-gray-200" />
              <div className="mt-1 h-2.5 w-20 rounded bg-gray-200" />
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 px-6 pb-6 overflow-hidden animate-pulse">
        <div className="h-full flex flex-col bg-white border border-gray-200 rounded-md overflow-hidden">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-gray-200 bg-gray-50">
            <div className="h-3 w-40 rounded bg-gray-200" />
            <div className="flex items-center gap-2">
              <div className="h-6 w-52 rounded bg-gray-200" />
              <div className="h-6 w-20 rounded bg-gray-200" />
            </div>
          </div>

          <div className="grid grid-cols-8 gap-0 border-b border-gray-200 bg-slate-50 px-3 py-2">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={`head-${index}`} className="h-3 w-20 rounded bg-gray-200" />
            ))}
          </div>

          <div className="flex-1 overflow-hidden px-3 py-2 space-y-2">
            {Array.from({ length: 14 }).map((_, rowIndex) => (
              <div key={`row-${rowIndex}`} className="grid grid-cols-8 gap-3">
                <div className="h-3 w-6 rounded bg-gray-200" />
                <div className="h-3 w-24 rounded bg-gray-200" />
                <div className="h-3 w-20 rounded bg-gray-200" />
                <div className="h-3 w-16 rounded bg-gray-200" />
                <div className="h-3 w-20 rounded bg-gray-200" />
                <div className="h-3 w-20 rounded bg-gray-200" />
                <div className="h-3 w-24 rounded bg-gray-200" />
                <div className="h-3 w-20 rounded bg-gray-200" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
