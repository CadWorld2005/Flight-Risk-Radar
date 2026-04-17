'use client'

import { useState, useRef, useEffect, Fragment } from 'react'
import { useChat, type ChatMessage } from '@/hooks/useChat'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'

// ── Markdown renderer ─────────────────────────────────────────────────────────

function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n')
  const nodes: React.ReactNode[] = []
  let i = 0

  const inline = (line: string, key: string | number): React.ReactNode => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
    return (
      <Fragment key={key}>
        {parts.map((p, pi) => {
          if (p.startsWith('**') && p.endsWith('**'))
            return <strong key={pi} className="text-white font-semibold">{p.slice(2, -2)}</strong>
          if (p.startsWith('*') && p.endsWith('*') && p.length > 2)
            return <em key={pi} className="italic text-neutral-300">{p.slice(1, -1)}</em>
          return <Fragment key={pi}>{p}</Fragment>
        })}
      </Fragment>
    )
  }

  while (i < lines.length) {
    const line = lines[i]
    if (/^\d+\.\s/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) { items.push(lines[i].replace(/^\d+\.\s/, '')); i++ }
      nodes.push(<ol key={`ol${i}`} className="list-decimal list-inside space-y-1 my-2 text-neutral-200">{items.map((it, ii) => <li key={ii}>{inline(it, ii)}</li>)}</ol>)
      continue
    }
    if (/^[-•]\s/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^[-•]\s/.test(lines[i])) { items.push(lines[i].replace(/^[-•]\s/, '')); i++ }
      nodes.push(<ul key={`ul${i}`} className="list-disc list-inside space-y-1 my-2 text-neutral-200">{items.map((it, ii) => <li key={ii}>{inline(it, ii)}</li>)}</ul>)
      continue
    }
    if (line.trim() === '') { nodes.push(<div key={`sp${i}`} className="h-2" />); i++; continue }
    nodes.push(<span key={`ln${i}`} className="block">{inline(line, i)}</span>)
    i++
  }
  return <>{nodes}</>
}

// ── Helpers ────────────────────────────────────────────────────────────────

/** Parse TBO ISO string "2026-03-15T22:50:00" → { time: "22:50", date: "Mar 15" } */
function parseFlightTime(raw: string): { time: string; date: string } {
  if (!raw) return { time: '—', date: '' }
  // Try native Date parse
  const d = new Date(raw.includes('Z') || raw.includes('+') ? raw : raw + 'Z')
  if (!isNaN(d.getTime())) {
    const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
    const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
    return { time, date }
  }
  // fallback: extract T-part directly
  const tPart = raw.split('T')[1]
  return { time: tPart ? tPart.slice(0, 5) : raw, date: raw.slice(0, 10) }
}

/** +1 / +2 overnight badge when arrival date > departure date */
function nightOffset(dep: string, arr: string): string {
  try {
    const d1 = new Date((dep.includes('Z') || dep.includes('+') ? dep : dep + 'Z').slice(0, 10))
    const d2 = new Date((arr.includes('Z') || arr.includes('+') ? arr : arr + 'Z').slice(0, 10))
    const diff = Math.round((d2.getTime() - d1.getTime()) / 86_400_000)
    return diff > 0 ? `+${diff}` : ''
  } catch { return '' }
}

const SUGGESTED_PROMPTS = [
  'Search flights from DXB to DEL on March 15',
  'What\'s the weather in London?',
  'Analyze risk for Emirates EK203',
  'Find hotels in Delhi under $100',
  'Plan a trip to New York next week',
]

export function DashboardChat() {
  const { messages, isLoading, sendMessage, clearMessages } = useChat()
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const message = input.trim()
    setInput('')
    await sendMessage(message)
  }

  const handleSuggestionClick = (prompt: string) => {
    setInput(prompt)
  }

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-6">
      {/* Search Header */}
      <div className="text-center space-y-4 py-8">
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Where do you want to go?
        </h1>
        <p className="text-lg text-neutral-400">
          Search flights, analyze risks, find hotels, and plan your next trip instantly.
        </p>
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="w-full relative shadow-xl">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <svg className="h-6 w-6 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g., Search flights from LHR to JFK next Friday, or check delay risks..."
          className="w-full pl-12 pr-14 py-5 bg-neutral-900 border-2 border-neutral-700/50 rounded-2xl text-lg text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-indigo-500 transition-colors shadow-inner"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="absolute inset-y-2 right-2 flex items-center justify-center rounded-xl bg-indigo-600 px-4 text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm"
        >
          {isLoading ? 'Thinking...' : 'Search'}
        </button>
      </form>

      {/* Suggested Prompts if empty */}
      {messages.length === 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
          {SUGGESTED_PROMPTS.map((prompt, i) => (
            <button
              key={i}
              onClick={() => handleSuggestionClick(prompt)}
              className="px-4 py-2 text-sm text-neutral-300 bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 rounded-full transition-colors whitespace-nowrap"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Chat Messages */}
      {messages.length > 0 && (
        <div className="w-full bg-neutral-900 border border-neutral-800 rounded-2xl">
          <div className="flex items-center justify-between p-4 border-b border-neutral-800">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
              </span>
              <span className="text-sm font-medium text-neutral-300">Live Assistant Session</span>
            </div>
            <button
              onClick={clearMessages}
              className="text-xs text-neutral-500 hover:text-neutral-300"
            >
              Clear Conversation
            </button>
          </div>
          
          <div className="p-6 space-y-6 max-h-[600px] overflow-y-auto">
            {messages.map((message) => (
              <ChatMessageComponent key={message.id} message={message} />
            ))}
            
            {isLoading && (
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 shrink-0">
                  <svg className="h-5 w-5 text-indigo-400 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                </div>
                <div className="bg-neutral-800/50 rounded-2xl p-4 text-sm text-neutral-400 mt-1">
                  Agent is processing your request...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>
      )}
    </div>
  )
}

function ChatMessageComponent({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex items-start gap-4 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl flex-shrink-0 ${
        isUser ? 'bg-neutral-800' : 'bg-indigo-500/15'
      }`}>
        {isUser ? (
          <svg className="h-5 w-5 text-neutral-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        ) : (
          <svg className="h-5 w-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        )}
      </div>

      <div className={`flex-1 ${isUser ? 'flex justify-end' : ''}`}>
        <div className={`max-w-[90%] ${
          isUser
            ? 'bg-indigo-600 text-white'
            : 'bg-neutral-800/50 text-neutral-100'
        } rounded-2xl px-5 py-4 shadow-sm border ${isUser ? 'border-indigo-500' : 'border-neutral-700/50'}`}>
          <div className="text-[15px] leading-relaxed">{renderMarkdown(message.content)}</div>
          
          {message.tool_calls && message.tool_calls.length > 0 && (
            <div className="mt-4 space-y-3">
              {message.tool_calls.map((tool, i) => (
                <ToolResultCard key={i} tool={tool} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Risk breakdown dialog ─────────────────────────────────────────────────────

interface RiskFlight {
  airline: string; flightNumber: string; origin: string; destination: string
  riskScore: number; riskLevel: string; riskSummary?: string
  insuranceRecommended?: boolean
  riskFactors?: Record<string, { score: number; label: string }>
}

const FACTOR_MAX: Record<string, number> = { historical: 40, weather: 30, route: 20, airline: 10 }

function RiskDialog({ flight, onClose }: { flight: RiskFlight; onClose: () => void }) {
  const lv = (flight.riskLevel ?? '').toLowerCase()
  const barColor = lv === 'low' ? 'bg-green-500' : lv === 'high' ? 'bg-red-500' : 'bg-yellow-500'
  const textColor = lv === 'low' ? 'text-green-400' : lv === 'high' ? 'text-red-400' : 'text-yellow-400'
  const bv = lv === 'low' ? 'success' : lv === 'high' ? 'danger' : 'warning'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-neutral-900 border border-neutral-700 rounded-2xl shadow-2xl p-6 space-y-5" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[11px] text-neutral-500 uppercase tracking-wider mb-0.5">Risk Breakdown</div>
            <div className="font-bold text-white text-lg">{flight.airline} <span className="text-neutral-400 font-normal text-base">({flight.flightNumber})</span></div>
            <div className="text-xs text-neutral-500 mt-0.5">{flight.origin} → {flight.destination}</div>
          </div>
          <button onClick={onClose} className="text-neutral-500 hover:text-white transition-colors mt-1">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Score */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-neutral-400">Overall Risk Score</span>
            <span className={`font-bold text-2xl tabular-nums ${textColor}`}>{flight.riskScore}<span className="text-sm text-neutral-500 font-normal">/100</span></span>
          </div>
          <div className="h-3 w-full bg-neutral-800 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${flight.riskScore}%` }} />
          </div>
          <Badge variant={bv as 'success' | 'warning' | 'danger'} className="text-xs uppercase">{flight.riskLevel} Risk</Badge>
        </div>

        {/* Factor bars */}
        {flight.riskFactors && (
          <div className="space-y-3">
            <div className="text-[11px] text-neutral-500 uppercase tracking-wider">Contributing Factors</div>
            {Object.entries(flight.riskFactors).map(([key, f]) => {
              const max = FACTOR_MAX[key] ?? 25
              const pct = Math.round((f.score / max) * 100)
              const fc = pct > 70 ? 'bg-red-500' : pct > 40 ? 'bg-yellow-500' : 'bg-green-500'
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-neutral-300">{f.label}</span>
                    <span className="text-neutral-400 font-mono tabular-nums text-xs">{f.score}<span className="text-neutral-600">/{max}</span></span>
                  </div>
                  <div className="h-1.5 w-full bg-neutral-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${fc}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Summary */}
        {flight.riskSummary && (
          <div className="bg-neutral-800/60 border border-neutral-700 rounded-xl p-3 text-sm text-neutral-300 leading-relaxed">
            {flight.riskSummary}
          </div>
        )}

        {/* Insurance */}
        {flight.insuranceRecommended !== undefined && (
          <div className={`flex items-center gap-3 rounded-xl p-3 border text-sm ${
            flight.insuranceRecommended
              ? 'bg-amber-950/40 border-amber-700/40 text-amber-300'
              : 'bg-green-950/40 border-green-700/40 text-green-300'
          }`}>
            <span className="text-base">{flight.insuranceRecommended ? '🛡️' : '✅'}</span>
            <span>{flight.insuranceRecommended ? 'Travel insurance recommended for this flight.' : 'Travel insurance not critical for this route.'}</span>
          </div>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

function ToolResultCard({ tool }: { tool: NonNullable<ChatMessage["tool_calls"]>[number] }) {
  const result = tool.result as any
  const [riskFlight, setRiskFlight] = useState<RiskFlight | null>(null)

  return (
    <>
      {riskFlight && <RiskDialog flight={riskFlight} onClose={() => setRiskFlight(null)} />}
      <Card className="!bg-neutral-900/80 !border-neutral-700 overflow-hidden">
      <div className="bg-neutral-800 px-4 py-2 flex items-center gap-2 border-b border-neutral-700">
        <Badge variant="default" className="text-[10px] uppercase font-bold tracking-wider">
          {tool.name}
        </Badge>
        <span className="text-xs text-neutral-400 font-mono">Completed</span>
      </div>
      <div className="p-4">
        {tool.name === 'searchFlights' && result.flights && (
          <div className="space-y-3">
            {result.flights.slice(0, 3).map((flight: any, i: number) => (
              <div key={i} className="p-3 bg-neutral-950 rounded-xl text-sm border border-neutral-800 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-neutral-100 flex items-center gap-2">
                    <svg className="w-4 h-4 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064" />
                    </svg>
                    {flight.airline} <span className="text-neutral-500 font-medium">({flight.flightNumber})</span>
                  </span>
                  <button
                    onClick={() => setRiskFlight(flight as RiskFlight)}
                    title="Click to see risk breakdown"
                    className="focus:outline-none"
                  >
                    <Badge variant={
                      (flight.riskLevel ?? '').toLowerCase() === 'low' ? 'success' :
                      (flight.riskLevel ?? '').toLowerCase() === 'high' ? 'danger' : 'warning'
                    } className="text-xs uppercase scale-90 origin-right cursor-pointer hover:opacity-80 active:scale-95 transition-all">
                      Risk: {flight.riskScore ?? 'N/A'} ↗
                    </Badge>
                  </button>
                </div>
                {(() => {
                  const dep = parseFlightTime(flight.departureTime)
                  const arr = parseFlightTime(flight.arrivalTime)
                  const overnight = nightOffset(flight.departureTime, flight.arrivalTime)
                  return (
                    <div className="grid grid-cols-3 gap-2 text-center items-center mt-1 text-sm bg-neutral-900 p-2 rounded-lg border border-neutral-800 overflow-hidden">
                      <div className="text-right">
                        <div className="font-bold text-neutral-100">{flight.origin}</div>
                        <div className="text-base font-semibold text-white">{dep.time}</div>
                        <div className="text-[11px] text-neutral-500">{dep.date}</div>
                      </div>
                      <div className="text-xs text-neutral-600 flex flex-col items-center justify-center relative">
                        <span className="absolute top-1/2 left-0 right-0 h-px bg-neutral-700 -z-10"></span>
                        <svg className="w-4 h-4 text-neutral-500 bg-neutral-900 px-0.5 transform rotate-45" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                        {flight.stops > 0 && <span className="text-[10px] text-neutral-500 mt-1">{flight.stops} stop</span>}
                      </div>
                      <div className="text-left">
                        <div className="font-bold text-neutral-100">{flight.destination}</div>
                        <div className="text-base font-semibold text-white flex items-center gap-1">
                          {arr.time}
                          {overnight && <sup className="text-[10px] text-amber-400 font-bold">{overnight}</sup>}
                        </div>
                        <div className="text-[11px] text-neutral-500">{arr.date}</div>
                      </div>
                    </div>
                  )
                })()}
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-neutral-500">{flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`}</span>
                  <span className="text-indigo-400 font-bold">{flight.price?.toLocaleString()} {flight.currency}</span>
                </div>
              </div>
            ))}
            {result.count > 3 && (
              <p className="text-xs text-neutral-500 text-center font-medium h-[20px]">
                + {result.count - 3} more flights returned by API
              </p>
            )}
          </div>
        )}

        {tool.name === 'analyzeRisk' && result.riskScore !== undefined && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between p-3 bg-neutral-950 rounded-xl border border-neutral-800">
              <span className="text-neutral-300 font-medium">Overall Flight Risk</span>
              <div className="flex items-center gap-2">
                <div className="h-2 w-24 bg-neutral-800 rounded-full overflow-hidden">
                  <div className={`h-full ${result.riskScore > 60 ? 'bg-red-500' : result.riskScore > 30 ? 'bg-yellow-500' : 'bg-green-500'}`} style={{ width: `${result.riskScore}%` }}></div>
                </div>
                <span className="font-bold font-mono text-neutral-100">{result.riskScore}/100</span>
              </div>
            </div>
            {result.historicalData && (
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800 text-center">
                  <div className="text-xs text-neutral-500 mb-1 uppercase tracking-wider">Historical Delay</div>
                  <div className="font-bold text-lg">{result.historicalData.delayRate}</div>
                </div>
                <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800 text-center">
                  <div className="text-xs text-neutral-500 mb-1 uppercase tracking-wider">Airline Reliability</div>
                  <div className="font-bold text-lg">{result.historicalData.reliability}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {tool.name === 'searchHotels' && result.hotels && (
          <div className="space-y-3">
             {result.hotels.slice(0, 3).map((hotel: any, i: number) => (
                <div key={i} className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-start gap-4">
                  {hotel.imageUrl && (
                    <img src={hotel.imageUrl} alt={hotel.hotelName} className="w-16 h-16 object-cover rounded-lg shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-neutral-200 truncate" title={hotel.hotelName}>{hotel.hotelName}</h4>
                    <div className="flex items-center gap-2 text-xs text-neutral-400 mt-1">
                      <span className="flex items-center text-yellow-500"><svg className="w-3 h-3 mr-0.5" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>{hotel.rating || 'N/A'}</span>
                      <span>•</span>
                      <span className="truncate">{hotel.city || 'TBO Hotels'}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end">
                    <div className="font-bold text-indigo-400">{hotel.minPrice} <span className="text-xs">{hotel.currency}</span></div>
                    <div className="text-[10px] text-neutral-500">per night</div>
                  </div>
                </div>
             ))}
          </div>
        )}

        {!result.flights && result.riskScore === undefined && !result.hotels && (
          <div className="bg-[#1e1e1e] p-3 rounded-xl border border-neutral-800 max-h-48 overflow-y-auto custom-scrollbar">
            <pre className="text-xs text-green-400 font-mono leading-relaxed">
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </Card>
    </>
  )
}
