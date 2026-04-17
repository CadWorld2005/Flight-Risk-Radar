'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/Badge'

interface SidebarProps {
  collapsed?: boolean
  onClose?: () => void
}

interface NavSection {
  label: string
  items: NavItem[]
}

interface NavItem {
  label: string
  href: string
  icon: React.ReactNode
  badge?: string
  badgeVariant?: 'brand' | 'success' | 'warning' | 'danger'
}

const navSections: NavSection[] = [
  {
    label: 'Intelligence',
    items: [
      {
        label: 'Dashboard',
        href: '/dashboard',
        icon: (
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" />
          </svg>
        ),
      },
      {
        label: 'Flight Intelligence',
        href: '/flight-intelligence',
        icon: (
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        ),
      },
      {
        label: 'Destination Insights',
        href: '/destination-intelligence',
        badge: 'VR',
        badgeVariant: 'brand',
        icon: (
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        ),
      },
      {
        label: 'Live Intelligence',
        href: '/live-intelligence',
        icon: (
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        ),
        badge: 'Live',
        badgeVariant: 'success',
      },
    ],
  },
  {
    label: 'Support',
    items: [
      {
        label: 'Live Travel Support',
        href: '/live-support',
        icon: (
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        ),
        badge: 'Live',
        badgeVariant: 'success',
      },
      {
        label: 'Emergency Mode',
        href: '/emergency',
        icon: (
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        ),
        badge: 'SOS',
        badgeVariant: 'danger',
      },
    ],
  },
  {
    label: 'History',
    items: [
      {
        label: 'Saved Trips',
        href: '/saved-trips',
        icon: (
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        ),
        badge: '8',
        badgeVariant: 'brand',
      },
    ],
  },
]

export function Sidebar({ collapsed = false, onClose }: SidebarProps) {
  const pathname = usePathname()

  return (
    <aside
      className={cn(
        'flex h-full flex-col',
        collapsed ? 'w-16' : 'w-64'
      )}
      aria-label="Sidebar navigation"
    >
      {/* Logo area */}
      <div className={cn(
        'flex h-16 items-center border-b border-neutral-800 px-4',
        collapsed ? 'justify-center' : 'justify-between'
      )}>
        <Link href="/dashboard" className="flex items-center gap-2.5 focus-ring rounded-lg">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-600 shadow-glow-sm">
            <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </div>
          {!collapsed && (
            <span className="text-detail font-bold text-neutral-100 tracking-tight">FlightRiskRadar</span>
          )}
        </Link>
        {!collapsed && onClose && (
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300 lg:hidden focus-ring"
            aria-label="Close sidebar"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3" aria-label="Dashboard navigation">
        <div className="space-y-6">
          {navSections.map((section) => (
            <div key={section.label}>
              {!collapsed && (
                <p className="mb-2.5 px-3 text-micro font-semibold uppercase tracking-widest text-neutral-500">
                  {section.label}
                </p>
              )}
              <ul className="space-y-0.5" role="list">
                {section.items.map((item) => {
                  const isActive =
                    item.href === '/dashboard'
                      ? pathname === '/dashboard'
                      : pathname.startsWith(item.href)

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={cn(
                          'flex items-center rounded-xl px-3 py-2 text-detail font-medium transition-all duration-150',
                          collapsed ? 'justify-center' : 'gap-3',
                          isActive
                            ? 'bg-neutral-800 text-neutral-100'
                            : 'text-neutral-400 hover:bg-neutral-800/70 hover:text-neutral-200'
                        )}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <span className="flex-shrink-0">{item.icon}</span>
                        {!collapsed && (
                          <>
                            <span className="flex-1 truncate">{item.label}</span>
                            {item.badge && (
                              <Badge variant={item.badgeVariant ?? 'brand'} className="text-[10px]">
                                {item.badge}
                              </Badge>
                            )}
                          </>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* User section */}
      <div className={cn(
        'border-t border-neutral-800 p-3',
        collapsed ? 'flex justify-center' : ''
      )}>
        <div className={cn(
          'flex items-center rounded-xl px-3 py-2 hover:bg-neutral-800 cursor-pointer transition-colors',
          collapsed ? 'justify-center' : 'gap-3'
        )}>
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-xs font-semibold text-indigo-400">
            JD
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-neutral-200">Jane Doe</p>
              <p className="truncate text-xs text-neutral-500">Pro Plan</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
