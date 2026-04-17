// ─── User & Auth ─────────────────────────────────────────────────────────────

export interface User {
  id: string
  name: string
  email: string
  plan: 'free' | 'pro'
  avatar?: string
}

// ─── Flight Intelligence ──────────────────────────────────────────────────────

export type RiskCategory = 'Low' | 'Medium' | 'High'

export interface FlightRisk {
  flightNumber: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  airline: string
  overallRisk: number
  riskLevel: RiskCategory
  factors: FlightRiskFactor[]
  confidence: number
  summary: string
}

export interface FlightRiskFactor {
  name: string
  score: number
  weight: number
  weightedScore: number
  description: string
  icon: string
}

/** Input for UI-driven flight analysis */
export interface FlightAnalysisInput {
  flightNumber: string
  origin: string
  destination: string
  date: string
  departureTime?: string
  arrivalTime?: string
  airline?: string
  /** Duration in minutes */
  durationMinutes?: number
  /** Layover in minutes (0 = direct) */
  layoverMinutes?: number
  /** Whether the flight departs between 22:00–06:00 */
  isRedEye?: boolean
  /** Ticket refundability: full | partial | none */
  refundability?: 'full' | 'partial' | 'none'
}

/** Enhanced risk assessment output from the engine */
export interface EnhancedRiskAssessment {
  overallScore: number
  riskLevel: RiskCategory
  factors: FlightRiskFactor[]
  refundabilityRisk: number
  layoverRisk: number
  fatigueScore: number
  redEyePenalty: number
  congestionMultiplier: number
  summary: string
  recommendation: string
  insuranceAdvice: InsuranceAdvice
  calculatedAt: string
}

export interface InsuranceAdvice {
  recommended: boolean
  reason: string
}

// ─── Destination Intelligence ────────────────────────────────────────────────

export interface DestinationInsight {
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

export interface WeatherCondition {
  summary: string
  temperature: number
  humidity: number
  windSpeed: number
  icon: string
}

export interface EmergencyContact {
  service: string
  number: string
  notes?: string
}

export interface TransportSuggestion {
  type: string
  name: string
  description: string
  estimatedCost: string
}

// ─── Live Support ─────────────────────────────────────────────────────────────

export interface SupportMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

export interface DelayAdvice {
  title: string
  steps: string[]
  urgency: 'low' | 'medium' | 'high'
}

export interface AlternativeRoute {
  flightCode: string
  airline: string
  departure: string
  arrival: string
  stops: number
  price: string
  availableSeats: number
}

export interface NearbyService {
  name: string
  type: 'lounge' | 'food' | 'rest' | 'shop' | 'medical'
  terminal: string
  distance: string
  rating: number
  openNow: boolean
}

// ─── Saved Trips & History ───────────────────────────────────────────────────

export interface SavedTrip {
  id: string
  flightNumber: string
  origin: string
  destination: string
  date: string
  riskScore: number
  riskLevel: RiskCategory
  airline: string
  savedAt: string
}

export interface RiskHistoryEntry {
  date: string
  score: number
  flightNumber: string
}

// ─── Navigation ───────────────────────────────────────────────────────────────

export interface NavItem {
  label: string
  href: string
  icon?: string
  badge?: string
  children?: NavItem[]
}

// ─── Pricing ──────────────────────────────────────────────────────────────────

export interface PricingPlan {
  id: string
  name: string
  price: number
  period: 'month' | 'year'
  description: string
  features: string[]
  highlight: boolean
  cta: string
}

// ─── API Responses ────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  timestamp: string
}

// ─── Trip Confidence ──────────────────────────────────────────────────────────

export type ConfidenceLevel = 'Low' | 'Moderate' | 'High'

export interface TripConfidenceInput {
  flightRiskScore: number
  congestionScore: number
  layoverMinutes: number
  refundability: 'full' | 'partial' | 'none'
  destinationSafetyScore: number
}

export interface ConfidenceBreakdown {
  flightRiskImpact: number
  congestionImpact: number
  layoverImpact: number
  refundabilityBonus: number
  destinationImpact: number
}

export interface TripConfidenceResult {
  confidenceScore: number
  level: ConfidenceLevel
  breakdown: ConfidenceBreakdown
  summary: string
}

// ─── Risk Breakdown ───────────────────────────────────────────────────────────

export interface RiskImpactItem {
  label: string
  value: number
  type: 'positive' | 'negative'
  icon: string
}

// ─── What-If Simulation ──────────────────────────────────────────────────────

export interface WhatIfParams {
  layoverMinutes: number
  departureHour: number
  isRefundable: boolean
}

export interface WhatIfResult {
  riskScore: number
  confidenceScore: number
  riskLevel: RiskCategory
  confidenceLevel: ConfidenceLevel
}

// ─── Destination Confidence ──────────────────────────────────────────────────

export interface DestinationConfidence {
  safetyScore: number
  advisoryLevel: 'Low' | 'Medium' | 'High'
  emergencyContacts: string[]
  transportReliability: number
}

// ─── Emergency Scenarios ─────────────────────────────────────────────────────

export type EmergencyScenarioId =
  | 'missed-flight'
  | 'lost-passport'
  | 'medical-emergency'
  | 'stranded-airport'

export interface EmergencyScenario {
  id: EmergencyScenarioId
  title: string
  icon: string
  description: string
}

export interface EmergencyChecklist {
  scenario: EmergencyScenarioId
  immediateSteps: string[]
  contactNumbers: string[]
  recommendedActions: string[]
}

// ─── Risk Drift ──────────────────────────────────────────────────────────────

export type DriftDirection = 'increased' | 'decreased' | 'stable'

export interface RiskDriftResult {
  drift: number
  direction: DriftDirection
  explanation: string
}

// ─── Confidence Timeline ─────────────────────────────────────────────────────

export interface TimelineStep {
  day: string
  action: string
  icon: string
  urgency: 'low' | 'medium' | 'high'
}

// ─── Disruption Recovery ─────────────────────────────────────────────────────

export type RecoveryStatus = 'Stable' | 'Elevated' | 'Critical'

export interface RecoveryInput {
  riskScore: number
  congestionLevel: number
  layoverMinutes: number
}

export interface RecoveryResult {
  status: RecoveryStatus
  recommendations: string[]
  priorityLevel: number
}

// ─── Arrival Readiness ───────────────────────────────────────────────────────

export type ArrivalStatus = 'Smooth' | 'Moderate' | 'Challenging'

export interface ArrivalReadinessInput {
  airportCongestion: number
  destinationSafety: number
  arrivalHour: number
  transportReliability: number
}

export interface ArrivalReadinessResult {
  readinessScore: number
  status: ArrivalStatus
  advisory: string
}

// ─── Explainable Factor ──────────────────────────────────────────────────────

export interface ExplainableFactor {
  label: string
  weight: number
  contribution: number
  direction: 'positive' | 'negative' | 'neutral'
  icon: string
  description: string
}

// ─── Flight Tracking ─────────────────────────────────────────────────────────

export type FlightTrackStatus =
  | 'on-ground'
  | 'departed'
  | 'en-route'
  | 'approaching'
  | 'landed'
  | 'unknown'

export interface FlightTrackData {
  latitude: number
  longitude: number
  altitude: number
  speed: number
  heading: number
  status: FlightTrackStatus
  updatedAt: number
  isSimulated: boolean
  positionType?: 'live-gps' | 'schedule-interpolated' | 'on-ground' | 'simulated'
}

export interface FlightTrackRequest {
  flightNumber: string
  date?: string
}

export interface Coordinate {
  lat: number
  lng: number
}
