'use client'

import { useState, useRef, useEffect } from 'react'
import { useChat, type ChatMessage } from '@/hooks/useChat'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'

// ─── Suggested Prompts ──────────────────────────────────────────────────────

const SUGGESTED_PROMPTS = [
  'Search flights from DXB to DEL on March 15',
  'What\'s the weather in London?',
  'Analyze risk for Emirates EK203',
  'Find hotels in Delhi under $100',
  'Plan a trip to New York next week',
]

// ─── Chat Interface Component ───────────────────────────────────────────────

interface ChatInterfaceProps {
  isOpen: boolean
  onClose: () => void
}

export function ChatInterface({ isOpen, onClose }: ChatInterfaceProps) {
  const { messages, isLoading, sendMessage, clearMessages } = useChat()
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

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

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Chat Modal */}
      <div className="relative w-full max-w-2xl h-[600px] bg-neutral-900 rounded-2xl shadow-float border border-neutral-800 flex flex-col m-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15">
              <svg className="h-5 w-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-neutral-100">FlightRiskRadar</h2>
              <p className="text-xs text-neutral-400">Your intelligent travel assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button
                onClick={clearMessages}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 transition-colors"
                title="Clear chat"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 transition-colors"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 mb-4">
                <svg className="h-8 w-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-neutral-100 mb-2">
                Welcome to FlightRiskRadar
              </h3>
              <p className="text-sm text-neutral-400 mb-6 max-w-md">
                I can help you search flights, analyze risks, check weather, find hotels, and plan complete trips using real-time data.
              </p>
              <div className="space-y-2 w-full max-w-md">
                <p className="text-xs text-neutral-500 mb-2">Try asking:</p>
                {SUGGESTED_PROMPTS.map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handleSuggestionClick(prompt)}
                    className="w-full text-left px-4 py-2 text-sm text-neutral-300 bg-neutral-800/50 hover:bg-neutral-800 rounded-lg transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <ChatMessageComponent key={message.id} message={message} />
          ))}

          {isLoading && (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15">
                <svg className="h-4 w-4 text-indigo-400 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              </div>
              <div className="flex-1">
                <div className="text-sm text-neutral-400">Thinking...</div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-neutral-800">
          <div className="flex items-end gap-2">
            <div className="flex-1 relative">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSubmit(e)
                  }
                }}
                placeholder="Ask me anything about flights, hotels, or travel risks..."
                className="w-full px-4 py-3 bg-neutral-800/50 border border-neutral-700 rounded-xl text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                rows={1}
                disabled={isLoading}
              />
            </div>
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
          <p className="text-xs text-neutral-500 mt-2">
            Press Enter to send, Shift+Enter for new line
          </p>
        </form>
      </div>
    </div>
  )
}

// ─── Chat Message Component ─────────────────────────────────────────────────

function ChatMessageComponent({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div className={`flex h-8 w-8 items-center justify-center rounded-lg flex-shrink-0 ${
        isUser ? 'bg-neutral-800' : 'bg-indigo-500/15'
      }`}>
        {isUser ? (
          <svg className="h-4 w-4 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        ) : (
          <svg className="h-4 w-4 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        )}
      </div>

      {/* Message Content */}
      <div className={`flex-1 ${isUser ? 'flex justify-end' : ''}`}>
        <div className={`max-w-[85%] ${
          isUser
            ? 'bg-indigo-600 text-white'
            : 'bg-neutral-800/50 text-neutral-100'
        } rounded-2xl px-4 py-3`}>
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          
          {/* Tool Calls */}
          {message.tool_calls && message.tool_calls.length > 0 && (
            <div className="mt-3 space-y-2">
              {message.tool_calls.map((tool, i) => (
                <ToolResultCard key={i} tool={tool} />
              ))}
            </div>
          )}
        </div>
        <p className="text-xs text-neutral-500 mt-1 px-1">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  )
}

// ─── Tool Result Card ───────────────────────────────────────────────────────

function ToolResultCard({ tool }: { tool: NonNullable<ChatMessage["tool_calls"]>[number] }) {
  const result = tool.result as any

  return (
    <Card className="!bg-neutral-900/50 !border-neutral-700">
      <div className="p-3">
        <div className="flex items-center gap-2 mb-2">
          <Badge variant="default" className="text-xs">
            {tool.name}
          </Badge>
        </div>
        
        {/* Render based on tool type */}
        {tool.name === 'searchFlights' && result.flights && (
          <div className="space-y-2">
            {result.flights.slice(0, 3).map((flight: any, i: number) => (
              <div key={i} className="p-2 bg-neutral-800/50 rounded-lg text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-neutral-100">
                    {flight.airline} {flight.flightNumber}
                  </span>
                  <Badge variant={
                    flight.riskLevel === 'low' ? 'success' :
                    flight.riskLevel === 'moderate' ? 'warning' : 'danger'
                  } className="text-xs">
                    Risk: {flight.riskScore}
                  </Badge>
                </div>
                <div className="text-neutral-400">
                  {flight.departureTime} → {flight.arrivalTime}
                </div>
                <div className="text-neutral-300 font-semibold mt-1">
                  {flight.price}
                </div>
              </div>
            ))}
            <p className="text-xs text-neutral-400 text-center mt-2">
              Showing {Math.min(3, result.flights.length)} of {result.count} flights
            </p>
          </div>
        )}

        {tool.name === 'analyzeRisk' && result.riskScore !== undefined && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-300">Risk Score</span>
              <Badge variant={
                result.riskLevel === 'low' ? 'success' :
                result.riskLevel === 'moderate' ? 'warning' : 'danger'
              }>
                {result.riskScore}/100
              </Badge>
            </div>
            {result.historicalData && (
              <div className="text-xs text-neutral-400 space-y-1">
                <div>Delay Rate: {result.historicalData.delayRate}</div>
                <div>Reliability: {result.historicalData.reliability}</div>
              </div>
            )}
          </div>
        )}

        {/* Generic fallback */}
        {!result.flights && result.riskScore === undefined && (
          <pre className="text-xs text-neutral-400 overflow-x-auto">
            {JSON.stringify(result, null, 2)}
          </pre>
        )}
      </div>
    </Card>
  )
}

// ─── Chat Button ────────────────────────────────────────────────────────────

export function ChatButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-float hover:bg-indigo-500 transition-all hover:scale-110 group"
      aria-label="Open chat"
    >
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
      </svg>
      <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-green-500 border-2 border-neutral-900 animate-pulse" />
    </button>
  )
}
