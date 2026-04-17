/**
 * lib/savedTrips.ts
 *
 * Saved Trips & History module — manages saved trip reports,
 * risk history tracking, and trend analysis.
 *
 * Uses in-memory storage for the demo. In production, this would
 * be backed by a database (e.g., Prisma + PostgreSQL).
 */

import type { SavedTrip, RiskHistoryEntry, RiskCategory } from "@/types";

// ─────────────────────────────────────────────────────────
// In-memory store (demo data)
// ─────────────────────────────────────────────────────────

const savedTripsStore: SavedTrip[] = [
  {
    id: "trip_001",
    flightNumber: "EK203",
    origin: "DXB",
    destination: "DEL",
    date: "2026-02-15",
    riskScore: 28,
    riskLevel: "Low",
    airline: "Emirates",
    savedAt: "2026-02-10T09:30:00Z",
  },
  {
    id: "trip_002",
    flightNumber: "BA178",
    origin: "LHR",
    destination: "JFK",
    date: "2026-02-20",
    riskScore: 42,
    riskLevel: "Medium",
    airline: "British Airways",
    savedAt: "2026-02-18T14:20:00Z",
  },
  {
    id: "trip_003",
    flightNumber: "AI115",
    origin: "DEL",
    destination: "LHR",
    date: "2026-01-28",
    riskScore: 11,
    riskLevel: "Low",
    airline: "Air India",
    savedAt: "2026-01-25T08:00:00Z",
  },
  {
    id: "trip_004",
    flightNumber: "QR16",
    origin: "DXB",
    destination: "LHR",
    date: "2026-01-15",
    riskScore: 67,
    riskLevel: "Medium",
    airline: "Qatar Airways",
    savedAt: "2026-01-12T19:45:00Z",
  },
  {
    id: "trip_005",
    flightNumber: "EK511",
    origin: "DXB",
    destination: "DEL",
    date: "2025-12-22",
    riskScore: 73,
    riskLevel: "High",
    airline: "Emirates",
    savedAt: "2025-12-20T11:15:00Z",
  },
  {
    id: "trip_006",
    flightNumber: "6E42",
    origin: "DEL",
    destination: "BOM",
    date: "2025-12-05",
    riskScore: 19,
    riskLevel: "Low",
    airline: "IndiGo",
    savedAt: "2025-12-03T06:30:00Z",
  },
  {
    id: "trip_007",
    flightNumber: "SQ308",
    origin: "SIN",
    destination: "LHR",
    date: "2025-11-18",
    riskScore: 35,
    riskLevel: "Medium",
    airline: "Singapore Airlines",
    savedAt: "2025-11-15T13:00:00Z",
  },
  {
    id: "trip_008",
    flightNumber: "NH203",
    origin: "NRT",
    destination: "JFK",
    date: "2025-11-01",
    riskScore: 22,
    riskLevel: "Low",
    airline: "ANA",
    savedAt: "2025-10-28T09:00:00Z",
  },
];

// ─────────────────────────────────────────────────────────
// CRUD Operations
// ─────────────────────────────────────────────────────────

/**
 * Returns all saved trips, sorted by date descending (newest first).
 */
export function getSavedTrips(): SavedTrip[] {
  return [...savedTripsStore].sort(
    (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime(),
  );
}

/**
 * Returns a single saved trip by ID, or null if not found.
 */
export function getSavedTripById(id: string): SavedTrip | null {
  return savedTripsStore.find((t) => t.id === id) ?? null;
}

/**
 * Saves a new trip report. Returns the created trip.
 */
export function saveTrip(input: {
  flightNumber: string;
  origin: string;
  destination: string;
  date: string;
  riskScore: number;
  riskLevel: RiskCategory;
  airline: string;
}): SavedTrip {
  const trip: SavedTrip = {
    id: `trip_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ...input,
    savedAt: new Date().toISOString(),
  };
  savedTripsStore.push(trip);
  return trip;
}

/**
 * Deletes a saved trip by ID. Returns true if found and deleted.
 */
export function deleteTrip(id: string): boolean {
  const idx = savedTripsStore.findIndex((t) => t.id === id);
  if (idx === -1) return false;
  savedTripsStore.splice(idx, 1);
  return true;
}

// ─────────────────────────────────────────────────────────
// Analytics & Trends
// ─────────────────────────────────────────────────────────

/**
 * Converts saved trips into a time-series of risk history entries
 * suitable for chart rendering.
 */
export function getRiskHistory(): RiskHistoryEntry[] {
  return getSavedTrips()
    .reverse()
    .map((trip) => ({
      date: trip.date,
      score: trip.riskScore,
      flightNumber: trip.flightNumber,
    }));
}

/**
 * Calculates trend statistics from saved trip history.
 */
export function getTrendAnalysis(): {
  averageRisk: number;
  highestRisk: { score: number; flightNumber: string; date: string };
  lowestRisk: { score: number; flightNumber: string; date: string };
  totalTrips: number;
  riskDistribution: { low: number; medium: number; high: number };
  trendDirection: "improving" | "stable" | "worsening";
  recentAverage: number;
  overallAverage: number;
} {
  const trips = getSavedTrips();
  if (trips.length === 0) {
    return {
      averageRisk: 0,
      highestRisk: { score: 0, flightNumber: "N/A", date: "N/A" },
      lowestRisk: { score: 0, flightNumber: "N/A", date: "N/A" },
      totalTrips: 0,
      riskDistribution: { low: 0, medium: 0, high: 0 },
      trendDirection: "stable",
      recentAverage: 0,
      overallAverage: 0,
    };
  }

  const scores = trips.map((t) => t.riskScore);
  const averageRisk = Math.round(
    scores.reduce((a, b) => a + b, 0) / scores.length,
  );

  const sorted = [...trips].sort((a, b) => a.riskScore - b.riskScore);
  const highestTrip = sorted[sorted.length - 1];
  const lowestTrip = sorted[0];

  const distribution = { low: 0, medium: 0, high: 0 };
  for (const trip of trips) {
    if (trip.riskLevel === "Low") distribution.low++;
    else if (trip.riskLevel === "Medium") distribution.medium++;
    else distribution.high++;
  }

  // Trend: compare recent 3 trips vs rest
  const recent = trips.slice(0, 3);
  const recentAvg =
    recent.reduce((a, t) => a + t.riskScore, 0) / recent.length;
  const overallAvg = averageRisk;

  const diff = recentAvg - overallAvg;
  const trendDirection: "improving" | "stable" | "worsening" =
    diff < -5 ? "improving" : diff > 5 ? "worsening" : "stable";

  return {
    averageRisk,
    highestRisk: {
      score: highestTrip.riskScore,
      flightNumber: highestTrip.flightNumber,
      date: highestTrip.date,
    },
    lowestRisk: {
      score: lowestTrip.riskScore,
      flightNumber: lowestTrip.flightNumber,
      date: lowestTrip.date,
    },
    totalTrips: trips.length,
    riskDistribution: distribution,
    trendDirection,
    recentAverage: Math.round(recentAvg),
    overallAverage: overallAvg,
  };
}
