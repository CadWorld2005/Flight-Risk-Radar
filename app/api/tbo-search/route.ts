/**
 * app/api/tbo-search/route.ts
 *
 * POST /api/tbo-search
 * 
 * Combined TBO flight search + risk analysis endpoint.
 * 
 * Flow:
 * 1. Validate request (origin, destination, date)
 * 2. Search flights via TBO Air API
 * 3. Fetch OpenSky historical data for route
 * 4. Calculate risk score for each flight
 * 5. Return flights with risk assessments
 */

import { NextRequest, NextResponse } from "next/server";
import { searchTBOFlights, isValidIATA, isValidDateFormat, type TBOFlightResult } from "@/lib/tboAir";
import { getAirportDelays } from "@/lib/aerodatabox"
import { calculateEnhancedRisk, type EnhancedRiskInput, type EnhancedRiskAssessment } from "@/lib/riskEngine";

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

interface TBOSearchRequest {
  origin: string;
  destination: string;
  date: string; // YYYY-MM-DD
  adults?: number;
  cabinClass?: 1 | 2 | 3 | 4;
  directFlight?: boolean;
}

interface FlightWithRisk extends TBOFlightResult {
  riskScore: number;
  riskLevel: string;
  riskAssessment: EnhancedRiskAssessment;
  historicalData?: {
    totalFlights: number;
    dataSource: string;
    dateRange?: string;
  };
}

interface TBOSearchResponse {
  success: true;
  data: {
    searchParams: {
      origin: string;
      destination: string;
      date: string;
    };
    flights: FlightWithRisk[];
    highRiskCount: number;
    totalResults: number;
    message: string;
  };
  timestamp: string;
}

interface TBOSearchErrorResponse {
  success: false;
  error: string;
  details?: string;
  timestamp: string;
}

// ─────────────────────────────────────────────────────────
// Validation
// ─────────────────────────────────────────────────────────

function validateRequest(
  body: unknown,
): { valid: true; data: TBOSearchRequest } | { valid: false; error: string } {
  if (typeof body !== "object" || body === null) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const obj = body as Record<string, unknown>;

  // Required fields
  if (typeof obj.origin !== "string" || !obj.origin) {
    return { valid: false, error: "origin is required (3-letter IATA code, e.g., 'DXB')." };
  }

  if (typeof obj.destination !== "string" || !obj.destination) {
    return { valid: false, error: "destination is required (3-letter IATA code, e.g., 'DEL')." };
  }

  if (typeof obj.date !== "string" || !obj.date) {
    return { valid: false, error: "date is required (format: YYYY-MM-DD)." };
  }

  // Validate IATA codes
  if (!isValidIATA(obj.origin)) {
    return { valid: false, error: `Invalid origin IATA code: '${obj.origin}'. Must be 3 letters.` };
  }

  if (!isValidIATA(obj.destination)) {
    return { valid: false, error: `Invalid destination IATA code: '${obj.destination}'. Must be 3 letters.` };
  }

  // Validate date format
  if (!isValidDateFormat(obj.date)) {
    return { valid: false, error: `Invalid date format: '${obj.date}'. Use YYYY-MM-DD.` };
  }

  // Validate date is in future
  const flightDate = new Date(obj.date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  if (flightDate < today) {
    return { valid: false, error: "Flight date must be today or in the future." };
  }

  // Optional fields
  const adults = obj.adults !== undefined ? Number(obj.adults) : 1;
  if (isNaN(adults) || adults < 1 || adults > 9) {
    return { valid: false, error: "adults must be a number between 1 and 9." };
  }

  const cabinClass = obj.cabinClass !== undefined ? Number(obj.cabinClass) : 1;
  if (![1, 2, 3, 4].includes(cabinClass)) {
    return { valid: false, error: "cabinClass must be 1 (Economy), 2 (Premium Econ), 3 (Business), or 4 (First)." };
  }

  return {
    valid: true,
    data: {
      origin: obj.origin.toUpperCase(),
      destination: obj.destination.toUpperCase(),
      date: obj.date,
      adults,
      cabinClass: cabinClass as 1 | 2 | 3 | 4,
      directFlight: Boolean(obj.directFlight),
    },
  };
}

// ─────────────────────────────────────────────────────────
// API Handler
// ─────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse<TBOSearchResponse | TBOSearchErrorResponse>> {
  const timestamp = new Date().toISOString();

  try {
    // Parse and validate request
    const body = await request.json();
    const validation = validateRequest(body);

    if (!validation.valid) {
      return NextResponse.json(
        {
          success: false,
          error: validation.error,
          timestamp,
        },
        { status: 400 },
      );
    }

    const { origin, destination, date, adults, cabinClass, directFlight } = validation.data;

    console.log(`[TBO Search] ${origin} → ${destination} on ${date} (${adults!} adult${adults! > 1 ? 's' : ''})`);

    // Step 1: Search flights via TBO Air API
    let flights: TBOFlightResult[];
    try {
      flights = await searchTBOFlights({
        origin,
        destination,
        date,
        adults,
        cabinClass,
        directFlight,
      });
    } catch (error) {
      console.error('[TBO Search] Flight search failed:', error);
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to search flights',
          details: error instanceof Error ? error.message : 'Unknown error from TBO API',
          timestamp,
        },
        { status: 500 },
      );
    }

    // If no flights found, return early
    if (flights.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          searchParams: { origin, destination, date },
          flights: [],
          highRiskCount: 0,
          totalResults: 0,
          message: `No flights found for ${origin} → ${destination} on ${date}.`,
        },
        timestamp,
      });
    }

    // Step 2: Fetch AeroDataBox historical delay data for origin airport
    let airportDelayRate = 0.25; // fallback 25 %
    let airportDelayScore = 75;  // fallback score
    try {
      const delayData = await getAirportDelays([origin]);
      if (delayData && delayData.delays && delayData.delays.length > 0) {
        const d = delayData.delays[0];
        // Use departure cancel rate + delay index (0-5 scale → pct) as proxy
        const cancelRate = d.departures.cancelRate ?? 0;
        const delayPct = (d.departures.delayIndex / 5) * 0.6; // 60% weight on delay index
        airportDelayRate = Math.min(1, cancelRate * 0.4 + delayPct);
        airportDelayScore = Math.max(0, 100 - airportDelayRate * 100);
        console.log(`[TBO Search] ✅ AeroDataBox: origin delay rate ${(airportDelayRate * 100).toFixed(1)}%`);
      }
    } catch (error) {
      console.warn('[TBO Search] AeroDataBox fetch failed, using fallback:', error);
    }

    // Determine risk input values
    const historicalDelayRate = airportDelayRate;
    const routeFrequencyScore = airportDelayScore / 100;

    // Step 3: Calculate risk scores for each flight
    const flightsWithRisk: FlightWithRisk[] = await Promise.all(
      flights.map(async (flight) => {
        try {
          // Build enhanced risk input
          const riskInput: EnhancedRiskInput = {
            historicalDelayRate,
            weatherScore: 30, // TODO: Fetch real weather data (OpenWeather API)
            routeFrequencyScore,
            airlinePerformanceScore: 0.70, // TODO: Airline-specific data
            weatherDetails: 'Weather data unavailable',
            refundability: flight.isRefundable ? "full" : "none",
            durationMinutes: flight.duration,
            layoverMinutes: flight.stops > 0 ? 60 : 0, // Estimate
            isRedEye: isRedEyeFlight(flight.departureTime),
          };

          // Calculate risk
          const riskAssessment = calculateEnhancedRisk(riskInput);

          return {
            ...flight,
            riskScore: riskAssessment.overallScore,
            riskLevel: riskAssessment.riskLevel,
            riskAssessment,
            historicalData: {
                  totalFlights: 0,
                  dataSource: 'AeroDataBox',
                },
          };
        } catch (error) {
          console.error('[TBO Search] Risk calculation failed for flight:', error);
          
          // Return flight without risk data
          return {
            ...flight,
            riskScore: 50,
            riskLevel: 'Medium',
            riskAssessment: null as any, // Graceful degradation
            historicalData: {
              totalFlights: 0,
              dataSource: 'Unavailable',
            },
          };
        }
      }),
    );

    // Step 4: Analyze results
    const highRiskFlights = flightsWithRisk.filter((f) => f.riskScore >= 70);
    const highRiskCount = highRiskFlights.length;

    const message =
      highRiskCount > 0
        ? `${highRiskCount} high-risk flight${highRiskCount > 1 ? 's' : ''} detected. Consider flexible booking or travel insurance.`
        : 'All flights have acceptable risk levels.';

    // Return successful response
    return NextResponse.json({
      success: true,
      data: {
        searchParams: { origin, destination, date },
        flights: flightsWithRisk,
        highRiskCount,
        totalResults: flightsWithRisk.length,
        message,
      },
      timestamp,
    });

  } catch (error) {
    console.error('[TBO Search] Unexpected error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp,
      },
      { status: 500 },
    );
  }
}

// ─────────────────────────────────────────────────────────
// Helper Functions
// ─────────────────────────────────────────────────────────

/**
 * Determine if a flight is a red-eye (departs between 10 PM and 6 AM)
 */
function isRedEyeFlight(departureTime: string): boolean {
  try {
    const date = new Date(departureTime);
    const hour = date.getHours();
    return hour >= 22 || hour < 6;
  } catch {
    return false;
  }
}
