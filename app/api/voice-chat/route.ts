/**
 * app/api/voice-chat/route.ts
 *
 * POST /api/voice-chat
 *
 * Lightweight voice-optimised AI endpoint for the Voice Companion widget.
 * Uses groqChat (Llama 3.3 70B) with a voice-friendly system prompt that
 * keeps answers short, spoken-word-natural, and jargon-free.
 *
 * Request body:
 *   { message: string, history?: ChatMessage[], context?: TravelContext }
 *
 * Response:
 *   { reply: string, error?: string }
 */

import { NextRequest, NextResponse } from 'next/server'
import { groq, isGroqAvailable, GROQ_CONFIG } from '@/lib/groq'
import type { ChatCompletionMessageParam } from 'groq-sdk/resources/chat/completions'

// ─── Voice-optimised system prompt ──────────────────────────────────────────

const VOICE_SYSTEM_PROMPT = `You are a hands-free AI travel companion for FlightRiskRadar.
The traveler is speaking to you — they may be at an airport, in a taxi, carrying bags.

Rules for voice replies:
- Keep answers SHORT: 2-4 sentences maximum for simple questions. Never exceed 6 sentences.
- Speak naturally — no markdown, no bullet points, no asterisks, no numbered lists.
  Write exactly as you would SAY it out loud.
- Lead with the most important fact first.
- For complex situations (embassy, emergency), give ONE clear next action.
- Use plain numbers: say "45 minutes" not "forty-five (45) minutes".
- If you don't know something, say so in one sentence and suggest where to check.

You help travelers with:
- Visa and entry requirements
- Flight delays, cancellations, rebooking options
- Airport navigation, lounges, transport
- Safety and local tips at the destination
- Emergency procedures (lost passport, medical, theft)
- Compensation rights (EU261, DOT, DGCA)
- Hotel check-in time changes due to delays

Always be warm, calm, and action-focused. The traveler may be stressed.`

// ─── Types ───────────────────────────────────────────────────────────────────

interface HistoryMessage {
  role: 'user' | 'assistant'
  content: string
}

interface TravelContext {
  origin?: string
  destination?: string
  flightNumber?: string
  tripStage?: 'planning' | 'departing' | 'in-transit' | 'arrived'
}

interface VoiceChatRequest {
  message: string
  history?: HistoryMessage[]
  context?: TravelContext
}

export async function POST(request: NextRequest) {
  try {
    if (!isGroqAvailable() || !groq) {
      return NextResponse.json(
        { error: 'AI service not configured.' },
        { status: 503 },
      )
    }

    const body: VoiceChatRequest = await request.json()
    const { message, history = [], context } = body

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json({ error: 'message is required' }, { status: 400 })
    }

    // Build context note
    let contextNote = ''
    if (context) {
      const parts: string[] = []
      if (context.flightNumber) parts.push(`Flight: ${context.flightNumber}`)
      if (context.origin) parts.push(`Origin: ${context.origin}`)
      if (context.destination) parts.push(`Destination: ${context.destination}`)
      if (context.tripStage) parts.push(`Stage: ${context.tripStage}`)
      if (parts.length > 0) contextNote = `\n\n[Traveler context: ${parts.join(', ')}]`
    }

    // Assemble messages: voice system prompt + history + new user message
    const messages: ChatCompletionMessageParam[] = [
      { role: 'system', content: VOICE_SYSTEM_PROMPT + contextNote },
      ...history.slice(-8).map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      { role: 'user', content: message.trim() },
    ]

    const completion = await groq.chat.completions.create({
      model: GROQ_CONFIG.model,
      messages,
      temperature: 0.65,
      max_tokens: 256, // Keep voice responses short
      top_p: 0.9,
    })

    const reply = completion.choices[0]?.message?.content?.trim()

    return NextResponse.json({
      reply: reply ?? "I'm sorry, I couldn't process that. Please try again.",
    })
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error'
    console.error('[voice-chat] Error:', msg)
    return NextResponse.json(
      { error: 'Voice chat temporarily unavailable.' },
      { status: 500 },
    )
  }
}

export async function GET() {
  return NextResponse.json({ service: 'FlightRiskRadar Voice Chat', status: 'ok' })
}
