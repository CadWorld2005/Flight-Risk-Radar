import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Live Intelligence – FlightRiskRadar',
  description: 'Real-time flight tracking with risk intelligence overlay.',
}

export default function LiveIntelligenceLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
