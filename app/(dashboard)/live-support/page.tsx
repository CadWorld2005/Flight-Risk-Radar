'use client'

import { useState, useRef, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import AirportAutocomplete from '@/components/ui/AirportAutocomplete'
import { cn } from '@/lib/utils'

// ─── Types ───────────────────────────────────────────────

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface NearbyService {
  name: string
  type: 'lounge' | 'food' | 'rest' | 'shop' | 'medical'
  terminal: string
  distance: string
  rating: number
  openNow: boolean
}

interface AlternativeRoute {
  flightCode: string
  airline: string
  departure: string
  arrival: string
  stops: number
  price: string
  availableSeats: number
}

const serviceTypeIcons: Record<string, string> = {
  lounge: '🛋️',
  food: '🍽️',
  rest: '😴',
  shop: '🛍️',
  medical: '🏥',
}

function createInitialMessages(): Message[] {
  return [
    {
      id: '1',
      role: 'assistant',
      content:
        "Hello! I'm your AI travel assistant. I can help you with flight disruptions, rebooking options, compensation claims, local emergency contacts, visa questions, and more.\n\nHow can I help you today?",
      timestamp: new Date(),
    },
  ]
}

const suggestions = [
  'My flight was just cancelled — what should I do?',
  'How do I claim compensation for my delay?',
  'What are the entry requirements for India?',
  'Find me alternative flights from DXB to LHR today',
]

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-3" aria-label="Assistant is typing">
      {[0, 1, 2].map(i => (
        <span key={i} className="h-2 w-2 rounded-full bg-neutral-600 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} aria-hidden="true" />
      ))}
    </div>
  )
}

// ─── Main page ───────────────────────────────────────────

export default function LiveSupportPage() {
  const [messages, setMessages] = useState<Message[]>(createInitialMessages)
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [origin, setOrigin] = useState('DXB')
  const [destination, setDestination] = useState('DEL')
  const [nearbyServices, setNearbyServices] = useState<NearbyService[]>([])
  const [alternatives, setAlternatives] = useState<AlternativeRoute[]>([])
  const [showSidePanel, setShowSidePanel] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  // Load nearby services for origin airport
  useEffect(() => {
    async function loadServices() {
      try {
        const res = await fetch('/api/support-query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'nearby-services', iata: origin }),
        })
        const json = await res.json()
        if (json.success) {
          setNearbyServices(json.data.services)
        }
      } catch {
        // silent
      }
    }
    loadServices()
  }, [origin])

  // Load alternative routes
  useEffect(() => {
    async function loadAlternatives() {
      try {
        const res = await fetch('/api/support-query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'alternatives', origin, destination }),
        })
        const json = await res.json()
        if (json.success) {
          setAlternatives(json.data.routes)
        }
      } catch {
        // silent
      }
    }
    loadAlternatives()
  }, [origin, destination])

  async function sendMessage(text: string) {
    if (!text.trim()) return

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsTyping(true)

    try {
      // Build conversation history for Groq context
      const history = messages
        .filter(m => m.id !== '1') // skip the initial greeting
        .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }))

      const res = await fetch('/api/support-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          message: text,
          history,
          origin,
          destination,
          flightNumber: 'EK203',
        }),
      })
      const json = await res.json()

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: json.success ? json.data.response : "I'm sorry, I couldn't process that right now. Please try again.",
        timestamp: new Date(),
      }

      setIsTyping(false)
      setMessages(prev => [...prev, assistantMsg])
      setShowSidePanel(true)
    } catch {
      setIsTyping(false)
      setMessages(prev => [
        ...prev,
        { id: (Date.now() + 1).toString(), role: 'assistant', content: "Connection lost. Please check your network and try again.", timestamp: new Date() },
      ])
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Main chat area */}
      <div className="flex flex-1 flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-heading font-bold text-neutral-100">Live Travel Support</h1>
            <div className="mt-1.5 flex items-center gap-4 text-detail text-neutral-400">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                AI assistant available 24/7
              </span>
              <span className="flex items-center gap-2">
                <span className="text-xs">Route:</span>
                <AirportAutocomplete value={origin} onChange={setOrigin} placeholder="From" />
                <span className="text-xs">→</span>
                <AirportAutocomplete value={destination} onChange={setDestination} placeholder="To" />
              </span>
            </div>
          </div>
          <button
            onClick={() => setShowSidePanel(!showSidePanel)}
            className="btn-secondary text-xs hidden sm:inline-flex"
          >
            {showSidePanel ? 'Hide' : 'Show'} services
          </button>
        </div>

        {/* Chat window */}
        <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-800/70 shadow-soft">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {messages.map(msg => (
              <div key={msg.id} className={cn('flex gap-3', msg.role === 'user' ? 'flex-row-reverse' : '')}>
                <div className={cn(
                  'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  msg.role === 'assistant' ? 'bg-indigo-500/15 text-indigo-400' : 'bg-neutral-700 text-neutral-300'
                )} aria-hidden="true">
                  {msg.role === 'assistant' ? 'AI' : 'JD'}
                </div>
                <div className={cn('max-w-lg', msg.role === 'user' ? 'items-end' : 'items-start', 'flex flex-col gap-1')}>
                  <div className={cn(
                    'rounded-2xl px-4 py-3 text-body leading-relaxed',
                    msg.role === 'assistant'
                      ? 'rounded-tl-sm bg-neutral-800 text-neutral-200'
                      : 'rounded-tr-sm bg-indigo-600 text-white'
                  )}>
                    {msg.content.split('\n').map((line, i) => (
                      <p key={i} className={line === '' ? 'mt-2' : 'mt-0'}>
                        {line.split(/(\*\*.*?\*\*)/).map((segment, j) => {
                          const boldMatch = segment.match(/^\*\*(.*?)\*\*$/)
                          return boldMatch
                            ? <strong key={j} className="font-semibold">{boldMatch[1]}</strong>
                            : <span key={j}>{segment}</span>
                        })}
                      </p>
                    ))}
                  </div>
                  <time className="text-micro text-neutral-400" dateTime={msg.timestamp.toISOString()} suppressHydrationWarning>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </time>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/15 text-xs font-semibold text-indigo-400" aria-hidden="true">AI</div>
                <div className="rounded-2xl rounded-tl-sm bg-neutral-800"><TypingIndicator /></div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          {messages.length === 1 && (
            <div className="border-t border-neutral-800 px-6 py-3">
              <p className="mb-2 text-xs font-medium text-neutral-400">Suggested questions</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map(s => (
                  <button key={s} onClick={() => sendMessage(s)} className="rounded-full border border-neutral-800 bg-neutral-800 px-3 py-1 text-xs text-neutral-400 transition-colors hover:border-indigo-500/50 hover:bg-indigo-500/15 hover:text-indigo-400">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input area */}
          <div className="border-t border-neutral-800 p-4">
            <div className="flex items-end gap-3">
              <textarea
                className="input flex-1 resize-none"
                rows={1}
                placeholder="Ask anything about your journey…"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input) }
                }}
                aria-label="Your message"
              />
              <Button onClick={() => sendMessage(input)} disabled={!input.trim() || isTyping} size="md" aria-label="Send message">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </Button>
            </div>
            <p className="mt-2 text-[10px] text-neutral-400">
              Press Enter to send · Shift+Enter for new line · Responses may not substitute professional legal or medical advice.
            </p>
          </div>
        </div>
      </div>

      {/* Side panel — nearby services & alternatives */}
      {showSidePanel && (
        <div className="hidden w-80 flex-shrink-0 space-y-4 overflow-y-auto lg:block">
          {/* Nearby services */}
          <Card variant="default" padding="sm">
            <CardHeader>
              <CardTitle>Nearby at {origin}</CardTitle>
            </CardHeader>
            <CardContent>
              {nearbyServices.length === 0 ? (
                <p className="text-xs text-neutral-400">No services data available.</p>
              ) : (
                <ul className="space-y-2">
                  {nearbyServices.map(svc => (
                    <li key={svc.name} className="flex items-start gap-3 rounded-xl border border-neutral-800 p-3">
                      <span className="text-lg" aria-hidden="true">{serviceTypeIcons[svc.type] ?? '📍'}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-neutral-100">{svc.name}</p>
                        <div className="mt-0.5 flex items-center gap-2 text-[10px] text-neutral-400">
                          <span>{svc.terminal}</span>
                          <span className="text-neutral-300">·</span>
                          <span>{svc.distance}</span>
                          <span className="text-neutral-300">·</span>
                          <span>⭐ {svc.rating}</span>
                        </div>
                      </div>
                      <Badge variant={svc.openNow ? 'success' : 'neutral'} className="text-[9px] flex-shrink-0">
                        {svc.openNow ? 'Open' : 'Closed'}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Alternative flights */}
          {alternatives.length > 0 && (
            <Card variant="default" padding="sm">
              <CardHeader>
                <CardTitle>Alternative Flights</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {alternatives.map(alt => (
                    <li key={alt.flightCode} className="rounded-xl border border-neutral-800 p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-neutral-100">{alt.flightCode}</p>
                          <p className="text-[10px] text-neutral-400">{alt.airline}</p>
                        </div>
                        <span className="text-xs font-bold text-neutral-300">{alt.price}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-neutral-400">
                        <span>{alt.departure} → {alt.arrival}</span>
                        <span className="text-neutral-300">·</span>
                        <Badge variant="neutral" className="text-[9px]">
                          {alt.stops === 0 ? 'Nonstop' : `${alt.stops} stop`}
                        </Badge>
                        <span className="text-neutral-300">·</span>
                        <span className={cn(alt.availableSeats <= 5 ? 'text-amber-600 font-medium' : '')}>
                          {alt.availableSeats} seats
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
