import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '404 — Page Not Found',
}

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 px-6 text-center">
      {/* Logo */}
      <Link href="/" className="mb-12 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 shadow-glow-sm">
          <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </div>
        <span className="text-base font-bold text-neutral-100">FlightRiskRadar</span>
      </Link>

      <div className="mx-auto max-w-md">
        <p className="mb-3 text-detail font-semibold uppercase tracking-widest text-indigo-400">
          404 Error
        </p>
        <h1 className="text-display-sm font-bold tracking-tight text-neutral-100">
          Page not found
        </h1>
        <p className="mt-5 text-body-lg leading-relaxed text-neutral-400">
          Sorry, we couldn&apos;t find the page you&apos;re looking for. It might have been moved or no longer exists.
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <Link
            href="/"
            className="btn-primary inline-flex items-center gap-2 px-6 py-3"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Go home
          </Link>
          <Link
            href="/dashboard"
            className="btn-secondary inline-flex items-center gap-2 px-6 py-3"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
