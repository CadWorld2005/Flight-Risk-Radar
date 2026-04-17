'use client'

import { useState } from 'react'
import { Sidebar } from './Sidebar'
import { cn } from '@/lib/utils'
import { VoiceCompanion } from '@/components/voice/VoiceCompanion'

interface DashboardTopbarProps {
  onMenuClick: () => void
  title?: string
}

function DashboardTopbar({ onMenuClick, title }: DashboardTopbarProps) {
  return (
    <header className="flex h-16 items-center gap-4 border-b border-neutral-800 bg-neutral-900/70 backdrop-blur-md px-6">
      {/* Mobile menu toggle */}
      <button
        onClick={onMenuClick}
        className="flex items-center justify-center rounded-xl p-2 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 lg:hidden focus-ring"
        aria-label="Open navigation"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {title && (
        <h1 className="text-sm font-semibold text-neutral-100 lg:hidden">{title}</h1>
      )}

      <div className="flex flex-1 items-center justify-end gap-3">
        {/* Search */}
        <div className="hidden items-center gap-2 rounded-xl border border-neutral-700 bg-neutral-800/60 px-3.5 py-2 sm:flex">
          <svg className="h-4 w-4 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="search"
            placeholder="Search flights, destinations…"
            className="w-48 bg-transparent text-sm text-neutral-300 placeholder:text-neutral-500 focus:outline-none lg:w-64"
            aria-label="Search"
          />
          <kbd className="hidden rounded border border-neutral-700 px-1.5 py-0.5 text-[10px] font-medium text-neutral-500 sm:block">
            ⌘K
          </kbd>
        </div>

        {/* Notifications */}
        <button
          className="relative flex h-9 w-9 items-center justify-center rounded-xl text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 focus-ring"
          aria-label="Notifications"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo-500 ring-2 ring-neutral-900" aria-hidden="true" />
        </button>

        {/* Avatar */}
        <button
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-xs font-semibold text-indigo-400 hover:bg-indigo-500/25 transition-colors focus-ring"
          aria-label="User menu"
        >
          JD
        </button>
      </div>
    </header>
  )
}

interface DashboardLayoutProps {
  children: React.ReactNode
  pageTitle?: string
}

export function DashboardLayoutClient({ children, pageTitle }: DashboardLayoutProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-950">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:flex-shrink-0">
        <div className="flex w-64 flex-col border-r border-neutral-800 bg-neutral-900">
          <Sidebar />
        </div>
      </div>

      {/* Mobile sidebar overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
          />
          {/* Panel */}
          <div className="fixed inset-y-0 left-0 z-50 w-64 border-r border-neutral-800 bg-neutral-900 shadow-float">
            <Sidebar onClose={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <DashboardTopbar
          onMenuClick={() => setMobileSidebarOpen(true)}
          title={pageTitle}
        />

        <main
          className="flex-1 overflow-y-auto"
          id="main-content"
          tabIndex={-1}
        >
          <div className="mx-auto max-w-7xl px-6 py-10 lg:px-8">
            {children}
          </div>
        </main>
      </div>

      {/* AI Chat Interface Removed from here, moved to main dashboard */}

      {/* Voice Companion — global floating widget */}
      <VoiceCompanion />
    </div>
  )
}
