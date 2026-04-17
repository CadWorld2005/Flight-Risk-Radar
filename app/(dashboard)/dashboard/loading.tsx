export default function DashboardLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Header skeleton */}
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-lg bg-neutral-700" />
        <div className="h-4 w-96 rounded-lg bg-neutral-800" />
      </div>

      {/* Stats skeleton */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-neutral-800 bg-neutral-800/70 p-6">
            <div className="mb-4 h-10 w-10 rounded-xl bg-neutral-800" />
            <div className="h-4 w-24 rounded bg-neutral-700" />
            <div className="mt-2 h-3 w-16 rounded bg-neutral-800" />
          </div>
        ))}
      </div>

      {/* Content skeleton */}
      <div className="rounded-2xl border border-neutral-800 bg-neutral-800/70 p-6">
        <div className="mb-6 h-5 w-32 rounded bg-neutral-700" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="mb-4 flex items-center gap-4">
            <div className="h-9 w-9 rounded-xl bg-neutral-800" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 rounded bg-neutral-700" />
              <div className="h-3 w-48 rounded bg-neutral-800" />
            </div>
            <div className="h-6 w-16 rounded-full bg-neutral-800" />
          </div>
        ))}
      </div>
    </div>
  )
}
