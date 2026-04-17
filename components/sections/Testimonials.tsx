import { SectionContainer, SectionHeading } from '@/components/ui/SectionContainer'

const testimonials = [
  {
    quote:
      'FlightRiskRadar warned me about a 3-hour delay on my Emirates flight — two hours before the airline even notified me. I rebooked in time to make my connection.',
    name: 'Priya Mehta',
    title: 'Frequent Flyer · 48 trips/year',
    avatar: 'PM',
    avatarColor: 'bg-indigo-500/15 text-indigo-400',
  },
  {
    quote:
      'The emergency mode saved us during the Istanbul weather crisis. Got hotel vouchers and alternative routing before most passengers even realized what was happening.',
    name: 'Marcus Chen',
    title: 'Travel Manager · GlobalTech Ltd',
    avatar: 'MC',
    avatarColor: 'bg-violet-500/15 text-violet-400',
  },
  {
    quote:
      'I used to just cross my fingers before every flight. Now I check FlightRiskRadar first — it\'s like having a personal operations center. The risk scores are incredibly accurate.',
    name: 'Sarah Williams',
    title: 'Digital Nomad · 23 countries',
    avatar: 'SW',
    avatarColor: 'bg-emerald-500/15 text-emerald-400',
  },
]

export function Testimonials() {
  return (
    <SectionContainer id="testimonials" className="bg-neutral-900/50">
      <SectionHeading
        eyebrow="What travelers say"
        title="Trusted by thousands of smart travelers"
        description="From frequent flyers to corporate travel managers, FlightRiskRadar delivers peace of mind."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {testimonials.map((item) => (
          <figure
            key={item.name}
            className="relative flex flex-col rounded-2xl border border-neutral-800 bg-neutral-800/70 p-8 lg:p-10 transition-all duration-300 hover:shadow-card hover:border-neutral-700"
          >
            {/* Quote mark */}
            <svg
              className="mb-4 h-8 w-8 text-indigo-500/30"
              fill="currentColor"
              viewBox="0 0 32 32"
              aria-hidden="true"
            >
              <path d="M9.352 4C4.456 7.456 1 13.12 1 19.36c0 5.088 3.072 8.064 6.624 8.064 3.36 0 5.856-2.688 5.856-5.856 0-3.168-2.208-5.472-5.088-5.472-.576 0-1.344.096-1.536.192.48-3.264 3.552-7.104 6.624-9.024L9.352 4zm16.512 0c-4.8 3.456-8.256 9.12-8.256 15.36 0 5.088 3.072 8.064 6.624 8.064 3.264 0 5.856-2.688 5.856-5.856 0-3.168-2.304-5.472-5.184-5.472-.576 0-1.248.096-1.44.192.48-3.264 3.456-7.104 6.528-9.024L25.864 4z" />
            </svg>

            {/* Quote text */}
            <blockquote className="flex-1">
              <p className="text-body leading-relaxed text-neutral-300">
                &ldquo;{item.quote}&rdquo;
              </p>
            </blockquote>

            {/* Author */}
            <figcaption className="mt-6 flex items-center gap-3 border-t border-neutral-700/50 pt-6">
              <div className={`flex h-10 w-10 items-center justify-center rounded-full text-detail font-semibold ${item.avatarColor}`}>
                {item.avatar}
              </div>
              <div>
                <p className="text-detail font-semibold text-neutral-200">{item.name}</p>
                <p className="text-caption text-neutral-500">{item.title}</p>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </SectionContainer>
  )
}
