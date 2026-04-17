export default function FlightIntelligenceLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-lg bg-neutral-700" />
        <div className="h-4 w-80 rounded-lg bg-neutral-800" />
      </div>

      {/* Form skeleton */}
      <div className="rounded-2xl border border-neutral-800 bg-neutral-800/70 p-6">
        <div className="mb-4 h-5 w-32 rounded bg-neutral-700" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-3.5 w-20 rounded bg-neutral-800" />
              <div className="h-10 rounded-xl bg-neutral-800" />
            </div>
          ))}
        </div>
      </div>

      {/* Results skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-800/70 p-8">
          <div className="h-40 w-40 rounded-full bg-neutral-800" />
        </div>
        <div className="space-y-4 lg:col-span-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-neutral-800 bg-neutral-800/70 p-4">
              <div className="flex items-start gap-4">
                <div className="h-10 w-10 rounded-xl bg-neutral-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-24 rounded bg-neutral-700" />
                  <div className="h-3 w-full rounded bg-neutral-800" />
                  <div className="mt-2 h-1.5 w-full rounded-full bg-neutral-800" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
