import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Flight Intelligence',
  description: 'Analyze any flight for real-time risk, delay probability, and AI-powered recommendations.',
}

export default function FlightIntelligenceLayout({ children }: { children: React.ReactNode }) {
  return children
}
