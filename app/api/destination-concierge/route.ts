import { NextRequest, NextResponse } from 'next/server'
import { groq, GROQ_CONFIG } from '@/lib/groq'

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await req.json() as {
      city: string
      country: string
      iata: string
      question: string
      context?: {
        safetyScore?: number
        advisoryLevel?: string
        weather?: string
        culturalTips?: string[]
      }
    }

    const { city, country, iata, question, context } = body

    if (!city || !question) {
      return NextResponse.json({ success: false, error: 'city and question are required' }, { status: 400 })
    }

    if (!groq) {
      return NextResponse.json({ success: false, error: 'AI service not configured' }, { status: 503 })
    }

    const contextLines = context ? [
      context.safetyScore !== undefined ? `Safety score: ${context.safetyScore}/100` : '',
      context.advisoryLevel ? `Travel advisory: ${context.advisoryLevel}` : '',
      context.weather ? `Current weather: ${context.weather}` : '',
      context.culturalTips?.length ? `Cultural notes: ${context.culturalTips.slice(0, 2).join('; ')}` : '',
    ].filter(Boolean).join('\n') : ''

    const systemPrompt = `You are a knowledgeable, friendly destination concierge specialising in ${city}, ${country} (airport: ${iata}). 
You give practical, specific, traveller-focused advice. Be concise (2–4 sentences max unless a list is appropriate). 
Use bullet points for lists. Never make up phone numbers or addresses. Mention local names and details that feel authentic.`

    const userPrompt = contextLines
      ? `Destination context:\n${contextLines}\n\nTraveller question: ${question}`
      : question

    const completion = await groq.chat.completions.create({
      model: GROQ_CONFIG.model,
      temperature: 0.6,
      max_tokens: 400,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    })

    const answer = completion.choices[0]?.message?.content?.trim() ?? 'Sorry, I could not generate a response.'

    return NextResponse.json({ success: true, data: { answer } })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal error'
    console.error('[destination-concierge] Error:', message)
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }
}
