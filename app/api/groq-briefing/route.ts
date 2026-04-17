import { NextRequest, NextResponse } from 'next/server'
import { groq, GROQ_CONFIG } from '@/lib/groq'

// ─── Types ────────────────────────────────────────────────────────────────────

interface FactorBreakdown {
  name: string
  score: number
  maxScore: number
  icon: string
  description: string
  category: string
}

interface BriefingRequest {
  flightNumber: string
  origin: string
  destination: string
  airline?: string
  aircraft?: string
  overallScore: number
  riskLevel: 'Low' | 'Medium' | 'High'
  recommendation: string
  summary: string
  factorBreakdown: FactorBreakdown[]
  insuranceRecommendation: { recommended: boolean; reason: string }
  refundabilityRisk: number
  layoverRisk: number
  fatigueScore: number
  redEyePenalty: number
  congestionMultiplier: number
  scheduledDeparture?: string
  scheduledArrival?: string
  fareQuote?: {
    offeredFare: number
    currency: string
    isPriceChanged: boolean
    isRefundable: boolean
    lastTicketDate: string | null
  }
}

interface BriefingResponse {
  verdict: string
  briefing: string
  keyRisks: string[]
  actionItems: string[]
}

// ─── Route Handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = (await req.json()) as BriefingRequest

    if (!groq) {
      return NextResponse.json({ success: false, error: 'AI service not configured' }, { status: 503 })
    }

    const {
      flightNumber, origin, destination, airline, aircraft,
      overallScore, riskLevel, recommendation, summary,
      factorBreakdown, insuranceRecommendation,
      refundabilityRisk, layoverRisk, fatigueScore, redEyePenalty, congestionMultiplier,
      scheduledDeparture, scheduledArrival, fareQuote,
    } = body

    // Build factor summary for the prompt
    const factorLines = factorBreakdown
      .map(f => `  • ${f.icon} ${f.name}: ${f.score}/${f.maxScore} — ${f.description}`)
      .join('\n')

    const fareSection = fareQuote
      ? `\nFare Quote:\n  • Total fare: ${fareQuote.currency === 'INR' ? '₹' : fareQuote.currency + ' '}${fareQuote.offeredFare.toLocaleString()}\n  • ${fareQuote.isRefundable ? 'Refundable ticket' : 'Non-refundable ticket'}${fareQuote.isPriceChanged ? '\n  • ⚠️ Price changed since search' : '\n  • Price held since search'}${fareQuote.lastTicketDate ? `\n  • Must book by: ${fareQuote.lastTicketDate}` : ''}`
      : ''

    const depTime = scheduledDeparture ? new Date(scheduledDeparture).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
    const arrTime = scheduledArrival ? new Date(scheduledArrival).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
    const timingSection = depTime ? `\nFlight Timing: Departs ${depTime}${arrTime ? `, arrives ${arrTime}` : ''}` : ''

    const prompt = `You are FlightRiskRadar's AI analyst. Produce a concise, plain-English risk briefing for a traveller about to book this specific flight.

Flight Data:
  • Flight: ${flightNumber}${airline ? ` (${airline}${aircraft ? ' · ' + aircraft : ''})` : ''}
  • Route: ${origin} → ${destination}${timingSection}
  • Overall Risk Score: ${overallScore}/100 (${riskLevel} Risk)
  • AI Summary: ${summary}

Risk Factors Breakdown:
${factorLines}

Additional Risk Metrics:
  • Refundability risk: ${refundabilityRisk}/20
  • Layover risk: ${layoverRisk}/10
  • Fatigue score: ${fatigueScore}/10
  • Red-eye penalty: ${redEyePenalty}/5
  • Congestion multiplier: ${congestionMultiplier.toFixed(2)}x
  • Insurance recommended: ${insuranceRecommendation.recommended ? `Yes — ${insuranceRecommendation.reason}` : `No — ${insuranceRecommendation.reason}`}
${fareSection}

Write a response in this EXACT JSON format (no markdown, just a JSON object):
{
  "verdict": "One punchy sentence — the headline verdict (15–20 words max)",
  "briefing": "2–3 sentences of plain-English analysis. Explain the biggest risks in non-technical language, what's driving the score, and what the traveller should watch for.",
  "keyRisks": ["Risk 1 in ≤8 words", "Risk 2 in ≤8 words", "Risk 3 in ≤8 words"],
  "actionItems": ["Specific action 1", "Specific action 2", "Specific action 3"]
}

Rules:
- verdicts should be direct (e.g. "Moderate risk — weather delays likely at origin airport")
- briefing must mention the route, top risk driver, and insurance/booking recommendation
- keyRisks: list the 2–4 most critical factors driving the score
- actionItems: practical steps the traveller can take (book travel insurance, monitor weather, arrive early, etc.)
- Keep everything concise and traveller-friendly — no jargon`

    const completion = await groq.chat.completions.create({
      model: GROQ_CONFIG.model,
      temperature: 0.4,
      max_tokens: 600,
      messages: [
        {
          role: 'system',
          content: 'You are a professional flight risk analyst. Always respond with valid JSON only — no markdown, no code blocks, just a raw JSON object.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
    })

    const raw = completion.choices[0]?.message?.content?.trim() ?? ''

    // Strip any accidental markdown code fences
    const clean = raw.replace(/^```json?\s*/i, '').replace(/```\s*$/i, '').trim()

    let briefing: BriefingResponse
    try {
      briefing = JSON.parse(clean) as BriefingResponse
    } catch {
      // Fallback if Groq returns unexpected format
      briefing = {
        verdict: recommendation,
        briefing: summary,
        keyRisks: factorBreakdown
          .sort((a, b) => (b.score / b.maxScore) - (a.score / a.maxScore))
          .slice(0, 3)
          .map(f => `${f.icon} ${f.name}: ${f.score}/${f.maxScore}`),
        actionItems: [
          insuranceRecommendation.recommended ? insuranceRecommendation.reason : 'Monitor flight status 24h before departure',
          'Arrive at airport at least 2 hours early',
          'Keep booking confirmation accessible offline',
        ],
      }
    }

    return NextResponse.json({ success: true, data: briefing })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal error'
    console.error('[groq-briefing] Error:', message)
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }
}
