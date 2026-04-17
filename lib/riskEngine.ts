/**
 * lib/riskEngine.ts
 *
 * Core risk scoring engine for FlightRiskRadar.
 *
 * Pure computation — no network calls, no database access.
 * All external data must be fetched upstream and passed in as arguments.
 *
 * Risk Score = Σ(factor_score × factor_weight) + congestionScore
 * Capped at 100.
 *
 * Weights:
 *   Historical delay / cancellation rate  →  0.40
 *   Weather conditions                    →  0.30
 *   Route reliability / frequency         →  0.20
 *   Airline on-time performance           →  0.10
 *
 * Congestion score is additive (0–15) and comes from AeroDataBox aircraft density.
 */

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

/** Individual risk factor details */
export interface RiskFactor {
  /** Raw score 0–100 for this factor */
  score: number;
  /** Weight applied to this factor (0–1) */
  weight: number;
  /** Weighted contribution to overall score */
  weightedScore: number;
  /** Human-readable context about this factor */
  details: string;
}

/** Full risk assessment output */
export interface RiskAssessment {
  /** Composite risk score (0–100) */
  overallScore: number;
  /** Categorical risk label */
  riskLevel: "Low" | "Medium" | "High";
  /** Breakdown of individual risk factors */
  factors: RiskFactors;
  /** Congestion details (null when AeroDataBox was unavailable) */
  congestion: CongestionRiskDetail | null;
  /** Plain-language summary */
  summary: string;
  /** Insurance recommendation */
  insuranceRecommendation: InsuranceRecommendation;
  /** When this assessment was computed */
  calculatedAt: string;
}

/** All named risk factors */
export interface RiskFactors {
  historical: RiskFactor;
  weather: RiskFactor;
  route: RiskFactor;
  airline: RiskFactor;
}

/** Congestion contribution metadata */
export interface CongestionRiskDetail {
  /** Number of aircraft detected by AeroDataBox */
  aircraftCount: number;
  /** Additive points contributed by congestion (0–15) */
  congestionScore: number;
}

/** Insurance advice bundled with the assessment */
export interface InsuranceRecommendation {
  recommended: boolean;
  reason: string;
}

/** Input data for a risk calculation */
export interface RiskInput {
  /** 0–1 ratio of historical delay/cancellations */
  historicalDelayRate: number;
  /** 0–100 weather risk score (higher = worse) */
  weatherScore: number;
  /** 0–1 route frequency / reliability ratio */
  routeFrequencyScore: number;
  /** 0–1 airline on-time performance ratio */
  airlinePerformanceScore: number;
  /** Human-readable note about weather conditions */
  weatherDetails?: string;
}

// ─────────────────────────────────────────────────────────
// Configuration
// ─────────────────────────────────────────────────────────

const RISK_WEIGHTS = {
  historical: 0.4,
  weather: 0.3,
  route: 0.2,
  airline: 0.1,
} as const;

const RISK_LEVELS: ReadonlyArray<{
  min: number;
  max: number;
  label: RiskAssessment["riskLevel"];
}> = [
  { min: 0, max: 29, label: "Low" },
  { min: 30, max: 69, label: "Medium" },
  { min: 70, max: 100, label: "High" },
];

/** Maximum possible risk score */
const MAX_SCORE = 100;

// ─────────────────────────────────────────────────────────
// Congestion risk (STEP 2)
// ─────────────────────────────────────────────────────────

/**
 * Converts an aircraft count into an additive risk modifier.
 *
 * | Aircraft Count | Score |
 * |----------------|-------|
 * | < 50           | 0     |
 * | 50–99          | 5     |
 * | 100–199        | 10    |
 * | 200+           | 15    |
 *
 * @param aircraftCount  Number of aircraft observed in the region.
 * @returns              Additive risk score (0–15).
 */
export function calculateCongestionRisk(aircraftCount: number): number {
  if (aircraftCount < 50) return 0;
  if (aircraftCount < 100) return 5;
  if (aircraftCount < 200) return 10;
  return 15;
}

// ─────────────────────────────────────────────────────────
// Core risk calculation
// ─────────────────────────────────────────────────────────

/**
 * Computes a full risk assessment from structured inputs.
 *
 * @param input           Factor data collected upstream.
 * @param aircraftCount   Aircraft count from AeroDataBox (undefined = unavailable).
 * @returns               Complete risk assessment with breakdown.
 */
export function calculateRisk(
  input: RiskInput,
  aircraftCount?: number,
): RiskAssessment {
  // ── Build individual factors ──────────────────────────
  const factors: RiskFactors = {
    historical: buildFactor(
      Math.round(input.historicalDelayRate * 100),
      RISK_WEIGHTS.historical,
      `Historical delay rate: ${(input.historicalDelayRate * 100).toFixed(1)}%`,
    ),
    weather: buildFactor(
      input.weatherScore,
      RISK_WEIGHTS.weather,
      input.weatherDetails ?? "Weather data not provided",
    ),
    route: buildFactor(
      Math.round((1 - input.routeFrequencyScore) * 100),
      RISK_WEIGHTS.route,
      `Route reliability: ${(input.routeFrequencyScore * 100).toFixed(1)}%`,
    ),
    airline: buildFactor(
      Math.round((1 - input.airlinePerformanceScore) * 100),
      RISK_WEIGHTS.airline,
      `Airline on-time rate: ${(input.airlinePerformanceScore * 100).toFixed(1)}%`,
    ),
  };

  // ── Sum weighted scores ───────────────────────────────
  const baseScore =
    factors.historical.weightedScore +
    factors.weather.weightedScore +
    factors.route.weightedScore +
    factors.airline.weightedScore;

  // ── Congestion modifier (additive) ────────────────────
  let congestion: CongestionRiskDetail | null = null;

  if (aircraftCount !== undefined) {
    const congestionScore = calculateCongestionRisk(aircraftCount);
    congestion = { aircraftCount, congestionScore };
  }

  const congestionAdder = congestion?.congestionScore ?? 0;

  // ── Final score, capped at 100 ────────────────────────
  const overallScore = Math.min(
    Math.round(baseScore + congestionAdder),
    MAX_SCORE,
  );

  const riskLevel = getRiskLevel(overallScore);

  return {
    overallScore,
    riskLevel,
    factors,
    congestion,
    summary: buildSummary(overallScore, riskLevel, factors, congestion),
    insuranceRecommendation: getInsuranceRecommendation(overallScore),
    calculatedAt: new Date().toISOString(),
  };
}

// ─────────────────────────────────────────────────────────
// Private helpers
// ─────────────────────────────────────────────────────────

/** Clamp and assemble a single risk factor */
function buildFactor(
  rawScore: number,
  weight: number,
  details: string,
): RiskFactor {
  const score = Math.min(Math.max(Math.round(rawScore), 0), 100);
  return {
    score,
    weight,
    weightedScore: Math.round(score * weight * 10) / 10,
    details,
  };
}

/** Map overall score to a risk level label */
function getRiskLevel(score: number): RiskAssessment["riskLevel"] {
  for (const level of RISK_LEVELS) {
    if (score >= level.min && score <= level.max) return level.label;
  }
  return "High";
}

/** Build a human-readable summary string */
function buildSummary(
  score: number,
  level: RiskAssessment["riskLevel"],
  factors: RiskFactors,
  congestion: CongestionRiskDetail | null,
): string {
  // Identify the dominant risk driver
  const dominantName = (
    Object.entries(factors) as [string, RiskFactor][]
  ).sort((a, b) => b[1].weightedScore - a[1].weightedScore)[0][0];

  const advice =
    level === "High"
      ? "Travel insurance is strongly recommended."
      : level === "Medium"
        ? "Consider purchasing travel insurance."
        : "Risk appears low — insurance is optional.";

  const congestionNote =
    congestion !== null
      ? ` Airspace congestion added ${congestion.congestionScore} points (${congestion.aircraftCount} aircraft).`
      : "";

  return `Overall risk: ${score}/100 (${level}). Primary driver: ${dominantName}.${congestionNote} ${advice}`;
}

/** Derive insurance recommendation from overall score */
function getInsuranceRecommendation(score: number): InsuranceRecommendation {
  if (score >= 70) {
    return {
      recommended: true,
      reason:
        "High disruption probability. Travel insurance is strongly recommended to cover delays, cancellations, and rebooking costs.",
    };
  }
  if (score >= 30) {
    return {
      recommended: true,
      reason: "Moderate disruption risk. Travel insurance is advisable.",
    };
  }
  return {
    recommended: false,
    reason: "Low risk detected. Travel insurance is optional.",
  };
}

// ─────────────────────────────────────────────────────────
// Enhanced Risk Scoring (Module 1)
// ─────────────────────────────────────────────────────────

/** Refundability risk levels */
export type RefundabilityLevel = "full" | "partial" | "none";

export interface EnhancedRiskInput extends RiskInput {
  /** Ticket refundability */
  refundability?: RefundabilityLevel;
  /** Flight duration in minutes */
  durationMinutes?: number;
  /** Layover time in minutes (0 = direct) */
  layoverMinutes?: number;
  /** Whether this is a red-eye flight (22:00–06:00) */
  isRedEye?: boolean;
  /** FAA ground stop / ground delay score (0–100). US airports only. */
  faaGroundStopScore?: number;
  /** Human-readable FAA advisory description */
  faaDescription?: string;
  /** Travel advisory score from US State Dept (0–90). */
  travelAdvisoryScore?: number;
  /** Human-readable travel advisory description */
  travelAdvisoryDescription?: string;
  /** GPS / GNSS interference score (0–75). */
  gpsJamScore?: number;
  /** Human-readable GPS interference description */
  gpsJamDescription?: string;
}

export interface EnhancedRiskAssessment extends RiskAssessment {
  /** Refundability risk score (0–100) */
  refundabilityRisk: number;
  /** Layover tight connection risk (0–100) */
  layoverRisk: number;
  /** Long duration fatigue score (0–100) */
  fatigueScore: number;
  /** Red-eye penalty score (0–25) */
  redEyePenalty: number;
  /** Congestion multiplier applied (1.0–1.3) */
  congestionMultiplier: number;
  /** Detailed per-factor breakdown for the UI */
  factorBreakdown: EnhancedFactorBreakdown[];
  /** AI recommendation text */
  recommendation: string;
}

export interface EnhancedFactorBreakdown {
  name: string;
  score: number;
  maxScore: number;
  icon: string;
  description: string;
  category: "core" | "supplementary";
}

/**
 * Calculates refundability risk score.
 * Non-refundable tickets are penalised because disruption costs are higher.
 */
export function calculateRefundabilityRisk(
  level: RefundabilityLevel,
): number {
  switch (level) {
    case "full":
      return 0;
    case "partial":
      return 35;
    case "none":
      return 75;
  }
}

/**
 * Calculates layover tight-connection risk.
 *
 * | Layover      | Score |
 * |--------------|-------|
 * | Direct (0)   | 0     |
 * | < 60 min     | 85    |
 * | 60–90 min    | 55    |
 * | 91–120 min   | 30    |
 * | > 120 min    | 10    |
 */
export function calculateLayoverRisk(layoverMinutes: number): number {
  if (layoverMinutes <= 0) return 0;
  if (layoverMinutes < 60) return 85;
  if (layoverMinutes <= 90) return 55;
  if (layoverMinutes <= 120) return 30;
  return 10;
}

/**
 * Calculates fatigue score from flight duration.
 *
 * Flights over 6 hours start accruing fatigue penalties.
 * The score rises logarithmically and caps at 80.
 */
export function calculateFatigueScore(durationMinutes: number): number {
  if (durationMinutes <= 360) return 0; // under 6 hours
  const hoursOver = (durationMinutes - 360) / 60;
  return Math.min(Math.round(hoursOver * 12), 80);
}

/**
 * Red-eye penalty — flat penalty for overnight flights.
 */
export function calculateRedEyePenalty(isRedEye: boolean): number {
  return isRedEye ? 20 : 0;
}

/**
 * Congestion multiplier scales the base risk upward under heavy traffic.
 *
 * | Aircraft | Multiplier |
 * |----------|------------|
 * | < 50     | 1.0        |
 * | 50–99    | 1.05       |
 * | 100–199  | 1.15       |
 * | 200+     | 1.30       |
 */
export function getCongestionMultiplier(aircraftCount: number): number {
  if (aircraftCount < 50) return 1.0;
  if (aircraftCount < 100) return 1.05;
  if (aircraftCount < 200) return 1.15;
  return 1.3;
}

/**
 * Builds a recommendation string based on the entire assessment.
 */
function buildRecommendation(
  score: number,
  refundRisk: number,
  layoverRisk: number,
  fatigueScore: number,
): string {
  const parts: string[] = [];

  if (score >= 70) {
    parts.push(
      "High risk detected. Consider rebooking or purchasing comprehensive travel insurance.",
    );
  } else if (score >= 40) {
    parts.push("Moderate risk. Arrive at the airport early and monitor for updates.");
  } else {
    parts.push("Low risk. Your flight looks good — no major concerns detected.");
  }

  if (refundRisk >= 50) {
    parts.push(
      "Your ticket is non-refundable, which increases financial exposure to disruptions.",
    );
  }

  if (layoverRisk >= 50) {
    parts.push(
      "Your layover is tight. If possible, consider a longer connection window.",
    );
  }

  if (fatigueScore >= 40) {
    parts.push(
      "Long-haul flight — consider booking a seat with extra legroom and staying hydrated.",
    );
  }

  return parts.join(" ");
}

/**
 * Enhanced risk calculation that includes all Module 1 factors.
 *
 * Core scores (weather, historical, route, airline) are weighted as before.
 * Supplementary scores (refundability, layover, fatigue, red-eye) are
 * added at 15% weight combined, and the congestion multiplier is applied last.
 */
export function calculateEnhancedRisk(
  input: EnhancedRiskInput,
  aircraftCount?: number,
): EnhancedRiskAssessment {
  // ── 1. Base risk (existing logic) ──────────────────────
  const baseAssessment = calculateRisk(input, aircraftCount);

  // ── 2. Supplementary scores ────────────────────────────
  const refundabilityRisk = calculateRefundabilityRisk(
    input.refundability ?? "partial",
  );
  const layoverRisk = calculateLayoverRisk(input.layoverMinutes ?? 0);
  const fatigueScore = calculateFatigueScore(input.durationMinutes ?? 0);
  const redEyePenalty = calculateRedEyePenalty(input.isRedEye ?? false);

  // External intelligence scores (clamped 0–100)
  const faaScore = Math.min(Math.max(input.faaGroundStopScore ?? 0, 0), 100);
  const advisoryScore = Math.min(Math.max(input.travelAdvisoryScore ?? 0, 0), 100);
  const gpsScore = Math.min(Math.max(input.gpsJamScore ?? 0, 0), 100);

  // Supplementary contribution: 15% of combined average (all 7 supplementary factors)
  const supplementaryAvg =
    (refundabilityRisk + layoverRisk + fatigueScore + redEyePenalty +
      faaScore + advisoryScore + gpsScore) / 7;
  const supplementaryContribution = supplementaryAvg * 0.15;

  // ── 3. Congestion multiplier ───────────────────────────
  const congestionMultiplier =
    aircraftCount !== undefined ? getCongestionMultiplier(aircraftCount) : 1.0;

  // ── 4. Final score ─────────────────────────────────────
  const rawScore =
    (baseAssessment.overallScore + supplementaryContribution) *
    congestionMultiplier;
  const overallScore = Math.min(Math.round(rawScore), 100);
  const riskLevel = overallScore >= 70 ? "High" : overallScore >= 30 ? "Medium" : "Low";

  // ── 5. Build readable breakdown ────────────────────────
  const factorBreakdown: EnhancedFactorBreakdown[] = [
    {
      name: "Weather",
      score: baseAssessment.factors.weather.score,
      maxScore: 100,
      icon: "🌤️",
      description: baseAssessment.factors.weather.details,
      category: "core",
    },
    {
      name: "Historical Delays",
      score: baseAssessment.factors.historical.score,
      maxScore: 100,
      icon: "📊",
      description: baseAssessment.factors.historical.details,
      category: "core",
    },
    {
      name: "Route Reliability",
      score: baseAssessment.factors.route.score,
      maxScore: 100,
      icon: "🛤️",
      description: baseAssessment.factors.route.details,
      category: "core",
    },
    {
      name: "Airline Performance",
      score: baseAssessment.factors.airline.score,
      maxScore: 100,
      icon: "✈️",
      description: baseAssessment.factors.airline.details,
      category: "core",
    },
    {
      name: "Refundability Risk",
      score: refundabilityRisk,
      maxScore: 100,
      icon: "💳",
      description:
        refundabilityRisk === 0
          ? "Fully refundable ticket — low financial exposure."
          : refundabilityRisk <= 35
            ? "Partially refundable — some costs recoverable."
            : "Non-refundable ticket — high financial exposure.",
      category: "supplementary",
    },
    {
      name: "Layover Risk",
      score: layoverRisk,
      maxScore: 100,
      icon: "⏱️",
      description:
        layoverRisk === 0
          ? "Direct flight — no connection risk."
          : layoverRisk >= 50
            ? "Tight connection window — risk of missed flight."
            : "Adequate layover time.",
      category: "supplementary",
    },
    {
      name: "Fatigue Score",
      score: fatigueScore,
      maxScore: 80,
      icon: "😴",
      description:
        fatigueScore === 0
          ? "Short/medium haul — no fatigue concern."
          : "Long-haul flight may cause fatigue. Plan rest accordingly.",
      category: "supplementary",
    },
    {
      name: "Red-Eye Penalty",
      score: redEyePenalty,
      maxScore: 25,
      icon: "🌙",
      description: redEyePenalty > 0
        ? "Overnight flight — disrupted sleep schedule."
        : "Daytime departure — no red-eye penalty.",
      category: "supplementary",
    },
    {
      name: "FAA Ground Advisory",
      score: faaScore,
      maxScore: 100,
      icon: "🛑",
      description: input.faaDescription?.length
        ? input.faaDescription
        : faaScore === 0
          ? "No active FAA ground stops or delays."
          : "Active FAA advisory affecting this airport.",
      category: "supplementary",
    },
    {
      name: "Travel Advisory",
      score: advisoryScore,
      maxScore: 100,
      icon: "🌐",
      description: input.travelAdvisoryDescription?.length
        ? input.travelAdvisoryDescription
        : advisoryScore === 0
          ? "Destination has no elevated travel advisory."
          : "Destination has an active travel warning.",
      category: "supplementary",
    },
    {
      name: "GPS Interference",
      score: gpsScore,
      maxScore: 100,
      icon: "📡",
      description: input.gpsJamDescription?.length
        ? input.gpsJamDescription
        : gpsScore === 0
          ? "No significant GPS interference detected on this route."
          : "Elevated GPS / GNSS interference reported in the flight region.",
      category: "supplementary",
    },
  ];

  const recommendation = buildRecommendation(
    overallScore,
    refundabilityRisk,
    layoverRisk,
    fatigueScore,
  );

  return {
    ...baseAssessment,
    overallScore,
    riskLevel,
    refundabilityRisk,
    layoverRisk,
    fatigueScore,
    redEyePenalty,
    congestionMultiplier,
    factorBreakdown,
    recommendation,
    summary: `Overall risk: ${overallScore}/100 (${riskLevel}). ${recommendation}`,
  };
}
