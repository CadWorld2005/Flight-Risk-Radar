import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Destination Intelligence',
  description: 'Live advisories, entry requirements, weather, and disruption scores for every destination.',
}

export default function DestinationIntelligenceLayout({ children }: { children: React.ReactNode }) {
  return children
}
