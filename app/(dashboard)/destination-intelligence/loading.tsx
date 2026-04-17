export default function DestinationLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-lg bg-neutral-700" />
        <div className="h-4 w-80 rounded-lg bg-neutral-800" />
      </div>

      {/* Search skeleton */}
      <div className="h-10 w-80 rounded-xl bg-neutral-800" />

      {/* Content skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-neutral-800 bg-neutral-800/70 p-4">
              <div className="flex items-center gap-4">
                <div className="h-8 w-8 rounded-lg bg-neutral-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-24 rounded bg-neutral-700" />
                  <div className="h-3 w-16 rounded bg-neutral-800" />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-800/70 p-6">
            <div className="h-6 w-40 rounded bg-neutral-700" />
            <div className="mt-2 h-4 w-56 rounded bg-neutral-800" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-neutral-800 bg-neutral-800/70 p-6">
              <div className="h-10 w-20 rounded bg-neutral-700" />
              <div className="mt-2 h-3 w-32 rounded bg-neutral-800" />
            </div>
            <div className="rounded-2xl border border-neutral-800 bg-neutral-800/70 p-6">
              <div className="h-10 w-20 rounded bg-neutral-700" />
              <div className="mt-2 h-3 w-32 rounded bg-neutral-800" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
