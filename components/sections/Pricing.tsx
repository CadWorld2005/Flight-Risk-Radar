import Link from 'next/link'
import { SectionContainer, SectionHeading } from '@/components/ui/SectionContainer'
import { Badge } from '@/components/ui/Badge'
import type { PricingPlan } from '@/types'

const plans: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    period: 'month',
    description: 'Perfect for occasional travelers who want a taste of AI-powered flight intelligence.',
    highlight: false,
    cta: 'Get started free',
    features: [
      '10 flight risk checks per month',
      'Basic destination insights',
      'Email disruption alerts',
      'Community support',
      '48-hour data freshness',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 19,
    period: 'month',
    description: 'For frequent flyers who need real-time intelligence and 24/7 AI support on every trip.',
    highlight: true,
    cta: 'Start Pro — free 14 days',
    features: [
      'Unlimited flight risk checks',
      'Real-time destination intelligence',
      'Instant SMS + push alerts',
      '24/7 AI travel assistant',
      'Emergency mode (SOS)',
      'Smart alternative suggestions',
      'Priority email support',
      'Live data updates',
    ],
  },
]

function CheckIcon() {
  return (
    <svg className="h-4 w-4 flex-shrink-0 text-indigo-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
        clipRule="evenodd"
      />
    </svg>
  )
}

export function Pricing() {
  return (
    <SectionContainer id="pricing" className="bg-neutral-900/50">
      <SectionHeading
        eyebrow="Simple pricing"
        title="Start free, upgrade when you need it"
        description="No hidden fees. No annual lock-in. Cancel anytime."
      />

      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-5 lg:grid-cols-2">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`relative flex flex-col rounded-2xl p-8 lg:p-10 transition-all duration-300 ${
              plan.highlight
                ? 'bg-gradient-to-b from-indigo-950/80 to-neutral-900 text-white shadow-glow ring-1 ring-indigo-500/30'
                : 'border border-neutral-800 bg-neutral-800/70 hover:shadow-card hover:border-neutral-700'
            }`}
          >
            {plan.highlight && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <Badge variant="brand" className="px-3 py-1 text-xs font-semibold shadow-sm">
                  Most popular
                </Badge>
              </div>
            )}

            {/* Plan header */}
            <div className="mb-6">
              <h3
                className={`text-title font-semibold ${
                  plan.highlight ? 'text-white' : 'text-neutral-100'
                }`}
              >
                {plan.name}
              </h3>
              <div className="mt-3 flex items-baseline gap-1">
                {plan.price === 0 ? (
                  <span className={`text-4xl font-extrabold ${plan.highlight ? 'text-white' : 'text-neutral-100'}`}>
                    Free
                  </span>
                ) : (
                  <>
                    <span className={`text-4xl font-extrabold ${plan.highlight ? 'text-white' : 'text-neutral-100'}`}>
                      ${plan.price}
                    </span>
                    <span className={`text-sm font-medium ${plan.highlight ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      / month
                    </span>
                  </>
                )}
              </div>
              <p className={`mt-3 text-body leading-relaxed ${plan.highlight ? 'text-neutral-400' : 'text-neutral-500'}`}>
                {plan.description}
              </p>
            </div>

            {/* Features */}
            <ul className="mb-8 flex-1 space-y-3" role="list">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3">
                  <CheckIcon />
                  <span className={`text-body ${plan.highlight ? 'text-neutral-300' : 'text-neutral-400'}`}>
                    {feature}
                  </span>
                </li>
              ))}
            </ul>

            {/* CTA */}
            <Link
              href="/signup"
              className={`inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-medium transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                plan.highlight
                  ? 'bg-indigo-600 text-white hover:bg-indigo-500 hover:shadow-glow focus-visible:ring-indigo-500 focus-visible:ring-offset-neutral-950'
                  : 'border border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700 hover:border-neutral-600 focus-visible:ring-indigo-500 focus-visible:ring-offset-neutral-950'
              }`}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>

      <p className="mt-10 text-center text-sm text-neutral-500">
        Need a team plan or custom integration?{' '}
        <a href="mailto:team@flightriskradar.com" className="font-medium text-indigo-400 hover:text-indigo-300 underline underline-offset-2">
          Contact us
        </a>
      </p>
    </SectionContainer>
  )
}
