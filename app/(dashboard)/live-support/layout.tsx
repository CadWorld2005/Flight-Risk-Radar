import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Live Travel Support',
  description: 'AI-powered 24/7 travel assistant for flight disruptions, rebooking, and real-time help.',
}

export default function LiveSupportLayout({ children }: { children: React.ReactNode }) {
  return children
}
