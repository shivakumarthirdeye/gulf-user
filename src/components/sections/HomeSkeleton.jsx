export function HomeDataSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading marketplace listings</span>
      <div className="site-container mt-8" aria-hidden="true">
        <div className="gic-skeleton aspect-[68/25] rounded-lg sm:aspect-[1024/213] lg:aspect-[24/5]" />
        <div className="mt-10 space-y-3">
          <div className="gic-skeleton h-4 w-20 rounded" />
          <div className="gic-skeleton h-8 w-48 rounded" />
          <div className="gic-skeleton h-4 w-full max-w-md rounded" />
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="hidden rounded-lg border border-slate-200 bg-white p-3 first:block sm:[&:nth-child(2)]:block md:[&:nth-child(3)]:block lg:block"
            >
              <div className="gic-skeleton aspect-[1.45] rounded-lg" />
              <div className="gic-skeleton mt-4 h-5 w-3/4 rounded" />
              <div className="gic-skeleton mt-3 h-4 w-1/2 rounded" />
              <div className="gic-skeleton mt-3 h-8 w-24 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className="bg-[#f6f8fb] pb-16">
      <div className="site-container" aria-hidden="true">
        <div className="gic-skeleton aspect-video rounded-lg md:aspect-auto md:min-h-[330px] lg:min-h-[420px]" />
        <div className="gic-skeleton mt-2 h-8 w-3/4 rounded-full md:hidden" />
        <div className="gic-skeleton mt-8 h-8 w-44 rounded" />
        <div className="gic-skeleton mt-3 h-4 w-full max-w-md rounded" />
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:gap-7">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="gic-skeleton aspect-[1.3/1] rounded-xl" />
          ))}
        </div>
      </div>
      <HomeDataSkeleton />
    </div>
  );
}
