'use client'

import { useState, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import { getEmergencyScenarios, getEmergencyChecklist } from '@/lib/emergencyEngine'
import type { EmergencyScenarioId, EmergencyChecklist } from '@/types'

type EmergencyState = 'idle' | 'activating' | 'active'

const scenarios = getEmergencyScenarios()

// ─── Types ───────────────────────────────────────────────

interface EmergencyContactLocal {
  name: string
  phone: string
  notified: boolean
}

interface EmbassyInfo {
  country: string
  name: string
  address: string
  phone: string
  hours: string
}

interface NearbyHospital {
  name: string
  distance: string
  emergency: boolean
  phone: string
}

// ─── Static data ─────────────────────────────────────────

const personalContacts: EmergencyContactLocal[] = [
  { name: 'Emma Doe (Partner)', phone: '+44 7911 123456', notified: false },
  { name: 'John Doe (Father)', phone: '+1 212 555 0101', notified: false },
]

const embassies: Record<string, EmbassyInfo[]> = {
  IN: [
    { country: 'India', name: 'British Embassy New Delhi', address: 'Shantipath, Chanakyapuri, New Delhi 110021', phone: '+91 11 2419 2100', hours: 'Mon–Fri 8:30–17:00' },
    { country: 'India', name: 'US Embassy New Delhi', address: 'Shantipath, Chanakyapuri, New Delhi 110021', phone: '+91 11 2419 8000', hours: 'Mon–Fri 8:00–17:00' },
  ],
  AE: [
    { country: 'UAE', name: 'British Embassy Abu Dhabi', address: 'Al Seef Road, Abu Dhabi', phone: '+971 2 610 1100', hours: 'Sun–Thu 7:30–14:30' },
    { country: 'UAE', name: 'US Consulate Dubai', address: 'Corner of Al Seef Rd & Khalid Bin Waleed Rd', phone: '+971 4 309 4000', hours: 'Sun–Thu 8:00–17:00' },
  ],
  GB: [
    { country: 'UK', name: 'US Embassy London', address: '33 Nine Elms Lane, London SW11 7US', phone: '+44 20 7499 9000', hours: 'Mon–Fri 8:00–17:00' },
  ],
}

const hospitals: Record<string, NearbyHospital[]> = {
  DEL: [
    { name: 'Indraprastha Apollo Hospital', distance: '8.2 km', emergency: true, phone: '+91 11 2692 5858' },
    { name: 'Max Super Speciality Hospital', distance: '12 km', emergency: true, phone: '+91 11 2651 5050' },
  ],
  DXB: [
    { name: 'Rashid Hospital', distance: '15 km', emergency: true, phone: '+971 4 219 2000' },
    { name: 'Mediclinic City Hospital', distance: '18 km', emergency: true, phone: '+971 4 435 9999' },
  ],
  LHR: [
    { name: 'Hillingdon Hospital', distance: '3.5 km', emergency: true, phone: '+44 1895 238282' },
    { name: 'Mount Vernon Hospital', distance: '8 km', emergency: false, phone: '+44 1923 826111' },
  ],
}

const localEmergencyNumbers: Record<string, { police: string; ambulance: string; fire: string }> = {
  IN: { police: '100', ambulance: '102', fire: '101' },
  AE: { police: '999', ambulance: '998', fire: '997' },
  GB: { police: '999', ambulance: '999', fire: '999' },
  US: { police: '911', ambulance: '911', fire: '911' },
}

const alternativeFlights = [
  { code: 'AI895', airline: 'Air India', departure: '16:30', arrival: '22:10', stops: 0, price: '$340' },
  { code: 'SG102', airline: 'SpiceJet', departure: '18:00', arrival: '23:55', stops: 0, price: '$210' },
]

const nearbyHotels = [
  { name: 'The Oberoi, New Delhi', distance: '2.3 km', price: '$280/night', availability: 'Available' },
  { name: 'ITC Maurya', distance: '3.1 km', price: '$195/night', availability: 'Available' },
  { name: 'Taj Palace Hotel', distance: '4.0 km', price: '$220/night', availability: '2 rooms left' },
]

// ─── Main page ───────────────────────────────────────────

export default function EmergencyPage() {
  const [mode, setMode] = useState<EmergencyState>('idle')
  const [countdown, setCountdown] = useState(5)
  const [location, setLocation] = useState('DEL')
  const [countryCode, setCountryCode] = useState('IN')
  const [contacts, setContacts] = useState(personalContacts)
  const [locationCopied, setLocationCopied] = useState(false)
  const [gpsCoords, setGpsCoords] = useState<string | null>(null)
  const [activeScenario, setActiveScenario] = useState<EmergencyScenarioId | null>(null)
  const [checklist, setChecklist] = useState<EmergencyChecklist | null>(null)

  function handleSelectScenario(id: EmergencyScenarioId) {
    if (activeScenario === id) {
      setActiveScenario(null)
      setChecklist(null)
    } else {
      setActiveScenario(id)
      setChecklist(getEmergencyChecklist(id))
    }
  }

  // Attempt to get GPS on mount
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsCoords(`${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`)
        },
        () => {
          setGpsCoords('Location unavailable — enable GPS')
        }
      )
    }
  }, [])

  async function handleActivate() {
    setMode('activating')
    let count = 5
    const interval = setInterval(() => {
      count -= 1
      setCountdown(count)
      if (count <= 0) {
        clearInterval(interval)
        setMode('active')
        setContacts(prev => prev.map(c => ({ ...c, notified: true })))
      }
    }, 1000)
  }

  function handleDeactivate() {
    setMode('idle')
    setCountdown(5)
    setContacts(prev => prev.map(c => ({ ...c, notified: false })))
  }

  async function copyLocation() {
    const text = gpsCoords ?? `Airport: ${location}`
    await navigator.clipboard.writeText(text)
    setLocationCopied(true)
    setTimeout(() => setLocationCopied(false), 2000)
  }

  const isActive = mode === 'active'
  const emergencyNums = localEmergencyNumbers[countryCode] ?? localEmergencyNumbers.US
  const activeEmbassies = embassies[countryCode] ?? []
  const activeHospitals = hospitals[location] ?? []

  return (
    <div className={cn('min-h-screen transition-colors duration-500', isActive ? 'bg-neutral-950' : '')}>
      <div className={cn('space-y-8', isActive ? 'text-white' : '')}>
        {/* Page header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className={cn('text-heading font-bold', isActive ? 'text-white' : 'text-neutral-100')}>
              Emergency Mode
            </h1>
            <p className={cn('mt-1.5 text-body', isActive ? 'text-neutral-400' : 'text-neutral-400')}>
              One-tap activation coordinates immediate assistance across all emergency channels.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <label className={cn('text-xs font-medium', isActive ? 'text-neutral-400' : 'text-neutral-400')}>Location:</label>
              <select
                className={cn('input py-1 px-2 text-xs w-20', isActive ? 'bg-neutral-800 border-neutral-700 text-white' : '')}
                value={location}
                onChange={e => {
                  setLocation(e.target.value)
                  const codeMap: Record<string, string> = { DEL: 'IN', DXB: 'AE', LHR: 'GB', JFK: 'US', BOM: 'IN' }
                  setCountryCode(codeMap[e.target.value] ?? 'US')
                }}
              >
                <option value="DEL">DEL</option>
                <option value="DXB">DXB</option>
                <option value="LHR">LHR</option>
                <option value="JFK">JFK</option>
              </select>
            </div>
            {isActive && (
              <Badge variant="danger" dot className="text-sm px-3 py-1.5 animate-pulse">
                Emergency Active
              </Badge>
            )}
          </div>
        </div>

        {/* ─── Scenario Assistant ─────────────────────── */}
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/80 p-5">
          <h2 className="mb-1 text-sm font-semibold text-neutral-200">Emergency Scenario Assistant</h2>
          <p className="mb-4 text-xs text-neutral-500">Select a scenario for step-by-step guidance.</p>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {scenarios.map(s => (
              <button
                key={s.id}
                onClick={() => handleSelectScenario(s.id)}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition-all',
                  activeScenario === s.id
                    ? 'border-indigo-500 bg-indigo-500/15 shadow-glow-sm'
                    : 'border-neutral-800 bg-neutral-800/70 hover:border-neutral-700 hover:bg-neutral-800'
                )}
              >
                <span className="text-2xl">{s.icon}</span>
                <span className="text-xs font-medium text-neutral-200">{s.title}</span>
              </button>
            ))}
          </div>

          {checklist && (
            <div className="mt-5 space-y-4 rounded-xl border border-neutral-800 bg-neutral-800/60 p-5">
              <h3 className="text-sm font-semibold text-neutral-100">
                {scenarios.find(s => s.id === activeScenario)?.icon}{' '}
                {scenarios.find(s => s.id === activeScenario)?.title}
              </h3>

              {/* Immediate steps */}
              <div>
                <p className="mb-2 text-xs font-semibold text-red-400">⚡ Immediate Steps</p>
                <ol className="list-inside list-decimal space-y-1.5">
                  {checklist.immediateSteps.map((step, i) => (
                    <li key={i} className="text-xs leading-relaxed text-neutral-300">{step}</li>
                  ))}
                </ol>
              </div>

              {/* Contact numbers */}
              <div>
                <p className="mb-2 text-xs font-semibold text-amber-400">📞 Who to Contact</p>
                <ul className="list-inside list-disc space-y-1">
                  {checklist.contactNumbers.map((c, i) => (
                    <li key={i} className="text-xs text-neutral-400">{c}</li>
                  ))}
                </ul>
              </div>

              {/* Recommended actions */}
              <div>
                <p className="mb-2 text-xs font-semibold text-emerald-400">✅ Recommended Actions</p>
                <ul className="list-inside list-disc space-y-1.5">
                  {checklist.recommendedActions.map((a, i) => (
                    <li key={i} className="text-xs leading-relaxed text-neutral-300">{a}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* SOS trigger */}
        <div className={cn(
          'rounded-2xl border-2 p-10 text-center transition-all duration-500',
          isActive
            ? 'border-red-500 bg-red-950/50'
            : mode === 'activating'
              ? 'border-amber-300 bg-amber-500/15'
              : 'border-dashed border-neutral-800 bg-neutral-800/70'
        )}>
          {mode === 'idle' && (
            <>
              <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full border-4 border-neutral-800 bg-neutral-800">
                <svg className="h-12 w-12 text-neutral-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h2 className="mb-2 text-title font-bold text-neutral-300">Emergency Mode is off</h2>
              <p className="mx-auto mb-8 max-w-sm text-body text-neutral-400">
                Activating will immediately alert your emergency contacts, find nearby hospitals, and source alternative flights.
              </p>
              <Button variant="danger" size="lg" onClick={handleActivate}>
                Activate Emergency Mode
              </Button>
            </>
          )}

          {mode === 'activating' && (
            <>
              <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full border-4 border-amber-300 bg-amber-500/15">
                <span className="text-4xl font-extrabold text-amber-400">{countdown}</span>
              </div>
              <h2 className="mb-2 text-title font-bold text-amber-700">Activating in {countdown}s…</h2>
              <p className="mx-auto mb-8 max-w-sm text-body text-amber-400">
                Emergency Mode will activate automatically. Tap below to cancel.
              </p>
              <Button variant="secondary" size="lg" onClick={handleDeactivate}>
                Cancel
              </Button>
            </>
          )}

          {isActive && (
            <>
              <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full border-4 border-red-500 bg-red-900 animate-pulse">
                <svg className="h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h2 className="mb-2 text-title font-bold text-red-400">Emergency Mode Active</h2>
              <p className="mx-auto mb-4 max-w-sm text-body text-red-300">
                Your contacts have been notified. Emergency services and resources are listed below.
              </p>
              {/* GPS location + copy */}
              <div className={cn('mx-auto mb-6 flex max-w-md items-center justify-center gap-3 rounded-xl p-3', 'bg-neutral-800 border border-neutral-700')}>
                <span className="text-sm" aria-hidden="true">📍</span>
                <span className="text-xs text-neutral-300">{gpsCoords ?? 'Fetching location…'}</span>
                <button
                  onClick={copyLocation}
                  className="rounded-lg bg-neutral-700 px-3 py-1 text-xs font-medium text-white hover:bg-neutral-600 transition-colors"
                >
                  {locationCopied ? '✓ Copied' : 'Copy'}
                </button>
              </div>
              <Button variant="secondary" size="lg" onClick={handleDeactivate}>
                Deactivate
              </Button>
            </>
          )}
        </div>

        {/* Local emergency numbers — always visible in active mode */}
        {isActive && (
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Police', number: emergencyNums.police, icon: '🚔', color: 'bg-blue-900 border-blue-700' },
              { label: 'Ambulance', number: emergencyNums.ambulance, icon: '🚑', color: 'bg-red-900 border-red-700' },
              { label: 'Fire', number: emergencyNums.fire, icon: '🚒', color: 'bg-orange-900 border-orange-700' },
            ].map(svc => (
              <a
                key={svc.label}
                href={`tel:${svc.number}`}
                className={cn('flex flex-col items-center gap-2 rounded-2xl border-2 p-6 text-center transition-all hover:scale-[1.02]', svc.color)}
              >
                <span className="text-3xl">{svc.icon}</span>
                <span className="text-lg font-bold text-white">{svc.label}</span>
                <span className="text-2xl font-extrabold text-white">{svc.number}</span>
                <span className="text-xs text-neutral-400">Tap to call</span>
              </a>
            ))}
          </div>
        )}

        {/* Emergency resources */}
        <div className={cn('grid grid-cols-1 gap-6', isActive ? 'lg:grid-cols-2' : 'lg:grid-cols-3')}>
          {/* Personal contacts */}
          <Card variant={isActive ? 'default' : 'default'} className={isActive ? 'bg-neutral-900 border-neutral-800' : ''}>
            <CardHeader>
              <CardTitle className={isActive ? 'text-white' : ''}>Emergency Contacts</CardTitle>
              <CardDescription className={isActive ? 'text-neutral-500' : ''}>Will be notified immediately upon activation</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {contacts.map(contact => (
                  <li key={contact.name} className={cn('flex items-center justify-between gap-3 rounded-xl p-3', isActive ? 'bg-neutral-800' : 'bg-neutral-800')}>
                    <div>
                      <p className={cn('text-sm font-medium', isActive ? 'text-white' : 'text-neutral-100')}>{contact.name}</p>
                      <p className={cn('text-xs', isActive ? 'text-neutral-400' : 'text-neutral-400')}>{contact.phone}</p>
                    </div>
                    {contact.notified ? (
                      <Badge variant="success" dot>Notified</Badge>
                    ) : (
                      <Badge variant="neutral">Standby</Badge>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Embassies */}
          {isActive && activeEmbassies.length > 0 && (
            <Card variant="default" className="bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle className="text-white">Embassies & Consulates</CardTitle>
                <CardDescription className="text-neutral-500">Diplomatic assistance near {location}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {activeEmbassies.map(emb => (
                    <li key={emb.name} className="rounded-xl bg-neutral-800 p-3">
                      <p className="text-sm font-medium text-white">{emb.name}</p>
                      <p className="mt-0.5 text-xs text-neutral-400">{emb.address}</p>
                      <div className="mt-2 flex items-center gap-3">
                        <a href={`tel:${emb.phone}`} className="rounded-lg bg-brand-600 px-2 py-1 text-xs font-semibold text-white hover:bg-brand-700">
                          {emb.phone}
                        </a>
                        <span className="text-[10px] text-neutral-500">{emb.hours}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Nearby hospitals */}
          {isActive && activeHospitals.length > 0 && (
            <Card variant="default" className="bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle className="text-white">Nearby Hospitals</CardTitle>
                <CardDescription className="text-neutral-500">Medical facilities near {location}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {activeHospitals.map(h => (
                    <li key={h.name} className="flex items-center justify-between rounded-xl bg-neutral-800 p-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-white">{h.name}</p>
                          {h.emergency && <Badge variant="danger" className="text-[9px]">ER</Badge>}
                        </div>
                        <p className="mt-0.5 text-xs text-neutral-400">{h.distance} away</p>
                      </div>
                      <a href={`tel:${h.phone}`} className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white hover:bg-red-700">
                        Call
                      </a>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Hotels */}
          <Card variant={isActive ? 'default' : 'default'} className={isActive ? 'bg-neutral-900 border-neutral-800' : ''}>
            <CardHeader>
              <CardTitle className={isActive ? 'text-white' : ''}>Nearby Hotels</CardTitle>
              <CardDescription className={isActive ? 'text-neutral-500' : ''}>Available accommodation near your location</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {nearbyHotels.map(hotel => (
                  <li key={hotel.name} className={cn('rounded-xl border p-3 transition', isActive ? 'border-neutral-700 bg-neutral-800 hover:border-neutral-600' : 'border-neutral-800 hover:border-brand-200 hover:bg-indigo-500/15')}>
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn('text-sm font-medium', isActive ? 'text-white' : 'text-neutral-100')}>{hotel.name}</p>
                      <span className={cn('flex-shrink-0 text-sm font-bold', isActive ? 'text-neutral-300' : 'text-neutral-300')}>{hotel.price}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className={cn('text-xs', isActive ? 'text-neutral-400' : 'text-neutral-400')}>{hotel.distance}</span>
                      <span className="text-neutral-300">·</span>
                      <Badge variant={hotel.availability.includes('left') ? 'warning' : 'success'} className="text-[10px]">
                        {hotel.availability}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Alternative flights */}
          <Card variant={isActive ? 'default' : 'default'} className={isActive ? 'bg-neutral-900 border-neutral-800' : ''}>
            <CardHeader>
              <CardTitle className={isActive ? 'text-white' : ''}>Alternative Flights</CardTitle>
              <CardDescription className={isActive ? 'text-neutral-500' : ''}>Same-day options on this route</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {alternativeFlights.map(flight => (
                  <li key={flight.code} className={cn('rounded-xl border p-3 transition', isActive ? 'border-neutral-700 bg-neutral-800 hover:border-neutral-600' : 'border-neutral-800 hover:border-brand-200 hover:bg-indigo-500/15')}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={cn('text-sm font-semibold', isActive ? 'text-white' : 'text-neutral-100')}>{flight.code}</p>
                        <p className={cn('text-xs', isActive ? 'text-neutral-400' : 'text-neutral-400')}>{flight.airline}</p>
                      </div>
                      <span className={cn('text-sm font-bold', isActive ? 'text-neutral-300' : 'text-neutral-300')}>{flight.price}</span>
                    </div>
                    <div className={cn('mt-1.5 flex items-center gap-2 text-xs', isActive ? 'text-neutral-400' : 'text-neutral-400')}>
                      <span>{flight.departure}</span>
                      <span>→</span>
                      <span>{flight.arrival}</span>
                      <span className="text-neutral-300">·</span>
                      <Badge variant="neutral" className="text-[10px]">
                        {flight.stops === 0 ? 'Nonstop' : `${flight.stops} stop`}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
