import { SectionContainer, SectionHeading } from '@/components/ui/SectionContainer'

interface Feature {
  title: string
  description: string
  icon: React.ReactNode
  tag: string
}

const features: Feature[] = [
  {
    tag: 'Flight Intelligence',
    title: 'Real-time flight risk scores',
    description:
      'Get an AI-generated risk score for any flight, factoring in historical delay data, live weather, ATC congestion, and airline reliability.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
      </svg>
    ),
  },
  {
    tag: 'Destination Insights',
    title: 'Know before you land',
    description:
      'Entry requirements, visa status, health advisories, local weather, and safety ratings — all surfaced automatically for your destination.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    tag: 'Live Support',
    title: 'AI travel agent, always on',
    description:
      'Chat with our AI travel assistant 24/7 for rebooking advice, local emergency contacts, and real-time disruption alerts.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    ),
  },
  {
    tag: 'Emergency Mode',
    title: 'SOS when it matters most',
    description:
      'One-tap emergency mode sends your location and itinerary to trusted contacts, local embassies, and emergency services.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
  },
  {
    tag: 'Predictive Analytics',
    title: 'Predict disruptions before they happen',
    description:
      'Machine learning models trained on 5 years of flight data detect patterns that precede delays, so you can act hours in advance.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    tag: 'Smart Alternatives',
    title: 'Always have a Plan B',
    description:
      'When risk is high, FlightRiskRadar automatically surfaces alternative flights, hotels, and transfer options — ready to book instantly.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      </svg>
    ),
  },
]

export function Features() {
  return (
    <SectionContainer
      id="features"
      className="bg-neutral-900/50"
    >
      <SectionHeading
        eyebrow="Product features"
        title="Everything you need to travel confidently"
        description="Six core capabilities that put real-time intelligence in your hands, from takeoff to landing."
      />

      <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="group flex flex-col rounded-2xl border border-neutral-800 bg-neutral-800/70 p-7 transition-all duration-300 hover:shadow-card hover:-translate-y-0.5 hover:border-neutral-700"
          >
            {/* Icon */}
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 transition-colors duration-200 group-hover:bg-indigo-500/25">
              {feature.icon}
            </div>

            {/* Tag */}
            <p className="mb-2 text-micro font-semibold uppercase tracking-widest text-indigo-400">
              {feature.tag}
            </p>

            {/* Title */}
            <dt className="mb-2 text-title font-semibold text-neutral-100">
              {feature.title}
            </dt>

            {/* Description */}
            <dd className="text-body leading-relaxed text-neutral-400">
              {feature.description}
            </dd>
          </div>
        ))}
      </dl>
    </SectionContainer>
  )
}
