export default function SearchPageSkeleton({ pending = false }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading search results"
      data-search-results
      data-search-skeleton
      data-pending-search={pending ? "" : undefined}
      className="bg-[#f5f7fb]"
    >
      <div aria-hidden="true" className="site-container grid gap-5 py-4 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)]">
        <div className="hidden self-start rounded-xl border border-[#e5ebf3] bg-white p-4 lg:block">
          <div className="mb-5 h-4 w-20 rounded bg-slate-200/80" />
          {Array.from({ length: 7 }, (_, index) => (
            <div key={index} className="my-3 h-8 rounded bg-slate-100" />
          ))}
        </div>
        <div className="min-w-0 motion-safe:animate-pulse">
          <div className="mb-3 h-3 w-28 rounded bg-slate-200/80" />
          <div className="mb-3 h-5 w-44 rounded bg-slate-200/80" />
          <div className="h-11 rounded-xl border border-[#e1e8f2] bg-white" />
          <div className="mt-3 aspect-[408/130] rounded-xl bg-slate-200/70 sm:aspect-[1024/180] lg:aspect-[1440/250]" />
          <div className="mt-4 h-4 w-32 rounded bg-slate-200/80" />
          <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="overflow-hidden rounded-xl border border-[#e6ebf3] bg-white">
                <div className="aspect-[4/3] bg-slate-200/70" />
                <div className="space-y-3 p-3">
                  <div className="h-4 w-3/4 rounded bg-slate-200/80" />
                  <div className="h-3 w-1/2 rounded bg-slate-100" />
                  <div className="h-8 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
