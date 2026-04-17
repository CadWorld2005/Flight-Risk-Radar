import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: {
    template: '%s | FlightRiskRadar',
    default: 'FlightRiskRadar — AI-Powered Travel Intelligence',
  },
  description:
    'Protect every journey with real-time flight risk analysis, destination insights, and 24/7 AI travel support. The intelligent layer every traveler needs.',
  keywords: ['flight intelligence', 'travel risk', 'AI travel', 'flight delay prediction', 'travel safety'],
  authors: [{ name: 'FlightRiskRadar' }],
  openGraph: {
    title: 'FlightRiskRadar',
    description: 'AI-powered travel intelligence that gives you confidence in every journey.',
    type: 'website',
    url: 'https://flightriskradar.com',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-neutral-950 font-sans antialiased">
        {children}
      </body>
    </html>
  )
}
