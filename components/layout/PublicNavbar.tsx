'use client'

import Link from 'next/link'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'

interface PublicNavbarProps {
  transparent?: boolean
}

const navLinks = [
  { label: 'Features',  href: '#features'   },
  { label: 'How It Works', href: '#how-it-works' },
]

export function PublicNavbar({ transparent = false }: PublicNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b transition-all duration-300',
        transparent
          ? 'border-transparent bg-transparent'
          : 'border-neutral-800 bg-neutral-900/70 backdrop-blur-md'
      )}
    >
      <nav
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8 lg:h-[4.5rem]"
        aria-label="Global navigation"
      >
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 focus-ring rounded-lg">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 shadow-glow-sm">
            <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </div>
          <span className="text-detail font-bold text-neutral-100 tracking-tight">FlightRiskRadar</span>
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-1 lg:flex" role="navigation">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="rounded-lg px-3.5 py-2 text-detail font-medium text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100 focus-ring"
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Desktop actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link href="/login">
            <Button variant="ghost" size="sm">Log in</Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="primary" size="sm">Get started free</Button>
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          className="flex items-center justify-center rounded-lg p-2 text-neutral-400 hover:bg-neutral-800 lg:hidden focus-ring"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-neutral-800 bg-neutral-900 px-6 pb-6 pt-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-4 py-3 text-sm font-medium text-neutral-300 hover:bg-neutral-800"
              >
                {link.label}
              </a>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-3">
            <Link href="/login" onClick={() => setMobileOpen(false)}>
              <Button variant="secondary" size="md" className="w-full">Log in</Button>
            </Link>
            <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
              <Button variant="primary" size="md" className="w-full">Get started free</Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
