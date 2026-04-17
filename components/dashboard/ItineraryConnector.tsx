'use client'

/**
 * ItineraryConnector
 *
 * Mirrors the "Connect your itinerary" step shown on the landing page.
 * Paste a flight number, a booking reference, or free text from a
 * confirmation email — we extract the flight code and route you
 * straight to Flight Intelligence.
 */

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/Card'

// ─── Flight code extractor ────────────────────────────────────────────────────
// Matches codes like EK203, AI 115, BA-178, 6E2045 (IndiGo 4-digit), etc.
const FLIGHT_RE = /\b([A-Z0-9]{2})\s?[-]?(\d{1,4}[A-Z]?)\b/g

interface Detected {
  raw: string       // original matched string
  normalised: string // e.g. "EK203"
}

function extractFlights(text: string): Detected[] {
  const seen = new Set<string>()
  const results: Detected[] = []
  for (const m of text.toUpperCase().matchAll(FLIGHT_RE)) {
    const normalised = `${m[1]}${m[2]}`
    if (!seen.has(normalised)) {
      seen.add(normalised)
      results.push({ raw: m[0], normalised })
    }
  }
  return results
}

// ─── Airline name cache (top routes on this app) ──────────────────────────────
const AIRLINE_CODES: Record<string, string> = {
  EK: 'Emirates', AI: 'Air India', BA: 'British Airways',
  '6E': 'IndiGo', SQ: 'Singapore Airlines', QR: 'Qatar Airways',
  LH: 'Lufthansa', AF: 'Air France', UA: 'United Airlines',
  AA: 'American Airlines', DL: 'Delta', TK: 'Turkish Airlines',
  EY: 'Etihad Airways', G8: 'Go First', UK: 'Vistara',
}

function airlineName(code: string): string {
  return AIRLINE_CODES[code] ?? code
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ItineraryConnector() {
  const router = useRouter()
  const [value, setValue] = useState('')
  const [detected, setDetected] = useState<Detected[]>([])
  const [selected, setSelected] = useState<Detected | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  function handleChange(raw: string) {
    setValue(raw)
    const found = extractFlights(raw)
    setDetected(found)
    // Auto-select a single match
    setSelected(found.length === 1 ? found[0] : null)
  }

  function handleAnalyse(flight: Detected) {
    router.push(`/flight-intelligence?flight=${encodeURIComponent(flight.normalised)}`)
  }

  function handleClear() {
    setValue('')
    setDetected([])
    setSelected(null)
    textareaRef.current?.focus()
  }

  const showDetected = detected.length > 0

  return (
    <Card variant="outlined" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-neutral-800 px-4 py-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-400">
          {/* paper-plane icon */}
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </span>
        <div>
          <p className="text-sm font-semibold text-neutral-200">Connect your itinerary</p>
          <p className="text-xs text-neutral-500">
            Paste a flight number, booking reference, or forward a confirmation email
          </p>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {/* Input area */}
        <div className="relative">
          <textarea
            ref={textareaRef}
            rows={3}
            value={value}
            onChange={e => handleChange(e.target.value)}
            placeholder={`Try: "EK203", "Flight AI115 DXB→DEL Mar 15", or paste your booking email…`}
            className="w-full resize-none rounded-xl border border-neutral-700 bg-neutral-800/60 px-4 py-3 text-sm text-neutral-200 placeholder-neutral-600 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/40"
          />
          {value && (
            <button
              onClick={handleClear}
              className="absolute right-3 top-3 text-neutral-600 hover:text-neutral-400 transition-colors"
              aria-label="Clear"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Detected flights */}
        {showDetected && (
          <div className="space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">
              {detected.length === 1 ? 'Flight detected' : `${detected.length} flights detected`}
            </p>
            <div className="flex flex-wrap gap-2">
              {detected.map(d => (
                <button
                  key={d.normalised}
                  onClick={() => setSelected(d)}
                  className={`group flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-all ${
                    selected?.normalised === d.normalised
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-300'
                      : 'border-neutral-700 bg-neutral-800/60 text-neutral-300 hover:border-neutral-600'
                  }`}
                >
                  {/* Check mark */}
                  <svg className="h-3.5 w-3.5 shrink-0 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="font-mono font-semibold">{d.normalised}</span>
                  <span className="text-xs text-neutral-500">{airlineName(d.normalised.replace(/\d.*$/, ''))}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* CTA row */}
        <div className="flex items-center gap-3 pt-1">
          <button
            onClick={() => selected && handleAnalyse(selected)}
            disabled={!selected}
            className="btn-primary flex items-center gap-2 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
          >
            Analyse flight
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </button>
          {detected.length > 1 && !selected && (
            <p className="text-xs text-neutral-500">Select a flight above</p>
          )}
          {!value && (
            <div className="flex gap-2 ml-auto">
              {['EK203', 'AI115', 'BA178'].map(code => (
                <button
                  key={code}
                  onClick={() => handleChange(code)}
                  className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-1 text-[11px] font-mono text-neutral-500 hover:border-neutral-700 hover:text-neutral-300 transition-colors"
                >
                  {code}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
