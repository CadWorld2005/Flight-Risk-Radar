import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Emergency Mode',
  description: 'One-tap activation coordinates immediate assistance across all emergency channels.',
}

export default function EmergencyLayout({ children }: { children: React.ReactNode }) {
  return children
}
