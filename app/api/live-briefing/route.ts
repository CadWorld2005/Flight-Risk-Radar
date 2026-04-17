/**
 * app/api/live-briefing/route.ts
 *
 * POST /api/live-briefing
 *
 * Generates a Groq AI live intelligence briefing for a tracked flight.
 * Accepts real-time flight data and produces a 2-paragraph traveler brief.
 */

import { NextRequest, NextResponse } from 'next/server'
import { groq } from '@/lib/groq'

function fmtUtc(iso: string | null | undefined): string {
  if (!iso) return 'N/A'
  try {
    return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'
  } catch { return 'N/A' }
}

function delayLabel(scheduledDep: string | null, actualDep: string | null): string {
  if (!scheduledDep || !actualDep) return 'Departure status unknown'
  const diffMin = Math.round((new Date(actualDep).getTime() - new Date(scheduledDep).getTime()) / 60000)
  if (Math.abs(diffMin) < 2) return 'Departed on time'
  if (diffMin > 0) return `Delayed ${diffMin} min on departure`
  return `Departed ${Math.abs(diffMin)} min early`
}

function etaLabel(scheduledArr: string | null, actualDep: string | null, scheduledDep: string | null): string {
  if (!scheduledArr) return 'ETA unknown'
  // If there's a delay, shift estimated arrival accordingly
  let delayMs = 0
  if (scheduledDep && actualDep) {
    delayMs = new Date(actualDep).getTime() - new Date(scheduledDep).getTime()
    if (delayMs < 0) delayMs = 0 // early departure doesn't advance arrival
  }
  const estArrMs = new Date(scheduledArr).getTime() + delayMs
  const minsLeft = Math.round((estArrMs - Date.now()) / 60000)
  const estArrStr = new Date(estArrMs).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'
  if (minsLeft < -5) return `Arrived approximately ${estArrStr} (${Math.abs(minsLeft)} min ago)`
  if (minsLeft < 60) return `Arriving in ${minsLeft} min (~${estArrStr})`
  return `Arriving in ${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m (~${estArrStr})`
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as {
      flightNumber?: string
      airline?: string
      origin?: { code?: string; name?: string }
      dest?: { code?: string; name?: string }
      status?: string
      positionType?: string
      altitude?: number
      speed?: number
      heading?: number
      scheduledDep?: string | null
      scheduledArr?: string | null
      actualDep?: string | null
      distanceKm?: number | null
      aircraftType?: string | null
      aircraftReg?: string | null
    }

    const {
      flightNumber = 'Unknown', airline, origin, dest, status,
      positionType, altitude, speed, heading,
      scheduledDep, scheduledArr, actualDep,
      distanceKm, aircraftType, aircraftReg,
    } = body

    const delay = delayLabel(scheduledDep ?? null, actualDep ?? null)
    const eta   = etaLabel(scheduledArr ?? null, actualDep ?? null, scheduledDep ?? null)

    // Determine typical flight duration if we have distances or times
    let durationStr = ''
    if (scheduledDep && scheduledArr) {
      const totalMin = Math.round(
        (new Date(scheduledArr).getTime() - new Date(scheduledDep).getTime()) / 60000
      )
      if (totalMin > 0) {
        durationStr = `Scheduled total flight time: ${Math.floor(totalMin / 60)}h ${totalMin % 60}m.`
      }
    }

    const context = [
      `Flight: ${flightNumber}${airline ? ` operated by ${airline}` : ''}`,
      `Route: ${origin?.code ?? '?'} (${origin?.name ?? 'Unknown airport'}) → ${dest?.code ?? '?'} (${dest?.name ?? 'Unknown airport'})`,
      `Status: ${(status ?? 'unknown').replace(/-/g, ' ').toUpperCase()}`,
      `Position source: ${positionType === 'live-gps' ? 'Live ADS-B GPS' : positionType === 'schedule-interpolated' ? 'Schedule interpolation (no live GPS signal yet)' : positionType === 'on-ground' ? 'On ground' : 'Simulated'}`,
      altitude ? `Current altitude: ${altitude.toLocaleString()} ft` : '',
      speed    ? `Current speed: ${speed} knots` : '',
      heading  ? `Heading: ${heading}°` : '',
      aircraftType ? `Aircraft type: ${aircraftType}${aircraftReg ? ` — registration ${aircraftReg}` : ''}` : '',
      distanceKm   ? `Great-circle distance: ${Math.round(distanceKm).toLocaleString()} km` : '',
      durationStr,
      `Scheduled departure: ${fmtUtc(scheduledDep)}`,
      `Actual departure: ${fmtUtc(actualDep)}`,
      `Departure assessment: ${delay}`,
      `Scheduled arrival: ${fmtUtc(scheduledArr)}`,
      `ETA: ${eta}`,
    ].filter(Boolean).join('\n')

    if (!groq) {
      return NextResponse.json({ success: false, error: 'AI service unavailable' }, { status: 503 })
    }

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content:
            'You are FlightRiskRadar\'s live flight intelligence analyst. You serve corporate travel managers who need precise, actionable real-time briefings. ' +
            'Write exactly 2 short paragraphs in plain flowing prose — no headers, no bullet points. ' +
            'Paragraph 1: Current flight phase, position context, and speed/altitude narrative. ' +
            'Paragraph 2: Delay situation (if any), estimated arrival with exact time, and 1-2 practical arrival tips (e.g. terminal, time buffer, ground transport). ' +
            'Be specific with numbers. Sound authoritative but concise. Target ~120 words total.',
        },
        {
          role: 'user',
          content: `Generate a live intelligence briefing for the following flight:\n\n${context}`,
        },
      ],
      max_tokens: 300,
      temperature: 0.3,
    })

    const briefing = completion.choices[0]?.message?.content?.trim() ?? 'Unable to generate briefing at this time.'

    return NextResponse.json({ success: true, data: { briefing } })
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Internal error'
    console.error('[live-briefing]', msg)
    return NextResponse.json({ success: false, error: msg }, { status: 500 })
  }
}
