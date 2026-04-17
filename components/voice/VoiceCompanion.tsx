'use client'

/**
 * components/voice/VoiceCompanion.tsx
 *
 * Hands-free AI travel assistant powered by:
 *   - Web Speech API (SpeechRecognition) for voice input — zero cost, built-in
 *   - Web Speech API (SpeechSynthesis) for voice output — zero cost, built-in
 *   - /api/voice-chat → Groq Llama 3.3 70B for intelligent responses
 *
 * States: idle → listening → processing → speaking → idle
 *
 * Renders as a floating action button (bottom-right corner) that expands
 * into a conversation panel. Works across all dashboard pages.
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { cn } from '@/lib/utils'

// ─── Browser Speech API type stubs ──────────────────────────────────────────

interface SpeechRecognitionResult {
  readonly 0: { readonly transcript: string }
  readonly isFinal: boolean
}

interface SpeechRecognitionResultList {
  readonly length: number
  readonly [index: number]: SpeechRecognitionResult
}

interface SpeechRecognitionEvent extends Event {
  readonly results: SpeechRecognitionResultList
  readonly resultIndex: number
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string
}

interface ISpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onend: (() => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onstart: (() => void) | null
}

declare global {
  interface Window {
    SpeechRecognition: new () => ISpeechRecognition
    webkitSpeechRecognition: new () => ISpeechRecognition
  }
}

// ─── Local types ─────────────────────────────────────────────────────────────

type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking' | 'error'

interface ConversationEntry {
  role: 'user' | 'assistant'
  text: string
}

interface HistoryMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Strip markdown so TTS reads naturally */
function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/#{1,6}\s/g, '')
    .replace(/`(.*?)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .trim()
}

const SUGGESTIONS = [
  '"Do I need a visa for Thailand?"',
  '"My flight is delayed — what should I do?"',
  '"How do I get from the airport to my hotel?"',
  '"I lost my passport!"',
]

// ─── Component ───────────────────────────────────────────────────────────────

export function VoiceCompanion() {
  const [isOpen, setIsOpen] = useState(false)
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [transcript, setTranscript] = useState('')
  const [conversation, setConversation] = useState<ConversationEntry[]>([])
  const [supported, setSupported] = useState(true)
  const [permissionDenied, setPermissionDenied] = useState(false)

  const recognitionRef = useRef<ISpeechRecognition | null>(null)
  const historyRef = useRef<HistoryMessage[]>([])
  const convEndRef = useRef<HTMLDivElement>(null)
  const voiceStateRef = useRef<VoiceState>('idle')

  // Keep ref in sync with state (needed inside closures)
  useEffect(() => {
    voiceStateRef.current = voiceState
  }, [voiceState])

  // Check browser support
  useEffect(() => {
    const hasSR = typeof window !== 'undefined' &&
      ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
    const hasSS = typeof window !== 'undefined' && 'speechSynthesis' in window
    setSupported(hasSR && hasSS)
  }, [])

  // Auto-scroll conversation to bottom
  useEffect(() => {
    convEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation])

  // Cancel TTS when panel closes
  useEffect(() => {
    if (!isOpen && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setVoiceState('idle')
    }
  }, [isOpen])

  // ── TTS ──────────────────────────────────────────────────────────────────

  const speak = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()

    const clean = stripMarkdown(text)
    const utter = new SpeechSynthesisUtterance(clean)
    utter.rate = 1.05
    utter.pitch = 1.0
    utter.volume = 1.0

    // Prefer a natural local English voice
    const loadVoice = () => {
      const voices = window.speechSynthesis.getVoices()
      const preferred =
        voices.find(v => v.lang === 'en-US' && v.localService) ||
        voices.find(v => v.lang === 'en-GB' && v.localService) ||
        voices.find(v => v.lang.startsWith('en'))
      if (preferred) utter.voice = preferred
    }

    loadVoice()
    // Chrome loads voices async
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = loadVoice
    }

    utter.onend = () => setVoiceState('idle')
    utter.onerror = () => setVoiceState('idle')

    setVoiceState('speaking')
    window.speechSynthesis.speak(utter)
  }, [])

  // ── AI call ───────────────────────────────────────────────────────────────

  const sendToAI = useCallback(
    async (userText: string) => {
      setVoiceState('processing')

      historyRef.current = [
        ...historyRef.current,
        { role: 'user', content: userText },
      ]

      try {
        const res = await fetch('/api/voice-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: userText,
            history: historyRef.current.slice(-8),
          }),
        })

        const json = await res.json()
        const reply: string =
          json.reply ??
          "I'm sorry, I couldn't reach the AI right now. Please try again."

        historyRef.current = [
          ...historyRef.current,
          { role: 'assistant', content: reply },
        ]

        setConversation(prev => [
          ...prev,
          { role: 'user', text: userText },
          { role: 'assistant', text: reply },
        ])

        speak(reply)
      } catch {
        setVoiceState('error')
        setTimeout(() => setVoiceState('idle'), 2000)
      }
    },
    [speak],
  )

  // ── Speech recognition ────────────────────────────────────────────────────

  const startListening = useCallback(() => {
    if (voiceStateRef.current !== 'idle') return
    if (!supported) return

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SR()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = 'en-US'
    recognition.maxAlternatives = 1

    recognition.onstart = () => setVoiceState('listening')

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const text = event.results[0][0].transcript.trim()
      if (text) {
        setTranscript(text)
        recognition.abort()
        sendToAI(text)
      }
    }

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === 'not-allowed') {
        setPermissionDenied(true)
      }
      setVoiceState('error')
      setTimeout(() => setVoiceState('idle'), 2000)
    }

    recognition.onend = () => {
      // Only reset to idle if we haven't already moved to processing/speaking
      if (voiceStateRef.current === 'listening') {
        setVoiceState('idle')
      }
    }

    recognitionRef.current = recognition
    setVoiceState('listening')
    setTranscript('')
    recognition.start()
  }, [supported, sendToAI])

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop()
    setVoiceState('idle')
  }, [])

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setVoiceState('idle')
  }, [])

  const handleMicClick = useCallback(() => {
    if (voiceState === 'listening') stopListening()
    else if (voiceState === 'speaking') stopSpeaking()
    else if (voiceState === 'idle') startListening()
  }, [voiceState, startListening, stopListening, stopSpeaking])

  const clearConversation = () => {
    historyRef.current = []
    setConversation([])
    setTranscript('')
  }

  // ── State config ──────────────────────────────────────────────────────────

  const STATE_CONFIG: Record<
    VoiceState,
    { fabClass: string; ringClass: string; label: string; dot: string }
  > = {
    idle: {
      fabClass: 'bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700',
      ringClass: '',
      label: 'Tap to speak',
      dot: 'bg-neutral-600',
    },
    listening: {
      fabClass: 'bg-red-500 hover:bg-red-400',
      ringClass: 'ring-4 ring-red-500/40',
      label: 'Listening … tap to stop',
      dot: 'bg-red-400',
    },
    processing: {
      fabClass: 'bg-amber-500 cursor-wait',
      ringClass: 'ring-4 ring-amber-500/30',
      label: 'Thinking …',
      dot: 'bg-amber-400',
    },
    speaking: {
      fabClass: 'bg-emerald-500 hover:bg-emerald-400',
      ringClass: 'ring-4 ring-emerald-500/30',
      label: 'Speaking … tap to stop',
      dot: 'bg-emerald-400',
    },
    error: {
      fabClass: 'bg-red-700',
      ringClass: '',
      label: permissionDenied ? 'Microphone blocked' : 'Error — try again',
      dot: 'bg-red-600',
    },
  }

  const cfg = STATE_CONFIG[voiceState]
  const fabDisabled = voiceState === 'processing' || (voiceState === 'error' && permissionDenied)

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {/* ── Expanded panel ───────────────────────────────────────────────── */}
      {isOpen && (
        <div
          className="flex w-80 flex-col rounded-2xl border border-neutral-800 bg-neutral-900 shadow-float overflow-hidden"
          role="dialog"
          aria-label="Voice Companion"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-lg" aria-hidden="true">🎙️</span>
              <span className="text-sm font-semibold text-neutral-100">Voice Companion</span>
              {/* Live status dot */}
              <span
                className={cn('h-2 w-2 rounded-full transition-colors', cfg.dot,
                  voiceState !== 'idle' && 'animate-pulse'
                )}
                aria-hidden="true"
              />
            </div>
            <div className="flex items-center gap-1">
              {conversation.length > 0 && (
                <button
                  onClick={clearConversation}
                  className="rounded-lg p-1 text-neutral-600 hover:text-neutral-400 hover:bg-neutral-800 text-[11px]"
                  title="Clear conversation"
                  aria-label="Clear conversation"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1 text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800"
                aria-label="Close voice companion"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Unsupported / permission denied banner */}
          {(!supported || permissionDenied) && (
            <div className="border-b border-neutral-800 bg-red-500/10 px-4 py-2">
              <p className="text-xs text-red-400">
                {permissionDenied
                  ? 'Microphone access was denied. Allow it in your browser settings.'
                  : 'Your browser does not support the Web Speech API. Try Chrome or Edge.'}
              </p>
            </div>
          )}

          {/* Conversation area */}
          <div className="min-h-[160px] max-h-72 overflow-y-auto px-3 py-3 space-y-2">
            {conversation.length === 0 ? (
              <div className="flex flex-col items-center py-4 text-center">
                <p className="text-2xl mb-1">🌍</p>
                <p className="text-xs font-medium text-neutral-300 mb-0.5">Your AI travel companion</p>
                <p className="text-[11px] text-neutral-500 mb-3 leading-relaxed">
                  Tap the mic and ask anything —<br />
                  visa rules, delays, local tips, emergencies.
                </p>
                <div className="w-full space-y-1">
                  {SUGGESTIONS.map(s => (
                    <p key={s} className="rounded-lg bg-neutral-800/50 px-3 py-1.5 text-[11px] text-neutral-500 italic text-left">
                      {s}
                    </p>
                  ))}
                </div>
              </div>
            ) : (
              conversation.map((entry, i) => (
                <div
                  key={i}
                  className={cn(
                    'rounded-xl px-3 py-2 text-xs leading-relaxed',
                    entry.role === 'user'
                      ? 'ml-6 bg-indigo-600/20 text-indigo-100'
                      : 'mr-6 bg-neutral-800 text-neutral-300',
                  )}
                >
                  {entry.text}
                </div>
              ))
            )}
            {/* Processing dots */}
            {voiceState === 'processing' && (
              <div className="mr-6 rounded-xl bg-neutral-800 px-3 py-2">
                <span className="inline-flex gap-1">
                  {[0, 1, 2].map(i => (
                    <span
                      key={i}
                      className="h-1.5 w-1.5 rounded-full bg-neutral-500 animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </span>
              </div>
            )}
            <div ref={convEndRef} />
          </div>

          {/* Status bar */}
          <div className="flex items-center gap-2 border-t border-neutral-800 px-4 py-2.5">
            <span
              className={cn('h-2 w-2 flex-shrink-0 rounded-full', cfg.dot,
                voiceState !== 'idle' && 'animate-pulse'
              )}
              aria-hidden="true"
            />
            <span className="truncate text-[11px] text-neutral-500">
              {voiceState !== 'idle'
                ? cfg.label
                : transcript
                ? `"${transcript}"`
                : conversation.length > 0
                ? 'Tap mic to continue'
                : 'Tap mic to start talking'}
            </span>
          </div>
        </div>
      )}

      {/* ── FAB row ───────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        {/* "Voice AI" pill — shown only when panel is closed and idle */}
        {!isOpen && voiceState === 'idle' && (
          <button
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-1.5 rounded-full border border-neutral-700 bg-neutral-900/90 px-3 py-1.5 text-xs font-medium text-neutral-400 shadow-float backdrop-blur transition hover:border-neutral-600 hover:text-neutral-200"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
            <span>Voice AI</span>
          </button>
        )}

        {/* Main microphone FAB */}
        <button
          onClick={() => {
            if (!isOpen) {
              setIsOpen(true)
              // Small delay so panel renders before we start
              setTimeout(startListening, 320)
            } else {
              handleMicClick()
            }
          }}
          disabled={fabDisabled}
          className={cn(
            'flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full shadow-float transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50',
            cfg.fabClass,
            cfg.ringClass,
            fabDisabled && 'opacity-50 cursor-not-allowed',
          )}
          aria-label={cfg.label}
          title={cfg.label}
        >
          {voiceState === 'processing' ? (
            /* Spinner */
            <svg className="h-6 w-6 animate-spin text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          ) : voiceState === 'listening' ? (
            /* Animated sound wave icon */
            <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 10v4m3-6v8m3-6v4" />
              <circle cx="12" cy="12" r="9" strokeWidth={1.5} strokeDasharray="4 2" />
            </svg>
          ) : voiceState === 'speaking' ? (
            /* Speaker waves — tap to stop */
            <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M12 6v12m-3.536-9.536a5 5 0 000 7.072" />
            </svg>
          ) : (
            /* Microphone */
            <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  )
}
