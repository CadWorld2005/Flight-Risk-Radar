'use client'

import { useState, useCallback, useMemo } from 'react'
import { simulateWhatIf, type QuickSimInput } from '@/lib/confidenceEngine'
import { ConfidenceGauge } from '@/components/intelligence/RiskBreakdownPanel'
import { Badge } from '@/components/ui/Badge'

// ─── Types ──────────────────────────────────────────────────────────────────

interface WhatIfSimulatorProps {
  /** Baseline flight risk score from the original analysis */
  baseFlightRisk: number
  /** Baseline congestion score (0–15) */
  baseCongestion: number
  /** Destination safety score (0–100) */
  destinationSafety: number
  className?: string
}

// ─── Component ──────────────────────────────────────────────────────────────

export function WhatIfSimulator({
  baseFlightRisk,
  baseCongestion,
  destinationSafety,
  className = '',
}: WhatIfSimulatorProps) {
  const [layover, setLayover] = useState(90)
  const [departureHour, setDepartureHour] = useState(10)
  const [isRefundable, setIsRefundable] = useState(false)

  const simInput: QuickSimInput = useMemo(() => ({
    baseFlightRisk,
    baseCongestion,
    destinationSafety,
    layoverMinutes: layover,
    departureHour,
    isRefundable,
  }), [baseFlightRisk, baseCongestion, destinationSafety, layover, departureHour, isRefundable])

  const result = useMemo(() => simulateWhatIf(simInput), [simInput])

  const handleLayover = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setLayover(Number(e.target.value))
  }, [])

  const handleDeparture = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setDepartureHour(Number(e.target.value))
  }, [])

  const handleRefundable = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setIsRefundable(e.target.checked)
  }, [])

  const isRedEye = departureHour >= 22 || departureHour < 6

  const riskVariant = result.riskLevel === 'High' ? 'danger' : result.riskLevel === 'Medium' ? 'warning' : 'success'

  return (
    <div className={`rounded-2xl border border-neutral-800 bg-neutral-900/80 p-6 ${className}`}>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-neutral-200">What-If Simulator</h3>
          <p className="mt-0.5 text-xs text-neutral-500">
            Adjust parameters to see how your scores change
          </p>
        </div>
        <Badge variant={riskVariant} dot>
          Risk: {result.riskScore}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Controls */}
        <div className="space-y-5">
          {/* Layover slider */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-medium text-neutral-400">
                Layover Duration
              </label>
              <span className="text-xs font-semibold tabular-nums text-neutral-200">
                {layover === 0 ? 'Direct' : `${layover} min`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={240}
              step={15}
              value={layover}
              onChange={handleLayover}
              className="slider w-full"
            />
            <div className="mt-1 flex justify-between text-[10px] text-neutral-600">
              <span>Direct</span>
              <span>1h</span>
              <span>2h</span>
              <span>3h</span>
              <span>4h</span>
            </div>
          </div>

          {/* Departure time slider */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-medium text-neutral-400">
                Departure Time
              </label>
              <span className="text-xs font-semibold tabular-nums text-neutral-200">
                {String(departureHour).padStart(2, '0')}:00
                {isRedEye && (
                  <span className="ml-1.5 text-amber-400">🌙 Red-eye</span>
                )}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={23}
              step={1}
              value={departureHour}
              onChange={handleDeparture}
              className="slider w-full"
            />
            <div className="mt-1 flex justify-between text-[10px] text-neutral-600">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>23:00</span>
            </div>
          </div>

          {/* Refundable toggle */}
          <div className="flex items-center justify-between rounded-xl bg-neutral-800/60 px-4 py-3">
            <div>
              <span className="text-sm text-neutral-300">Refundable ticket</span>
              <p className="text-[10px] text-neutral-500">
                Reduces financial risk exposure
              </p>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                checked={isRefundable}
                onChange={handleRefundable}
                className="peer sr-only"
              />
              <div className="h-6 w-11 rounded-full bg-neutral-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-neutral-400 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:translate-x-full peer-checked:after:bg-white" />
            </label>
          </div>
        </div>

        {/* Results */}
        <div className="flex flex-col items-center justify-center">
          <ConfidenceGauge
            score={result.confidenceScore}
            level={result.confidenceLevel}
          />
          <div className="mt-4 grid w-full grid-cols-2 gap-3">
            <div className="rounded-xl bg-neutral-800/60 p-3 text-center">
              <p className="text-lg font-bold tabular-nums text-neutral-100">
                {result.riskScore}
              </p>
              <p className="text-[10px] font-medium text-neutral-500">Risk Score</p>
            </div>
            <div className="rounded-xl bg-neutral-800/60 p-3 text-center">
              <p className="text-lg font-bold tabular-nums text-neutral-100">
                {result.confidenceScore}
              </p>
              <p className="text-[10px] font-medium text-neutral-500">Confidence</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
