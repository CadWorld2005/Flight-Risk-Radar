/**
 * lib/supportEngine.ts
 *
 * Live Travel Support engine — provides AI-generated delay advice,
 * alternative route suggestions, nearby airport services, and
 * contextual chat responses.
 *
 * All data is deterministic (pattern-matched). No external API calls.
 * In production, this would integrate with an LLM and live flight data.
 */

import type {
  DelayAdvice,
  AlternativeRoute,
  NearbyService,
  SupportMessage,
} from "@/types";

// ─────────────────────────────────────────────────────────
// Delay advice generation
// ─────────────────────────────────────────────────────────

export type DelayReason =
  | "weather"
  | "technical"
  | "crew"
  | "congestion"
  | "security"
  | "unknown";

/**
 * Generates actionable delay advice based on the reason and duration.
 */
export function generateDelayAdvice(
  reason: DelayReason,
  estimatedDelayMinutes: number,
): DelayAdvice {
  const urgency: DelayAdvice["urgency"] =
    estimatedDelayMinutes >= 180
      ? "high"
      : estimatedDelayMinutes >= 60
        ? "medium"
        : "low";

  const baseSteps: string[] = [
    "Check the airline app or departure boards for the latest status updates.",
    "Keep your boarding pass and booking reference easily accessible.",
  ];

  const reasonSpecificSteps: Record<DelayReason, string[]> = {
    weather: [
      "Weather delays are outside the airline's control — compensation may be limited.",
      "Monitor weather radar for the destination; conditions often improve quickly.",
      "If the delay exceeds 3 hours, ask the airline about meal vouchers.",
    ],
    technical: [
      "Technical delays are the airline's responsibility — you may be entitled to compensation.",
      "Ask ground staff if a replacement aircraft is being sourced.",
      "Under EU261, delays over 3 hours on EU flights entitle you to €250–€600 compensation.",
    ],
    crew: [
      "Crew availability issues are the airline's responsibility.",
      "Ask if another crew has been assigned and for an updated departure time.",
      "You may be entitled to compensation if this causes a significant delay.",
    ],
    congestion: [
      "Airport/ATC congestion delays are typically resolved within 1–2 hours.",
      "Stay near the gate — once cleared, boarding may begin quickly.",
      "These delays rarely qualify for compensation as they're beyond airline control.",
    ],
    security: [
      "Security delays are usually brief. Follow all terminal announcements.",
      "If evacuation is ordered, leave all belongings and follow crew instructions.",
      "These delays are force majeure — compensation is not applicable.",
    ],
    unknown: [
      "Request a reason from the gate agent — the cause determines your rights.",
      "If the delay exceeds 2 hours, ask about meal and refreshment vouchers.",
      "Document the delay with photos of departure boards for future claims.",
    ],
  };

  const longDelaySteps =
    estimatedDelayMinutes >= 120
      ? [
          "For delays over 2 hours, you're typically entitled to refreshments.",
          "If the delay is overnight, the airline should provide hotel accommodation.",
        ]
      : [];

  const title =
    urgency === "high"
      ? `Significant delay (${estimatedDelayMinutes} min) — Immediate action required`
      : urgency === "medium"
        ? `Moderate delay (${estimatedDelayMinutes} min) — Stay prepared`
        : `Minor delay (${estimatedDelayMinutes} min) — Low impact expected`;

  return {
    title,
    steps: [...baseSteps, ...reasonSpecificSteps[reason], ...longDelaySteps],
    urgency,
  };
}

// ─────────────────────────────────────────────────────────
// Alternative routes (simulated dataset)
// ─────────────────────────────────────────────────────────

const alternativeRoutes: Record<string, AlternativeRoute[]> = {
  "DXB-DEL": [
    { flightCode: "AI995", airline: "Air India", departure: "14:30", arrival: "19:45", stops: 0, price: "$320", availableSeats: 12 },
    { flightCode: "6E42", airline: "IndiGo", departure: "16:15", arrival: "21:30", stops: 0, price: "$245", availableSeats: 8 },
    { flightCode: "SG412", airline: "SpiceJet", departure: "19:00", arrival: "00:20+1", stops: 0, price: "$210", availableSeats: 3 },
  ],
  "DXB-LHR": [
    { flightCode: "EK3", airline: "Emirates", departure: "14:40", arrival: "18:50", stops: 0, price: "$680", availableSeats: 15 },
    { flightCode: "BA108", airline: "British Airways", departure: "16:00", arrival: "20:25", stops: 0, price: "$620", availableSeats: 7 },
    { flightCode: "QR16", airline: "Qatar Airways", departure: "11:30", arrival: "19:45", stops: 1, price: "$490", availableSeats: 22 },
  ],
  "DEL-LHR": [
    { flightCode: "AI111", airline: "Air India", departure: "02:05", arrival: "07:30", stops: 0, price: "$580", availableSeats: 9 },
    { flightCode: "BA256", airline: "British Airways", departure: "09:30", arrival: "14:15", stops: 0, price: "$720", availableSeats: 11 },
    { flightCode: "EK511", airline: "Emirates", departure: "04:30", arrival: "14:55", stops: 1, price: "$445", availableSeats: 18 },
  ],
  "LHR-JFK": [
    { flightCode: "BA177", airline: "British Airways", departure: "08:30", arrival: "11:25", stops: 0, price: "$890", availableSeats: 6 },
    { flightCode: "VS3", airline: "Virgin Atlantic", departure: "11:00", arrival: "14:00", stops: 0, price: "$820", availableSeats: 14 },
    { flightCode: "AA107", airline: "American Airlines", departure: "15:30", arrival: "18:30", stops: 0, price: "$760", availableSeats: 20 },
  ],
};

/**
 * Returns alternative flights for a given origin–destination pair.
 */
export function getAlternativeRoutes(
  origin: string,
  destination: string,
): AlternativeRoute[] {
  const key = `${origin.toUpperCase()}-${destination.toUpperCase()}`;
  return alternativeRoutes[key] ?? [];
}

// ─────────────────────────────────────────────────────────
// Nearby airport services (simulated)
// ─────────────────────────────────────────────────────────

const airportServices: Record<string, NearbyService[]> = {
  DXB: [
    { name: "Emirates Lounge", type: "lounge", terminal: "T3", distance: "Gate B12", rating: 4.7, openNow: true },
    { name: "Shake Shack", type: "food", terminal: "T3", distance: "Concourse A", rating: 4.3, openNow: true },
    { name: "SnoozeCube", type: "rest", terminal: "T3", distance: "Concourse B", rating: 4.0, openNow: true },
    { name: "Dubai Duty Free", type: "shop", terminal: "T3", distance: "Concourse A", rating: 4.5, openNow: true },
    { name: "Airport Medical Center", type: "medical", terminal: "T3", distance: "Arrivals", rating: 4.2, openNow: true },
  ],
  LHR: [
    { name: "Plaza Premium Lounge", type: "lounge", terminal: "T5", distance: "Gate A10", rating: 4.1, openNow: true },
    { name: "Gordon Ramsay Plane Food", type: "food", terminal: "T5", distance: "Airside", rating: 4.4, openNow: true },
    { name: "YOTEL Air", type: "rest", terminal: "T4", distance: "Airside", rating: 3.9, openNow: true },
    { name: "World Duty Free", type: "shop", terminal: "T5", distance: "Departures", rating: 4.2, openNow: true },
    { name: "Heathrow Medical", type: "medical", terminal: "T5", distance: "Arrivals", rating: 4.0, openNow: true },
  ],
  DEL: [
    { name: "ITC Green Lounge", type: "lounge", terminal: "T3", distance: "Gate 13", rating: 4.0, openNow: true },
    { name: "Punjab Grill", type: "food", terminal: "T3", distance: "Food Court", rating: 4.2, openNow: true },
    { name: "Snooze Pods", type: "rest", terminal: "T3", distance: "Level 4", rating: 3.5, openNow: false },
    { name: "Delhi Duty Free", type: "shop", terminal: "T3", distance: "Departures", rating: 4.1, openNow: true },
  ],
  JFK: [
    { name: "Centurion Lounge", type: "lounge", terminal: "T4", distance: "Near Gate B20", rating: 4.6, openNow: true },
    { name: "Shake Shack", type: "food", terminal: "T4", distance: "Food Hall", rating: 4.3, openNow: true },
    { name: "TWA Hotel", type: "rest", terminal: "T5", distance: "Connected via walkway", rating: 4.5, openNow: true },
    { name: "JFK Medical Clinic", type: "medical", terminal: "T4", distance: "Arrivals", rating: 3.8, openNow: true },
  ],
};

/**
 * Returns nearby airport services for a given IATA code.
 */
export function getNearbyServices(iata: string): NearbyService[] {
  return airportServices[iata.toUpperCase()] ?? [
    { name: "Airport Information Desk", type: "shop", terminal: "Main", distance: "Arrivals", rating: 3.5, openNow: true },
  ];
}

// ─────────────────────────────────────────────────────────
// Chat response engine (pattern-matched)
// ─────────────────────────────────────────────────────────

interface ChatContext {
  origin?: string;
  destination?: string;
  flightNumber?: string;
}

interface ChatPattern {
  keywords: string[];
  response: (ctx: ChatContext) => string;
}

const chatPatterns: ChatPattern[] = [
  {
    keywords: ["cancel", "cancelled", "cancellation"],
    response: (ctx) =>
      `I'm sorry to hear about the cancellation${ctx.flightNumber ? ` of ${ctx.flightNumber}` : ""}. Here's what to do immediately:\n\n1. **Request a full refund or rebooking** at the airline counter or via their app.\n2. **Claim meal vouchers** if the delay exceeds 2 hours.\n3. **Document everything** — take photos of the cancellation notice and keep receipts.\n4. Under EU261/2004, you may be entitled to **€250–€600 compensation** depending on the route.\n\nWould you like me to find alternative flights${ctx.origin && ctx.destination ? ` from ${ctx.origin} to ${ctx.destination}` : ""}?`,
  },
  {
    keywords: ["delay", "delayed", "late", "waiting"],
    response: (ctx) =>
      `Flight delays can be stressful. Here are your options:\n\n1. **Check real-time status** on the airline app or FlightRadar24.\n2. If delayed 2+ hours, request **meal and refreshment vouchers**.\n3. If delayed 3+ hours (EU flights), you may be entitled to **compensation**.\n4. For overnight delays, the airline should provide **hotel accommodation**.\n\nWould you like delay advice specific to your situation?`,
  },
  {
    keywords: ["compensation", "claim", "refund", "money back"],
    response: () =>
      `Under EU Regulation EC 261/2004, you may be entitled to:\n\n• **€250** for flights under 1,500 km\n• **€400** for flights 1,500–3,500 km\n• **€600** for flights over 3,500 km\n\nThis applies if:\n- Your flight was delayed 3+ hours at arrival\n- Your flight was cancelled with less than 14 days' notice\n- You were denied boarding due to overbooking\n\nThe airline must pay unless the disruption was caused by **extraordinary circumstances** (e.g., severe weather, strikes).\n\nWould you like me to help you start a claim?`,
  },
  {
    keywords: ["alternative", "rebook", "another flight", "different flight"],
    response: (ctx) =>
      ctx.origin && ctx.destination
        ? `Let me search for alternative flights from **${ctx.origin}** to **${ctx.destination}**. I'll look for same-day options with available seats.\n\nIn the meantime, you can also:\n1. Check the airline counter for standby options\n2. Look at nearby airports as alternatives\n3. Consider a connecting flight if direct options are limited`
        : `I can search for alternative flights for you. Could you provide your origin and destination airports? For example: "Find alternatives from DXB to LHR."`,
  },
  {
    keywords: ["visa", "entry", "requirement", "passport"],
    response: (ctx) =>
      `For entry requirements, I'd recommend checking:\n\n1. The destination country's official immigration website\n2. Your airline's travel document requirements page\n3. IATA Travel Centre (iatatravelcentre.com)\n\n${ctx.destination ? `For flights to **${ctx.destination}**, check our **Destination Intelligence** page for specific entry requirements and advisories.` : "Visit our **Destination Intelligence** page for specific country requirements."}\n\nAlways ensure your passport is valid for at least 6 months beyond your travel date.`,
  },
  {
    keywords: ["lounge", "food", "eat", "rest", "sleep", "shop"],
    response: (ctx) =>
      ctx.origin
        ? `Let me pull up nearby services at **${ctx.origin}**. You can find lounges, restaurants, rest areas, and shops in the **Nearby Services** section.\n\nPro tips:\n- Priority Pass and Lounge Key provide access to 1,300+ lounges worldwide\n- Many credit cards include complimentary lounge access\n- Airport apps often have real-time wait times for restaurants`
        : `I can help you find nearby airport services. Which airport are you currently at?`,
  },
  {
    keywords: ["emergency", "help", "sos", "urgent"],
    response: () =>
      `If this is a **medical or safety emergency**, please:\n\n1. Call local emergency services immediately (911 in US, 999 in UK, 112 in EU)\n2. Alert airport security or staff\n3. Use our **Emergency Mode** (accessible from the sidebar) for:\n   - One-tap SOS activation\n   - Emergency contact notification\n   - Nearby hospital and embassy lookup\n   - Alternative accommodation\n\nIs this an emergency? I can activate Emergency Mode for you.`,
  },
];

const defaultResponse = (ctx: ChatContext): string =>
  `I understand. Let me help you with that.\n\nI can assist with:\n• **Flight disruptions** — delays, cancellations, rebooking\n• **Compensation claims** — EU261 and other regulations\n• **Destination info** — visa requirements, safety, weather\n• **Airport services** — lounges, food, rest areas\n• **Emergency support** — SOS, contacts, hospitals\n\n${ctx.flightNumber ? `I see you're tracking flight **${ctx.flightNumber}**. ` : ""}What specific help do you need?`;

/**
 * Generates an AI support response based on the user's message.
 * Uses keyword pattern matching with contextual awareness.
 */
export function generateSupportResponse(
  userMessage: string,
  context: ChatContext = {},
): string {
  const lower = userMessage.toLowerCase();

  for (const pattern of chatPatterns) {
    if (pattern.keywords.some((kw) => lower.includes(kw))) {
      return pattern.response(context);
    }
  }

  return defaultResponse(context);
}

/**
 * Creates a complete SupportMessage object from the engine's response.
 */
export function createAssistantMessage(
  content: string,
): SupportMessage {
  return {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    role: "assistant",
    content,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Creates a SupportMessage from the user's input.
 */
export function createUserMessage(content: string): SupportMessage {
  return {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    role: "user",
    content,
    timestamp: new Date().toISOString(),
  };
}
