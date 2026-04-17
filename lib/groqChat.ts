/**
 * lib/groqChat.ts
 *
 * Groq-powered AI chat engine for the Live Travel Support chatbot.
 * Uses Llama 3.3 70B via the Groq API for fast, intelligent responses.
 *
 * - System prompt specialises the model as a travel support assistant
 * - Supports conversational context (message history)
 * - Falls back to the local keyword engine if Groq is unavailable
 * - Server-only — never import from client components
 */

import Groq from 'groq-sdk'

// ─── Types ──────────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface GroqChatOptions {
  /** User's current message */
  message: string
  /** Previous messages for context (optional, max ~10 kept) */
  history?: ChatMessage[]
  /** Flight / airport context */
  context?: {
    origin?: string
    destination?: string
    flightNumber?: string
  }
}

// ─── System prompt ──────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are FlightRiskRadar, an expert travel support assistant built for the VoyageHack hackathon by TBO.com.

Your role:
- Help travelers with flight disruptions, delays, cancellations, and rebooking
- Provide compensation claim guidance (EU261/2004, US DOT rules, Indian DGCA rules)
- Answer visa, entry requirement, and travel document questions
- Recommend airport services (lounges, food, rest areas)
- Provide emergency travel assistance and safety information
- Give destination insights — weather, safety, local tips

Personality:
- Professional yet warm and empathetic
- Concise — use bullet points and structured formatting
- Always offer next steps or follow-up questions
- Use **bold** for key information and amounts
- When unsure, say so honestly and suggest where to find the answer

Context awareness:
- If the user mentions a flight number, reference it in your response
- If origin/destination airports are known, tailor advice to those locations
- For Indian domestic flights, reference DGCA passenger charter
- For EU flights, reference EC 261/2004
- For US flights, reference DOT regulations

Important:
- Never make up flight times, gate numbers, or specific prices
- Always recommend checking the airline's official channels for real-time info
- For medical emergencies, always advise calling local emergency services first`

// ─── Groq client (lazy singleton) ───────────────────────────────────────────

let groqClient: Groq | null = null

function getGroqClient(): Groq | null {
  if (groqClient) return groqClient
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    console.warn('[GroqChat] GROQ_API_KEY not configured.')
    return null
  }
  groqClient = new Groq({ apiKey })
  return groqClient
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Send a chat message to Groq and get an AI response.
 *
 * @returns The assistant's response text, or null if Groq is unavailable
 */
export async function groqChat(options: GroqChatOptions): Promise<string | null> {
  const client = getGroqClient()
  if (!client) return null

  const { message, history = [], context } = options

  // Build context injection
  let contextNote = ''
  if (context?.flightNumber || context?.origin || context?.destination) {
    const parts: string[] = []
    if (context.flightNumber) parts.push(`Flight: ${context.flightNumber}`)
    if (context.origin) parts.push(`Origin: ${context.origin}`)
    if (context.destination) parts.push(`Destination: ${context.destination}`)
    contextNote = `\n\n[User's travel context: ${parts.join(', ')}]`
  }

  // Build message array — keep last 10 messages for context window
  const messages: ChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT + contextNote },
    ...history.slice(-10),
    { role: 'user', content: message },
  ]

  try {
    const completion = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages,
      temperature: 0.7,
      max_tokens: 1024,
      top_p: 0.9,
    })

    const reply = completion.choices?.[0]?.message?.content
    if (!reply) {
      console.warn('[GroqChat] Empty response from Groq.')
      return null
    }

    return reply.trim()
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error)
    console.error(`[GroqChat] API call failed: ${msg}`)
    return null
  }
}
