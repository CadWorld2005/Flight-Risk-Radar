/**
 * lib/emergencyEngine.ts
 *
 * Emergency Scenario Assistant — provides structured checklists
 * for common travel emergency scenarios.
 *
 * Pure data — no network calls.
 */

import type {
  EmergencyScenarioId,
  EmergencyScenario,
  EmergencyChecklist,
} from '@/types'

// ─── Scenario definitions ───────────────────────────────────────────────────

export const EMERGENCY_SCENARIOS: EmergencyScenario[] = [
  {
    id: 'missed-flight',
    title: 'Missed Flight',
    icon: '✈️',
    description: 'You arrived too late or your connection didn\'t make it.',
  },
  {
    id: 'lost-passport',
    title: 'Lost Passport',
    icon: '🛂',
    description: 'Your passport is lost, stolen, or damaged while abroad.',
  },
  {
    id: 'medical-emergency',
    title: 'Medical Emergency',
    icon: '🏥',
    description: 'You or a travel companion needs urgent medical attention.',
  },
  {
    id: 'stranded-airport',
    title: 'Stranded at Airport',
    icon: '🏢',
    description: 'Flight canceled or major delay — stuck at the airport.',
  },
]

// ─── Checklists ─────────────────────────────────────────────────────────────

const checklists: Record<EmergencyScenarioId, Omit<EmergencyChecklist, 'scenario'>> = {
  'missed-flight': {
    immediateSteps: [
      'Go directly to the airline\'s transfer desk or service counter.',
      'Have your booking reference and ID ready.',
      'Ask about the next available flight — same airline or partner airlines.',
      'Request meal/hotel vouchers if the rebooking is more than 4 hours away.',
      'Check your travel insurance coverage for missed connections.',
    ],
    contactNumbers: [
      'Airline customer service (check boarding pass or app)',
      'Travel insurance 24/7 helpline',
      'Airport information desk',
    ],
    recommendedActions: [
      'Document the reason you missed the flight (delay receipts, gate change notices).',
      'If caused by a late inbound connection, the airline must rebook you for free under most regulations.',
      'File a claim with your travel insurance within 24 hours.',
      'Book the next available flight immediately — prices rise closer to departure.',
      'Check EU261 or DOT rules if applicable for compensation.',
    ],
  },
  'lost-passport': {
    immediateSteps: [
      'File a police report immediately — you\'ll need the report number.',
      'Contact your nearest embassy or consulate.',
      'Request an emergency travel document (temporary passport).',
      'Notify your airline — some may allow boarding with emergency documents.',
      'Secure digital copies of your passport from email/cloud storage.',
    ],
    contactNumbers: [
      'Local police emergency number',
      'Embassy/consulate (check embassy finder apps)',
      'Passport helpline for your country',
      'Travel insurance emergency line',
    ],
    recommendedActions: [
      'Always carry a photocopy of your passport separately from the original.',
      'Store a digital copy in a secure cloud service.',
      'Emergency travel documents typically take 1–3 business days.',
      'Some countries accept digital passport photos on your phone as temporary ID at hotels.',
      'Ask the embassy about expedited processing for urgent travel.',
    ],
  },
  'medical-emergency': {
    immediateSteps: [
      'Call local emergency services immediately (ambulance).',
      'If at the airport, locate the nearest medical center or ask staff for help.',
      'Have your travel insurance card and policy number ready.',
      'Contact your insurance\'s emergency medical line for hospital approval.',
      'Inform a travel companion or emergency contact.',
    ],
    contactNumbers: [
      'Local ambulance/emergency number',
      'Travel insurance 24/7 medical assistance',
      'Nearest hospital emergency department',
      'Your country\'s embassy/consulate',
    ],
    recommendedActions: [
      'Keep all medical receipts and documentation for insurance claims.',
      'Ask the hospital for an English-language medical report.',
      'Verify if your insurance covers medical evacuation.',
      'Contact your airline to reschedule flights if you cannot travel.',
      'If medication was lost, visit a local pharmacy with your prescription details.',
    ],
  },
  'stranded-airport': {
    immediateSteps: [
      'Check the airline app or departure boards for rebooking options.',
      'Go to the airline\'s service desk — automated systems may not show all options.',
      'Ask about meal vouchers, lounge access, and hotel accommodation.',
      'Check if your credit card offers travel disruption benefits.',
      'Look into alternative routes — nearby airports, trains, or bus services.',
    ],
    contactNumbers: [
      'Airline rebooking hotline (often faster than the desk queue)',
      'Airport customer service',
      'Travel insurance helpline',
      'Hotel booking services',
    ],
    recommendedActions: [
      'Under EU261, you may be entitled to €250–€600 compensation for delays over 3 hours.',
      'US DOT rules require airlines to rebook you on the next available flight.',
      'Book a nearby airport hotel immediately — they sell out fast during mass cancellations.',
      'Charge devices and download entertainment — plan for a long wait.',
      'Document everything: screenshots of delay notices, receipts, boarding passes.',
      'Consider booking a refundable ticket on another airline as backup.',
    ],
  },
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Get the list of all supported emergency scenarios.
 */
export function getEmergencyScenarios(): EmergencyScenario[] {
  return EMERGENCY_SCENARIOS
}

/**
 * Get the structured checklist for a specific emergency scenario.
 */
export function getEmergencyChecklist(
  scenarioId: EmergencyScenarioId,
): EmergencyChecklist | null {
  const data = checklists[scenarioId]
  if (!data) return null

  return {
    scenario: scenarioId,
    ...data,
  }
}
