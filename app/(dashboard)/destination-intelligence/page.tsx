'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils'

// ─── Types ───────────────────────────────────────────────

interface WeatherCondition {
  summary: string
  temperature: number
  humidity: number
  windSpeed: number
  icon: string
}

interface EmergencyContact {
  service: string
  number: string
  notes?: string
}

interface TransportSuggestion {
  type: string
  name: string
  description: string
  estimatedCost: string
}

interface DestinationData {
  iata: string
  city: string
  country: string
  flag: string
  timezone: string
  weather: WeatherCondition
  safetyScore: number
  disruptionIndex: number
  advisoryLevel: 'none' | 'low' | 'moderate' | 'high'
  advisoryNotes: string[]
  emergencyContacts: EmergencyContact[]
  transportation: TransportSuggestion[]
  culturalTips: string[]
  topAlternatives: string[]
}

const badgeVariantMap: Record<string, 'success' | 'warning' | 'danger'> = {
  none: 'success',
  low: 'success',
  moderate: 'warning',
  high: 'danger',
}

const defaultCodes = [
  'DXB', 'DEL', 'LHR', 'JFK', 'NRT', 'SIN', 'BKK', 'FRA',
  'CDG', 'AMS', 'BOM', 'SYD', 'HKG', 'ICN', 'LAX', 'AUH',
  'IST', 'DOH', 'MAD', 'FCO', 'ATL', 'HND', 'KUL', 'MNL',
]

// ─── Landmark data for VR Preview ────────────────────────

interface Landmark { name: string; emoji: string; desc: string; lat: number; lng: number }
interface DestinationLandmarks { vibe: string; bestFor: string[]; landmarks: Landmark[] }

const LANDMARKS: Record<string, DestinationLandmarks> = {
  DXB: { vibe: 'Ultra-modern luxury meets Arabian heritage', bestFor: ['Shopping', 'Architecture', 'Desert safari', 'Fine dining'],
    landmarks: [{ name: 'Burj Khalifa', emoji: '🏙️', desc: "World's tallest building at 828 m", lat: 25.1972, lng: 55.2744 }, { name: 'Dubai Mall', emoji: '🛍️', desc: 'Largest shopping mall on Earth', lat: 25.1984, lng: 55.2795 }, { name: 'Palm Jumeirah', emoji: '🌴', desc: 'Iconic palm-shaped artificial island', lat: 25.1124, lng: 55.1390 }] },
  DEL: { vibe: 'Ancient history, vibrant chaos, incredible food', bestFor: ['Heritage sites', 'Street food', 'Bazaars', 'Museums'],
    landmarks: [{ name: 'India Gate', emoji: '🏛️', desc: 'War memorial on the grand Rajpath', lat: 28.6129, lng: 77.2295 }, { name: 'Red Fort', emoji: '🏯', desc: 'Mughal-era UNESCO World Heritage fortress', lat: 28.6562, lng: 77.2410 }, { name: 'Qutub Minar', emoji: '🗼', desc: '73-m tall minaret from the 12th century', lat: 28.5245, lng: 77.1855 }] },
  LHR: { vibe: 'Royal history, world-class arts, iconic skyline', bestFor: ['Museums', 'Theatre', 'Royal parks', 'Pubs'],
    landmarks: [{ name: 'Tower of London', emoji: '🏰', desc: 'Historic castle on the River Thames', lat: 51.5081, lng: -0.0759 }, { name: 'Buckingham Palace', emoji: '👑', desc: 'Official residence of the British monarch', lat: 51.5014, lng: -0.1419 }, { name: 'London Eye', emoji: '🎡', desc: '135-m observation wheel on the South Bank', lat: 51.5033, lng: -0.1197 }] },
  JFK: { vibe: 'The city that never sleeps — energy, art and ambition', bestFor: ['Skyline', 'Broadway', 'Food scene', 'Museums'],
    landmarks: [{ name: 'Times Square', emoji: '🌃', desc: 'The neon-lit crossroads of the world', lat: 40.7580, lng: -73.9855 }, { name: 'Central Park', emoji: '🌿', desc: '843-acre urban oasis in Manhattan', lat: 40.7851, lng: -73.9683 }, { name: 'Statue of Liberty', emoji: '🗽', desc: 'Iconic symbol of freedom in New York Harbor', lat: 40.6892, lng: -74.0445 }] },
  NRT: { vibe: 'Graceful tradition meets cutting-edge innovation', bestFor: ['Temples', 'Anime culture', 'Cherry blossom', 'Ramen'],
    landmarks: [{ name: 'Senso-ji Temple', emoji: '⛩️', desc: "Tokyo's oldest temple in Asakusa", lat: 35.7148, lng: 139.7967 }, { name: 'Tokyo Skytree', emoji: '📡', desc: "World's tallest tower at 634 m", lat: 35.7101, lng: 139.8107 }, { name: 'Shinjuku Gyoen', emoji: '🌸', desc: 'Stunning garden famous for cherry blossoms', lat: 35.6851, lng: 139.7100 }] },
  SIN: { vibe: 'Garden city — spotless, multicultural and futuristic', bestFor: ['Food tourism', 'Gardens by the Bay', 'Night safari', 'Clean streets'],
    landmarks: [{ name: 'Marina Bay Sands', emoji: '🌊', desc: 'Iconic infinity pool atop the hotel', lat: 1.2834, lng: 103.8607 }, { name: 'Gardens by the Bay', emoji: '🌿', desc: 'Supertree Grove with nightly light shows', lat: 1.2816, lng: 103.8636 }, { name: 'Merlion Park', emoji: '🦁', desc: "Singapore's mascot fountain overlooking Marina Bay", lat: 1.2868, lng: 103.8545 }] },
  BKK: { vibe: 'Temples, tuk-tuks, street food paradise', bestFor: ['Street food', 'Temples', 'Nightlife', 'Shopping'],
    landmarks: [{ name: 'Grand Palace', emoji: '🏯', desc: 'Stunning royal complex and Wat Phra Kaew', lat: 13.7500, lng: 100.4913 }, { name: 'Wat Arun', emoji: '⛩️', desc: 'Temple of Dawn rising over the Chao Phraya', lat: 13.7437, lng: 100.4888 }, { name: 'Chatuchak Market', emoji: '🛒', desc: "World's largest weekend market with 15,000 stalls", lat: 13.7999, lng: 100.5506 }] },
  FRA: { vibe: 'Finance and fairytales — banking hub with medieval old town', bestFor: ['Römerberg', 'Apple wine', 'Sachsenhausen', 'Day trips'],
    landmarks: [{ name: 'Römerberg', emoji: '🏘️', desc: 'Medieval half-timbered heart of the old city', lat: 50.1107, lng: 8.6820 }, { name: 'Frankfurt Cathedral', emoji: '⛪', desc: 'Gothic cathedral where emperors were crowned', lat: 50.1107, lng: 8.6840 }, { name: 'Städel Museum', emoji: '🖼️', desc: '700 years of European fine art', lat: 50.1046, lng: 8.6832 }] },
  CDG: { vibe: 'Romance, haute cuisine and revolutionary culture', bestFor: ['Art', 'Fashion', 'Cuisine', 'Romance'],
    landmarks: [{ name: 'Eiffel Tower', emoji: '🗼', desc: "Gustave Eiffel's 330-m iron landmark", lat: 48.8583, lng: 2.2945 }, { name: 'Louvre Museum', emoji: '🏛️', desc: 'Home to the Mona Lisa and 35,000 artworks', lat: 48.8606, lng: 2.3376 }, { name: 'Montmartre', emoji: '🎨', desc: "Hilltop artists' quarter with Sacré-Cœur", lat: 48.8867, lng: 2.3431 }] },
  AMS: { vibe: 'Canals, cycles, tulips and Golden Age masterpieces', bestFor: ['Canals', 'Museums', 'Cycling', 'Cheese markets'],
    landmarks: [{ name: 'Anne Frank House', emoji: '🏠', desc: 'Moving wartime hideaway on the Prinsengracht', lat: 52.3752, lng: 4.8840 }, { name: 'Rijksmuseum', emoji: '🖼️', desc: 'Rembrandt and Vermeer masterpieces', lat: 52.3600, lng: 4.8852 }, { name: 'Jordaan Canals', emoji: '🚤', desc: '17th-century canal ring — UNESCO World Heritage', lat: 52.3751, lng: 4.8814 }] },
  BOM: { vibe: 'Bollywood, colonial grandeur and the best street food in India', bestFor: ['Street food', 'Bollywood', 'Beaches', 'Art Deco'],
    landmarks: [{ name: 'Gateway of India', emoji: '🏛️', desc: 'Basalt arch monument on Apollo Bunder', lat: 18.9220, lng: 72.8347 }, { name: 'Chhatrapati Shivaji Terminus', emoji: '🚂', desc: 'Victorian Gothic railway station and UNESCO site', lat: 18.9398, lng: 72.8351 }, { name: 'Marine Drive', emoji: '🌊', desc: "Curved sea boulevard known as the Queen's Necklace", lat: 18.9436, lng: 72.8232 }] },
  SYD: { vibe: 'Harbour city with sunshine, surf and world-famous icons', bestFor: ['Beaches', 'Harbour cruises', 'Opera House', 'Bondi'],
    landmarks: [{ name: 'Sydney Opera House', emoji: '🎭', desc: "Jorn Utzon's UNESCO-listed masterpiece", lat: -33.8568, lng: 151.2153 }, { name: 'Sydney Harbour Bridge', emoji: '🌉', desc: 'Climb to 134 m above the harbour', lat: -33.8523, lng: 151.2108 }, { name: 'Bondi Beach', emoji: '🏄', desc: 'Iconic crescent of golden sand and surf culture', lat: -33.8915, lng: 151.2767 }] },
  HKG: { vibe: 'Vertical city — night markets, dim sum and harbour views', bestFor: ['Dim sum', 'Victoria Peak', 'Night markets', 'Tram rides'],
    landmarks: [{ name: 'Victoria Peak', emoji: '⛰️', desc: 'Panoramic views over the whole city skyline', lat: 22.2793, lng: 114.1598 }, { name: 'Temple Street Night Market', emoji: '🌙', desc: 'Bargains, fortune tellers and street food', lat: 22.3108, lng: 114.1695 }, { name: 'Wong Tai Sin Temple', emoji: '🏮', desc: 'Famous Taoist shrine known for wish-granting', lat: 22.3425, lng: 114.1934 }] },
  ICN: { vibe: 'Tradition, K-pop culture and futuristic infrastructure', bestFor: ['K-pop', 'Palaces', 'BBQ', 'Shopping'],
    landmarks: [{ name: 'Gyeongbokgung Palace', emoji: '🏯', desc: 'Grand Joseon dynasty palace from 1395', lat: 37.5776, lng: 126.9770 }, { name: 'Bukchon Hanok Village', emoji: '🏘️', desc: 'Traditional Korean hanok houses in Seoul', lat: 37.5828, lng: 126.9840 }, { name: 'N Seoul Tower', emoji: '📡', desc: 'Fortress hill tower with panoramic city views', lat: 37.5512, lng: 126.9882 }] },
  LAX: { vibe: 'Sun, surf, Hollywood and the American dream', bestFor: ['Hollywood', 'Beaches', 'Theme parks', 'Live music'],
    landmarks: [{ name: 'Santa Monica Pier', emoji: '🎠', desc: 'Pacific Park Ferris wheel at the end of Route 66', lat: 34.0098, lng: -118.4959 }, { name: 'Hollywood Sign', emoji: '🎬', desc: 'Iconic letters on Mount Lee — hike for the view', lat: 34.1341, lng: -118.3215 }, { name: 'Getty Center', emoji: '🏛️', desc: 'Hilltop museum with stunning city and ocean views', lat: 34.0780, lng: -118.4741 }] },
  AUH: { vibe: 'Grand mosques, Formula 1 and island luxury', bestFor: ['Sheikh Zayed Mosque', 'F1 circuit', 'Beaches', 'Falconry'],
    landmarks: [{ name: 'Sheikh Zayed Grand Mosque', emoji: '🕌', desc: "The world's third-largest mosque — luminous white marble", lat: 24.4128, lng: 54.4746 }, { name: 'Louvre Abu Dhabi', emoji: '🖼️', desc: 'Jean Nouvel\'s iconic "rain of light" dome', lat: 24.5334, lng: 54.3985 }, { name: 'Yas Island', emoji: '🏎️', desc: 'Ferrari World and home of the Abu Dhabi Grand Prix', lat: 24.4870, lng: 54.6080 }] },
  IST: { vibe: 'Where East meets West — history layered over history', bestFor: ['Hagia Sophia', 'Grand Bazaar', 'Bosphorus cruises', 'Baklava'],
    landmarks: [{ name: 'Hagia Sophia', emoji: '🕌', desc: 'Byzantine masterpiece turned mosque, 537 AD', lat: 41.0086, lng: 28.9802 }, { name: 'Grand Bazaar', emoji: '🏪', desc: "4,000 shops in one of the world's oldest covered markets", lat: 41.0107, lng: 28.9680 }, { name: 'Topkapi Palace', emoji: '👑', desc: 'Ottoman imperial palace and treasury', lat: 41.0115, lng: 28.9841 }] },
  DOH: { vibe: 'Futuristic skyline rising from the desert on the Gulf', bestFor: ['Museums', 'Souq Waqif', 'Desert dunes', 'Architecture'],
    landmarks: [{ name: 'Museum of Islamic Art', emoji: '🏛️', desc: "I.M. Pei's stunning waterfront museum", lat: 25.2901, lng: 51.5348 }, { name: 'Souq Waqif', emoji: '🏪', desc: 'Traditional market with spices, falcons and shisha', lat: 25.2877, lng: 51.5316 }, { name: 'The Corniche', emoji: '🌊', desc: '7-km waterfront promenade with spectacular skyline views', lat: 25.3018, lng: 51.5178 }] },
  MAD: { vibe: 'Royal palaces, Prado masterpieces and late-night tapas', bestFor: ['Prado Museum', 'Tapas crawls', 'Flamenco', 'El Retiro Park'],
    landmarks: [{ name: 'Royal Palace of Madrid', emoji: '🏰', desc: "Europe's largest royal palace in continuous use", lat: 40.4180, lng: -3.7143 }, { name: 'Prado Museum', emoji: '🖼️', desc: 'Velázquez, Goya and El Greco under one roof', lat: 40.4138, lng: -3.6921 }, { name: 'Retiro Park', emoji: '🌿', desc: 'Beautiful 125-ha park with a boating lake', lat: 40.4153, lng: -3.6844 }] },
  FCO: { vibe: 'Eternal city — 2,700 years of history at every corner', bestFor: ['Colosseum', 'Vatican', 'Gelato', 'Piazzas'],
    landmarks: [{ name: 'Colosseum', emoji: '🏛️', desc: '70,000-seat amphitheatre of the Roman Empire', lat: 41.8902, lng: 12.4922 }, { name: 'Vatican City', emoji: '⛪', desc: "St Peter's Basilica and Sistine Chapel", lat: 41.9029, lng: 12.4534 }, { name: 'Trevi Fountain', emoji: '⛲', desc: 'Baroque masterpiece — toss a coin, make a wish', lat: 41.9009, lng: 12.4834 }] },
  ATL: { vibe: 'Birthplace of the Civil Rights Movement and Coca-Cola', bestFor: ['History', 'Aquarium', 'Music scene', 'Southern food'],
    landmarks: [{ name: 'Georgia Aquarium', emoji: '🐋', desc: 'Largest aquarium in the Western Hemisphere', lat: 33.7636, lng: -84.3950 }, { name: 'MLK National Historic Site', emoji: '✊', desc: 'Birth home and legacy of Martin Luther King Jr.', lat: 33.7551, lng: -84.3721 }, { name: 'Centennial Olympic Park', emoji: '🏅', desc: 'Hub of the 1996 Olympics with famous fountain', lat: 33.7607, lng: -84.3923 }] },
  HND: { vibe: 'Tradition and technology harmonised in perfect balance', bestFor: ['Tsukiji market', 'Shibuya', 'Sumo wrestling', 'Night food tours'],
    landmarks: [{ name: 'Senso-ji Temple', emoji: '⛩️', desc: 'Oldest temple in Tokyo with giant lantern gate', lat: 35.7148, lng: 139.7967 }, { name: 'Shibuya Crossing', emoji: '🚦', desc: "World's busiest pedestrian crossing — pure spectacle", lat: 35.6595, lng: 139.7004 }, { name: 'Meiji Shrine', emoji: '🌲', desc: 'Serene Shinto shrine in a forested enclave', lat: 35.6763, lng: 139.6993 }] },
  KUL: { vibe: 'Petronas towers, street food capitals and rainforest at the door', bestFor: ['Food tour', 'Batu Caves', 'Shopping', 'Nightlife'],
    landmarks: [{ name: 'Petronas Twin Towers', emoji: '🏙️', desc: "World's tallest twin towers at 452 m", lat: 3.1578, lng: 101.7119 }, { name: 'Batu Caves', emoji: '⛰️', desc: 'Hindu temple complex inside limestone hills', lat: 3.2379, lng: 101.6840 }, { name: 'Central Market', emoji: '🏪', desc: 'Heritage arts hub with local craft and batik', lat: 3.1451, lng: 101.6969 }] },
  MNL: { vibe: 'Warm people, Spanish colonial heritage and island gateway', bestFor: ['Intramuros', 'Island hopping', 'Street food', 'Nightlife'],
    landmarks: [{ name: 'Intramuros', emoji: '🏯', desc: '16th-century Spanish walled city in the heart of Manila', lat: 14.5921, lng: 120.9748 }, { name: 'Rizal Park', emoji: '🌿', desc: 'Historic 58-ha urban park and national monument', lat: 14.5831, lng: 120.9787 }, { name: 'San Agustin Church', emoji: '⛪', desc: 'Oldest stone church in the Philippines — UNESCO site', lat: 14.5892, lng: 120.9728 }] },
}

function getStreetViewUrl(lat: number, lng: number): string {
  return `https://maps.google.com/maps?q=&layer=c&cbll=${lat},${lng}&cbp=12,0,0,0,0&output=svembed`
}
function getGoogleMapsUrl(lat: number, lng: number, name: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}&center=${lat},${lng}`
}

// ─── VR Destination Preview Card ─────────────────────────

function VRPreviewCard({ destination }: { destination: DestinationData }) {
  const data = LANDMARKS[destination.iata]
  const [activeLandmark, setActiveLandmark] = useState(0)
  const [showEmbed, setShowEmbed] = useState(false)
  if (!data) return null
  const landmark = data.landmarks[activeLandmark]
  return (
    <Card variant="default" className="overflow-hidden">
      <div className="relative bg-gradient-to-br from-indigo-950 via-neutral-900 to-neutral-950 p-6 pb-4">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-10 left-1/2 h-40 w-80 -translate-x-1/2 rounded-full bg-indigo-600/10 blur-3xl" />
        </div>
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-neutral-800/80 text-3xl shadow-inner">
              {destination.flag}
              <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px]">🥽</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-neutral-100">Virtual Destination Preview</h2>
                <Badge variant="brand" className="text-[10px]">VR Preview</Badge>
              </div>
              <p className="mt-0.5 text-xs text-neutral-400">{destination.city}, {destination.country}</p>
              <p className="mt-1 text-[11px] italic text-indigo-300">"{data.vibe}"</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            {data.bestFor.map(b => (
              <span key={b} className="rounded-full bg-neutral-800 px-2 py-0.5 text-[10px] text-neutral-400">{b}</span>
            ))}
          </div>
        </div>
        <div className="relative mt-5 flex flex-wrap gap-2">
          {data.landmarks.map((l, i) => (
            <button key={l.name} onClick={() => { setActiveLandmark(i); setShowEmbed(false) }}
              className={cn('flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all',
                i === activeLandmark ? 'border-indigo-500/50 bg-indigo-600/20 text-indigo-300' : 'border-neutral-700 bg-neutral-800/50 text-neutral-400 hover:border-neutral-600 hover:text-neutral-300')}>
              <span>{l.emoji}</span><span>{l.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="p-4 pt-0">
        {showEmbed ? (
          <div className="relative mt-4 overflow-hidden rounded-2xl border border-indigo-500/20">
            <div className="flex items-center justify-between bg-neutral-800/80 px-4 py-2">
              <div className="flex items-center gap-2 text-xs text-neutral-300">
                <span>🥽</span><span>Street View — {landmark.name}</span>
              </div>
              <button onClick={() => setShowEmbed(false)} className="text-xs text-neutral-500 hover:text-neutral-300">✕ Close</button>
            </div>
            <iframe src={getStreetViewUrl(landmark.lat, landmark.lng)} className="h-64 w-full sm:h-80"
              loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade"
              title={`Street View of ${landmark.name}`} />
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-4 sm:flex-row">
            <div className="flex flex-1 flex-col gap-3 rounded-2xl border border-neutral-800 bg-neutral-800/50 p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600/15 text-2xl">{landmark.emoji}</span>
                <div>
                  <p className="text-sm font-semibold text-neutral-100">{landmark.name}</p>
                  <p className="text-xs text-neutral-400">{landmark.desc}</p>
                </div>
              </div>
              <div className="mt-auto flex gap-2">
                <button onClick={() => setShowEmbed(true)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-600/15 py-2 text-xs font-semibold text-indigo-300 transition-colors hover:bg-indigo-600/25">
                  🥽 Open Street View
                </button>
                <a href={getGoogleMapsUrl(landmark.lat, landmark.lng, landmark.name)} target="_blank" rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-800 px-3 py-2 text-xs font-medium text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-300">
                  🗺️ Maps
                </a>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:w-44">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">More to explore</p>
              {data.landmarks.filter((_, i) => i !== activeLandmark).map((l) => (
                <button key={l.name} onClick={() => setActiveLandmark(data.landmarks.indexOf(l))}
                  className="flex items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-800/50 p-2.5 text-left transition-all hover:border-neutral-700">
                  <span className="text-lg">{l.emoji}</span>
                  <div>
                    <p className="text-xs font-medium text-neutral-200">{l.name}</p>
                    <p className="text-[10px] text-neutral-500 line-clamp-1">{l.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}

// ─── AI Destination Concierge ─────────────────────────────

interface ConciergeMessage { role: 'user' | 'assistant'; text: string }

const QUICK_QUESTIONS = [
  'What should I pack?', 'Local phrases to know?', 'Best food to try?',
  'How to get to the city from the airport?', 'Is it safe for solo travellers?', 'What to wear?',
]

function ConciergePanel({ destination }: { destination: DestinationData }) {
  const [messages, setMessages] = useState<ConciergeMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function ask(question: string) {
    if (!question.trim() || loading) return
    const q = question.trim()
    setMessages(prev => [...prev, { role: 'user', text: q }])
    setInput('')
    setLoading(true)
    try {
      const res = await fetch('/api/destination-concierge', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: destination.city, country: destination.country, iata: destination.iata, question: q,
          context: { safetyScore: destination.safetyScore, advisoryLevel: destination.advisoryLevel,
            weather: `${destination.weather.temperature}°C, ${destination.weather.summary}`,
            culturalTips: destination.culturalTips },
        }),
      })
      const json = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', text: json.success ? json.data.answer : 'Sorry, I could not fetch an answer right now.' }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', text: 'Connection error. Please try again.' }])
    } finally { setLoading(false) }
  }

  return (
    <Card variant="default">
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600/20 text-sm">🤖</div>
          <CardTitle>AI Destination Concierge</CardTitle>
          <Badge variant="brand" className="text-[10px] ml-auto">Groq AI</Badge>
        </div>
        <CardDescription>Ask anything about {destination.city} — powered by Llama 3.3 70B</CardDescription>
      </CardHeader>
      <CardContent>
        {messages.length === 0 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {QUICK_QUESTIONS.map(q => (
              <button key={q} onClick={() => ask(q)}
                className="rounded-full border border-neutral-700 bg-neutral-800/60 px-3 py-1 text-[11px] text-neutral-400 transition-colors hover:border-indigo-500/40 hover:bg-indigo-600/10 hover:text-indigo-300">
                {q}
              </button>
            ))}
          </div>
        )}
        {messages.length > 0 && (
          <div className="mb-4 max-h-64 space-y-3 overflow-y-auto">
            {messages.map((m, i) => (
              <div key={i} className={cn('flex gap-2', m.role === 'user' ? 'flex-row-reverse' : '')}>
                <div className={cn('flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                  m.role === 'assistant' ? 'bg-indigo-600/20 text-indigo-400' : 'bg-neutral-700 text-neutral-300')}>
                  {m.role === 'assistant' ? 'AI' : 'Y'}
                </div>
                <div className={cn('max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed',
                  m.role === 'assistant' ? 'rounded-tl-sm bg-neutral-800 text-neutral-300' : 'rounded-tr-sm bg-indigo-600 text-white')}>
                  {m.text.split('\n').map((line, li) => (
                    <p key={li} className={line === '' ? 'mt-1.5' : ''}>
                      {line.replace(/^\*\s/, '• ').split(/(\*\*.*?\*\*)/).map((seg, si) => {
                        const b = seg.match(/^\*\*(.*?)\*\*$/)
                        return b ? <strong key={si}>{b[1]}</strong> : <span key={si}>{seg}</span>
                      })}
                    </p>
                  ))}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600/20 text-[10px] font-bold text-indigo-400">AI</div>
                <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm bg-neutral-800 px-3 py-2">
                  {[0,1,2].map(i => <span key={i} className="h-1.5 w-1.5 rounded-full bg-neutral-500 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
        <div className="flex gap-2">
          <input className="input flex-1 text-xs" placeholder={`Ask about ${destination.city}…`}
            value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') ask(input) }} disabled={loading} />
          <button onClick={() => ask(input)} disabled={!input.trim() || loading}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-500 disabled:opacity-40">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── TBO Hotel Search ───────────────────────────────────

interface TBOHotel {
  hotelCode: string
  hotelName: string
  address: string
  city: string
  rating: number
  minPrice: number
  currency: string
  amenities: string[]
  refundable: boolean
  cancellationPolicy: string
  isCurated?: boolean
}

function StarRating({ n }: { n: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} className={cn('h-3 w-3', i < n ? 'text-amber-400' : 'text-neutral-700')} fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  )
}

function HotelSearchPanel({ destination }: { destination: DestinationData }) {
  const tomorrow  = new Date(); tomorrow.setDate(tomorrow.getDate() + 1)
  const dayAfter  = new Date(); dayAfter.setDate(dayAfter.getDate() + 2)
  const fmt = (d: Date) => d.toISOString().slice(0, 10)

  const [checkIn,  setCheckIn]  = useState(fmt(tomorrow))
  const [checkOut, setCheckOut] = useState(fmt(dayAfter))
  const [adults,   setAdults]   = useState(1)
  const [hotels,   setHotels]   = useState<TBOHotel[] | null>(null)
  const [loading,  setLoading]  = useState(false)
  const [isFallback, setIsFallback] = useState(false)
  const [error,    setError]    = useState<string | null>(null)

  async function search() {
    setLoading(true); setError(null)
    try {
      const res = await fetch('/api/tbo-hotels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ iata: destination.iata, checkIn, checkOut, adults }),
      })
      const json = await res.json()
      if (!json.success) { setError(json.error ?? 'Search failed'); return }
      setHotels(json.data.hotels)
      setIsFallback(json.isFallback ?? false)
    } catch { setError('Network error — please try again.') }
    finally { setLoading(false) }
  }

  // currency symbol helper
  const sym = (c: string) => c === 'INR' ? '₹' : c === 'AED' ? 'AED ' : c === 'USD' ? '$' : c + ' '

  return (
    <Card variant="default">
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 text-sm">🏨</div>
          <CardTitle>Hotel Search</CardTitle>
          <Badge variant="success" className="ml-auto text-[10px]">TBO Hotels</Badge>
        </div>
        <CardDescription>Live rates via TBO Hotel API for {destination.city}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Search controls */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-widest text-neutral-500">Check-in</label>
            <input type="date" className="input w-full text-xs" value={checkIn}
              onChange={e => setCheckIn(e.target.value)} min={fmt(tomorrow)} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-widest text-neutral-500">Check-out</label>
            <input type="date" className="input w-full text-xs" value={checkOut}
              onChange={e => setCheckOut(e.target.value)} min={checkIn} />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-widest text-neutral-500">Adults</label>
            <select className="input w-full text-xs" value={adults} onChange={e => setAdults(Number(e.target.value))}>
              {[1,2,3,4].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={search} disabled={loading}
              className="btn btn-primary w-full flex items-center justify-center gap-1.5 text-xs disabled:opacity-50">
              {loading
                ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                : <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>}
              Search
            </button>
          </div>
        </div>

        {error && <p className="mt-3 text-xs text-red-400">{error}</p>}

        {/* Results */}
        {hotels && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-neutral-400">{hotels.length} hotel{hotels.length !== 1 ? 's' : ''} found</p>
              {isFallback
                ? <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-400">Curated suggestions</span>
                : <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-400">● Live TBO prices</span>}
            </div>
            {hotels.map((h) => (
              <div key={h.hotelCode}
                className="flex flex-col gap-2 rounded-2xl border border-neutral-800 bg-neutral-800/40 p-4 transition-colors hover:border-neutral-700">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold text-neutral-100">{h.hotelName}</p>
                    <p className="mt-0.5 text-[11px] text-neutral-500 truncate">{h.address}</p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <StarRating n={h.rating} />
                      {h.refundable && (
                        <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">Free cancel</span>
                      )}
                    </div>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="text-base font-bold text-neutral-100">{sym(h.currency)}{h.minPrice.toLocaleString()}</p>
                    <p className="text-[10px] text-neutral-500">per night</p>
                  </div>
                </div>
                {h.amenities.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {h.amenities.slice(0, 5).map((a, i) => (
                      <span key={i} className="rounded-full bg-neutral-700/60 px-2 py-0.5 text-[10px] text-neutral-400">{a}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Safety score badge ──────────────────────────────────

function SafetyScoreBadge({ score }: { score: number }) {
  const color = score >= 80 ? 'text-emerald-400' : score >= 60 ? 'text-amber-400' : 'text-red-400'
  const bg = score >= 80 ? 'bg-emerald-500/15' : score >= 60 ? 'bg-amber-500/15' : 'bg-red-500/15'
  const label = score >= 80 ? 'Safe' : score >= 60 ? 'Moderate' : 'Caution'

  return (
    <div className={cn('flex items-center gap-2 rounded-xl px-3 py-2', bg)}>
      <span className={cn('text-2xl font-bold', color)}>{score}</span>
      <div>
        <p className={cn('text-xs font-semibold', color)}>{label}</p>
        <p className="text-[10px] text-neutral-400">Safety score</p>
      </div>
    </div>
  )
}

// ─── Main page ───────────────────────────────────────────

export default function DestinationIntelligencePage() {
  const [query, setQuery] = useState('')
  const [destinations, setDestinations] = useState<DestinationData[]>([])
  const [selected, setSelected] = useState<DestinationData | null>(null)
  const [loading, setLoading] = useState(true)

  // Load default destinations on mount
  useEffect(() => {
    async function loadDefaults() {
      setLoading(true)
      try {
        const results = await Promise.all(
          defaultCodes.map(async (iata) => {
            const res = await fetch('/api/destination-analysis', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ iata }),
            })
            const json = await res.json()
            return json.success ? json.data as DestinationData : null
          })
        )
        const valid = results.filter((d): d is DestinationData => d !== null)
        setDestinations(valid)
        if (valid.length > 0) setSelected(valid[0])
      } catch {
        // fallback — keep empty
      } finally {
        setLoading(false)
      }
    }
    loadDefaults()
  }, [])

  // Search handler — merges new results into existing list (no replace)
  const handleSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) return
    try {
      const res = await fetch('/api/destination-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q.trim() }),
      })
      const json = await res.json()
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        // Merge search results in; don't wipe the existing list
        setDestinations(prev => {
          const existing = new Set(prev.map((d: DestinationData) => d.iata))
          const fresh = (json.data as DestinationData[]).filter(d => !existing.has(d.iata))
          return [...prev, ...fresh]
        })
        setSelected(json.data[0])
      }
    } catch {
      // silent
    }
  }, [])

  const filtered = query.trim().length > 0
    ? destinations.filter(d =>
        d.city.toLowerCase().includes(query.toLowerCase()) ||
        d.iata.toLowerCase().includes(query.toLowerCase()) ||
        d.country.toLowerCase().includes(query.toLowerCase())
      )
    : destinations

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-heading font-bold text-neutral-100">Destination Intelligence</h1>
        <p className="mt-1.5 text-body text-neutral-400">
          Safety scores, emergency contacts, transport options, and cultural tips for every destination.
        </p>
      </div>

      {/* Search */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-md">
          <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            className="input pl-10"
            placeholder="Search city or IATA code…"
            value={query}
            onChange={e => {
              setQuery(e.target.value)
              if (e.target.value.length >= 2) handleSearch(e.target.value)
            }}
            aria-label="Search destinations"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-800 border-t-brand-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* List */}
          <div className="space-y-3 max-h-[600px] overflow-y-auto">
            {filtered.map(dest => (
              <button
                key={dest.iata}
                onClick={() => setSelected(dest)}
                className={cn(
                  'flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-200',
                  selected?.iata === dest.iata
                    ? 'border-indigo-500/30 bg-indigo-500/15 shadow-soft'
                    : 'border-neutral-800 bg-neutral-800/70 hover:border-neutral-300 hover:shadow-soft'
                )}
              >
                <span className="text-2xl" role="img" aria-label={dest.country}>{dest.flag}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-detail font-semibold text-neutral-100">{dest.city}</p>
                  <p className="text-caption text-neutral-400">{dest.iata} · {dest.country}</p>
                </div>
                <Badge variant={badgeVariantMap[dest.advisoryLevel]} className="flex-shrink-0">
                  {dest.advisoryLevel}
                </Badge>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="rounded-xl border border-dashed border-neutral-800 py-8 text-center text-sm text-neutral-400">
                No destinations found
              </p>
            )}
          </div>

          {/* Detail panel */}
          {selected && (
            <div className="space-y-4 lg:col-span-2">
              {/* Header card */}
              <Card variant="default">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-4xl" role="img" aria-label={selected.country}>{selected.flag}</span>
                    <div>
                      <h2 className="text-title font-bold text-neutral-100">{selected.city}</h2>
                      <p className="text-detail text-neutral-400">{selected.iata} · {selected.country}</p>
                      <p className="text-caption text-neutral-400">{selected.timezone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <SafetyScoreBadge score={selected.safetyScore} />
                    <Badge variant={badgeVariantMap[selected.advisoryLevel]} dot className="text-sm px-3 py-1.5">
                      {selected.advisoryLevel.charAt(0).toUpperCase() + selected.advisoryLevel.slice(1)} advisory
                    </Badge>
                  </div>
                </div>
              </Card>

              <div className="grid grid-cols-2 gap-4">
                {/* Weather */}
                <Card variant="muted">
                  <CardHeader>
                    <CardTitle>Current Weather</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{selected.weather.icon}</span>
                      <p className="text-3xl font-bold text-neutral-100">{selected.weather.temperature}°C</p>
                    </div>
                    <p className="mt-1 text-sm text-neutral-400">{selected.weather.summary}</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-neutral-400">
                      <span>Humidity: {selected.weather.humidity}%</span>
                      <span>Wind: {selected.weather.windSpeed} km/h</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Disruption index */}
                <Card variant="muted">
                  <CardHeader>
                    <CardTitle>Disruption Index</CardTitle>
                    <CardDescription>Airport & airspace congestion</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className={cn('text-3xl font-bold', selected.disruptionIndex >= 50 ? 'text-amber-400' : 'text-emerald-400')}>
                      {selected.disruptionIndex}
                      <span className="text-sm font-normal text-neutral-400"> / 100</span>
                    </p>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
                      <div
                        className={cn('h-full rounded-full', selected.disruptionIndex >= 50 ? 'bg-amber-400' : 'bg-emerald-400')}
                        style={{ width: `${selected.disruptionIndex}%` }}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Emergency contacts */}
              <Card variant="default">
                <CardHeader>
                  <CardTitle>Emergency Contacts</CardTitle>
                  <CardDescription>Local emergency numbers for {selected.country}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {selected.emergencyContacts.map((contact) => (
                      <div key={contact.service} className="flex items-center justify-between rounded-xl bg-neutral-800 p-3">
                        <div>
                          <p className="text-sm font-medium text-neutral-100">{contact.service}</p>
                          {contact.notes && <p className="text-xs text-neutral-400">{contact.notes}</p>}
                        </div>
                        <a
                          href={`tel:${contact.number}`}
                          className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
                        >
                          {contact.number}
                        </a>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Transportation */}
              <Card variant="default">
                <CardHeader>
                  <CardTitle>Getting Around</CardTitle>
                  <CardDescription>Transport from {selected.iata} airport</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {selected.transportation.map((t) => (
                      <div key={t.name} className="flex items-start justify-between gap-4 rounded-xl border border-neutral-800 p-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="neutral" className="text-[10px]">{t.type}</Badge>
                            <p className="text-sm font-semibold text-neutral-100">{t.name}</p>
                          </div>
                          <p className="mt-1 text-xs text-neutral-400">{t.description}</p>
                        </div>
                        <span className="flex-shrink-0 text-sm font-bold text-neutral-300">{t.estimatedCost}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Cultural tips */}
              <Card variant="default">
                <CardHeader>
                  <CardTitle>Cultural Tips</CardTitle>
                  <CardDescription>Know before you go</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {selected.culturalTips.map((tip, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-[10px] font-bold text-indigo-400">
                          {i + 1}
                        </span>
                        <span className="text-sm text-neutral-400">{tip}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              {/* VR Destination Preview */}
              <VRPreviewCard destination={selected} />

              {/* AI Destination Concierge */}
              <ConciergePanel destination={selected} />

              {/* Hotel Search */}
              <HotelSearchPanel destination={selected} />

              {/* Advisories */}
              <Card variant="default">
                <CardHeader>
                  <CardTitle>Travel Advisories</CardTitle>
                  <CardDescription>Entry requirements & notes</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {selected.advisoryNotes.map((note, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-sm text-neutral-400">{note}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              {/* Alternative airports */}
              {selected.topAlternatives.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-neutral-400">Alternative airports:</span>
                  {selected.topAlternatives.map(alt => (
                    <button
                      key={alt}
                      onClick={() => {
                        const found = destinations.find(d => d.iata === alt)
                        if (found) setSelected(found)
                      }}
                      className="rounded-lg border border-neutral-800 bg-neutral-800 px-2 py-1 text-xs font-medium text-neutral-400 hover:border-indigo-500/30 hover:bg-indigo-500/15 hover:text-indigo-400 transition-colors"
                    >
                      {alt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
