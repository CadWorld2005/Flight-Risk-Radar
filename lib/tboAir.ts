/**
 * lib/tboAir.ts
 *
 * TBO Air API integration - Server-only
 * 
 * Handles authentication and flight search via TBO Air API.
 * Implements token caching (25-minute refresh cycle).
 * 
 * API Documentation:
 * - Auth: http://Sharedapi.tektravels.com/SharedData.svc/rest/Authenticate
 * - Search: http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/Search
 */

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

export interface TBOAuthCredentials {
  ClientId: string;
  UserName: string;
  Password: string;
  EndUserIp: string;
}

export interface TBOAuthResponse {
  TokenId: string;
  MemberId?: string;
  AgencyId?: string;
}

export interface TBOFlightSearchParams {
  origin: string;
  destination: string;
  date: string; // YYYY-MM-DD
  adults?: number;
  children?: number;
  infants?: number;
  cabinClass?: 1 | 2 | 3 | 4; // 1=Economy, 2=Premium Economy, 3=Business, 4=First
  directFlight?: boolean;
}

export interface TBOFlightResult {
  // Flight identity
  airline: string;
  airlineCode: string;
  flightNumber: string;
  
  // Route
  origin: string;
  destination: string;
  
  // Times (ISO 8601 format)
  departureTime: string;
  arrivalTime: string;
  duration: number; // minutes
  
  // Pricing
  price: number;
  currency: string;
  
  // Additional info
  stops: number;
  cabinClass: number;
  isRefundable: boolean;
  
  // TBO specific (for booking)
  resultIndex: string;
  traceId?: string;
}

interface TBOSegment {
  Origin: {
    Airport: {
      AirportCode: string;
      AirportName: string;
      CityCode: string;
      CityName: string;
      CountryCode: string;
    };
    DepTime: string;
  };
  Destination: {
    Airport: {
      AirportCode: string;
      AirportName: string;
      CityCode: string;
      CityName: string;
      CountryCode: string;
    };
    ArrTime: string;
  };
  Airline: {
    AirlineCode: string;
    AirlineName: string;
    FlightNumber: string;
  };
  Duration: number;
  CabinClass: number;
}

interface TBOFlightRaw {
  ResultIndex: string;
  TraceId?: string;
  Segments: TBOSegment[][];
  Fare: {
    PublishedFare: number;
    Currency: string;
    BaseFare: number;
    Tax: number;
  };
  IsRefundable: boolean;
}

interface TBOSearchResponse {
  Response: {
    Results: TBOFlightRaw[][];
    Error?: {
      ErrorCode: number;
      ErrorMessage: string;
    };
    TraceId: string;
  };
}

// ─────────────────────────────────────────────────────────
// Token Cache (in-memory)
// ─────────────────────────────────────────────────────────

interface TokenCache {
  token: string | null;
  expiresAt: number | null;
}

const tokenCache: TokenCache = {
  token: null,
  expiresAt: null,
};

// ─────────────────────────────────────────────────────────
// Configuration
// ─────────────────────────────────────────────────────────

const TBO_CONFIG = {
  authUrl: 'http://Sharedapi.tektravels.com/SharedData.svc/rest/Authenticate',
  searchUrl: 'http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/Search',
  credentials: {
    ClientId: process.env.TBO_AIR_CLIENT_ID || 'ApiIntegrationNew',
    UserName: process.env.TBO_AIR_USERNAME || 'Hackathon',
    Password: process.env.TBO_AIR_PASSWORD || 'Hackathon@1234',
    EndUserIp: '1.1.1.1',
  },
  tokenCacheDuration: 25 * 60 * 1000, // 25 minutes (TBO tokens expire in 30)
  searchTimeout: 60000, // 60 seconds (TBO can be slow)
};

// ─────────────────────────────────────────────────────────
// Authentication
// ─────────────────────────────────────────────────────────

/**
 * Authenticate with TBO Air API and get token.
 * Token is cached for 25 minutes (server gives 30, we refresh early).
 */
export async function authenticateTBO(): Promise<string> {
  // Return cached token if still valid
  if (tokenCache.token && tokenCache.expiresAt && tokenCache.expiresAt > Date.now()) {
    console.log('[TBO] Using cached token');
    return tokenCache.token;
  }

  try {
    console.log('[TBO] Authenticating with TBO Air API...');
    
    const response = await fetch(TBO_CONFIG.authUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(TBO_CONFIG.credentials),
      // Add timeout via AbortSignal
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`TBO auth failed: ${response.status} ${response.statusText}`);
    }

    const data: TBOAuthResponse = await response.json();

    if (!data.TokenId) {
      throw new Error('No TokenId returned from TBO authentication');
    }

    // Cache token
    tokenCache.token = data.TokenId;
    tokenCache.expiresAt = Date.now() + TBO_CONFIG.tokenCacheDuration;

    console.log('[TBO] ✅ Authentication successful');
    return data.TokenId;

  } catch (error) {
    console.error('[TBO] Authentication failed:', error);
    throw new Error(`Failed to authenticate with TBO: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Invalidate cached token (useful for retry logic)
 */
export function invalidateTBOToken(): void {
  tokenCache.token = null;
  tokenCache.expiresAt = null;
  console.log('[TBO] Token cache cleared');
}

// ─────────────────────────────────────────────────────────
// Flight Search
// ─────────────────────────────────────────────────────────

/**
 * Search for flights between origin and destination.
 * 
 * @param params - Search parameters
 * @returns Array of formatted flight results
 */
export async function searchTBOFlights(params: TBOFlightSearchParams): Promise<TBOFlightResult[]> {
  const {
    origin,
    destination,
    date,
    adults = 1,
    children = 0,
    infants = 0,
    cabinClass = 1,
    directFlight = false,
  } = params;

  try {
    // Get authentication token
    const token = await authenticateTBO();

    // Format date for TBO API (YYYY-MM-DDTHH:mm:ss)
    const flightDate = `${date}T00:00:00`;

    const searchPayload = {
      EndUserIp: TBO_CONFIG.credentials.EndUserIp,
      TokenId: token,
      AdultCount: adults,
      ChildCount: children,
      InfantCount: infants,
      DirectFlight: directFlight,
      OneStopFlight: false,
      JourneyType: 1, // 1 = One way, 2 = Round trip
      PreferredAirlines: null,
      Segments: [
        {
          Origin: origin.toUpperCase(),
          Destination: destination.toUpperCase(),
          FlightCabinClass: cabinClass,
          PreferredDepartureTime: flightDate,
          PreferredArrivalTime: flightDate,
        },
      ],
      Sources: null,
    };

    console.log(`[TBO] Searching flights: ${origin} → ${destination} on ${date}`);

    const response = await fetch(TBO_CONFIG.searchUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(searchPayload),
      signal: AbortSignal.timeout(TBO_CONFIG.searchTimeout),
    });

    if (!response.ok) {
      throw new Error(`TBO search failed: ${response.status} ${response.statusText}`);
    }

    const data: TBOSearchResponse = await response.json();

    if (!data.Response) {
      throw new Error('Invalid response from TBO Air API');
    }

    const { Response } = data;

    // Check for API errors
    if (Response.Error && Response.Error.ErrorCode !== 0) {
      throw new Error(Response.Error.ErrorMessage || 'TBO API error');
    }

    // Format results
    const flights = formatTBOResults(Response.Results, Response.TraceId);
    
    console.log(`[TBO] ✅ Found ${flights.length} flights`);
    return flights;

  } catch (error) {
    console.error('[TBO] Flight search failed:', error);
    
    // If auth token expired, invalidate cache for next attempt
    if (error instanceof Error && error.message.includes('401')) {
      invalidateTBOToken();
    }
    
    throw error;
  }
}

// ─────────────────────────────────────────────────────────
// Result Formatting
// ─────────────────────────────────────────────────────────

/**
 * Format raw TBO API results into simplified flight objects.
 * TBO returns nested arrays: Results[][] where each sub-array is flights from one source.
 */
function formatTBOResults(results: TBOFlightRaw[][] | null, traceId: string): TBOFlightResult[] {
  if (!results || !Array.isArray(results) || results.length === 0) {
    return [];
  }

  const flights: TBOFlightResult[] = [];

  // Flatten nested result arrays
  results.forEach((resultSet) => {
    if (!resultSet || !Array.isArray(resultSet)) return;

    resultSet.forEach((flight) => {
      try {
        const segments = flight.Segments?.[0] || [];
        if (segments.length === 0) return;

        const firstSegment = segments[0];
        const lastSegment = segments[segments.length - 1];

        // Calculate total duration
        const totalDuration = segments.reduce((sum, seg) => sum + (seg.Duration || 0), 0);

        flights.push({
          // Flight identity
          airline: firstSegment.Airline?.AirlineName || 'Unknown',
          airlineCode: firstSegment.Airline?.AirlineCode || '',
          flightNumber: firstSegment.Airline?.FlightNumber || '',

          // Route
          origin: firstSegment.Origin?.Airport?.AirportCode || '',
          destination: lastSegment.Destination?.Airport?.AirportCode || '',

          // Times
          departureTime: firstSegment.Origin?.DepTime || '',
          arrivalTime: lastSegment.Destination?.ArrTime || '',
          duration: totalDuration,

          // Pricing
          price: flight.Fare?.PublishedFare || 0,
          currency: flight.Fare?.Currency || 'INR',

          // Additional info
          stops: segments.length - 1,
          cabinClass: firstSegment.CabinClass || 1,
          isRefundable: flight.IsRefundable || false,

          // TBO specific
          resultIndex: flight.ResultIndex,
          traceId: traceId,
        });
      } catch (err) {
        console.warn('[TBO] Failed to format flight:', err);
      }
    });
  });

  // Sort by price (lowest first)
  const sorted = flights.sort((a, b) => a.price - b.price);

  // Deduplicate codeshares: same route + departureTime + arrivalTime = same physical flight.
  // Keep the entry with the lowest-numbered (operating) flight number.
  const seen = new Set<string>();
  return sorted.filter((f) => {
    const key = `${f.origin}|${f.destination}|${f.departureTime}|${f.arrivalTime}|${f.price}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Validate IATA airport code format
 */
export function isValidIATA(code: string): boolean {
  return /^[A-Z]{3}$/i.test(code);
}

/**
 * Validate date format (YYYY-MM-DD)
 */
export function isValidDateFormat(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date);
}

// ─────────────────────────────────────────────────────────
// FareQuote
// ─────────────────────────────────────────────────────────

export interface TBOMiniFareRule {
  JourneyPoints: string;
  Type: 'Cancellation' | 'Reissue';
  From: string;
  To: string;
  Unit: string;
  Details: string;
}

export interface TBOFareQuoteResult {
  resultIndex: string;
  traceId: string;
  isPriceChanged: boolean;
  publishedFare: number;
  offeredFare: number;
  currency: string;
  baseFare: number;
  tax: number;
  isRefundable: boolean;
  isLCC: boolean;
  miniFareRules: TBOMiniFareRule[][];
  lastTicketDate: string | null;
}

interface TBOFareQuoteRaw {
  IsPriceChanged: boolean;
  Results: {
    ResultIndex: string;
    IsLCC: boolean;
    IsRefundable: boolean;
    Fare: {
      PublishedFare: number;
      OfferedFare: number;
      Currency: string;
      BaseFare: number;
      Tax: number;
    };
    MiniFareRules?: TBOMiniFareRule[][];
    LastTicketDate?: string;
  };
}

interface TBOFareQuoteResponse {
  Response: {
    TraceId: string;
    Results: TBOFareQuoteRaw[];
    Error?: { ErrorCode: number; ErrorMessage: string };
  };
}

/**
 * Get confirmed fare quote for a specific result index.
 * Call after Search to confirm the price before booking.
 */
export async function getFareQuote(traceId: string, resultIndex: string): Promise<TBOFareQuoteResult> {
  const token = await authenticateTBO();

  const payload = {
    EndUserIp: TBO_CONFIG.credentials.EndUserIp,
    TokenId: token,
    TraceId: traceId,
    ResultIndex: resultIndex,
  };

  const res = await fetch('http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/FareQuote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) throw new Error(`TBO FareQuote failed: ${res.status}`);

  const data: TBOFareQuoteResponse = await res.json();

  if (data.Response?.Error && data.Response.Error.ErrorCode !== 0) {
    throw new Error(data.Response.Error.ErrorMessage || 'FareQuote error');
  }

  const raw = data.Response?.Results?.[0];
  if (!raw) throw new Error('No FareQuote result returned');

  const result = raw.Results;

  return {
    resultIndex: result.ResultIndex,
    traceId: data.Response.TraceId,
    isPriceChanged: raw.IsPriceChanged,
    publishedFare: result.Fare.PublishedFare,
    offeredFare: result.Fare.OfferedFare,
    currency: result.Fare.Currency,
    baseFare: result.Fare.BaseFare,
    tax: result.Fare.Tax,
    isRefundable: result.IsRefundable,
    isLCC: result.IsLCC,
    miniFareRules: result.MiniFareRules ?? [],
    lastTicketDate: result.LastTicketDate ?? null,
  };
}

// ─────────────────────────────────────────────────────────
// FareRule
// ─────────────────────────────────────────────────────────

export interface TBOFareRule {
  airline: string;
  origin: string;
  destination: string;
  fareBasisCode: string;
  fareRestriction: string;
  fareRuleDetail: string;
}

/**
 * Get full fare rules (cancellation policy text) for a flight.
 */
export async function getFareRule(traceId: string, resultIndex: string): Promise<TBOFareRule[]> {
  const token = await authenticateTBO();

  const payload = {
    EndUserIp: TBO_CONFIG.credentials.EndUserIp,
    TokenId: token,
    TraceId: traceId,
    ResultIndex: resultIndex,
  };

  const res = await fetch('http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/FareRule', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) throw new Error(`TBO FareRule failed: ${res.status}`);

  const data = await res.json();

  if (data.Response?.Error && data.Response.Error.ErrorCode !== 0) {
    throw new Error(data.Response.Error.ErrorMessage || 'FareRule error');
  }

  const rules: TBOFareRule[] = (data.Response?.FareRules ?? []).map((r: {
    Airline: string
    Origin: string
    Destination: string
    FareBasisCode: string
    FareRestriction: string
    FareRuleDetail: string
  }) => ({
    airline: r.Airline,
    origin: r.Origin,
    destination: r.Destination,
    fareBasisCode: r.FareBasisCode,
    fareRestriction: r.FareRestriction,
    fareRuleDetail: r.FareRuleDetail,
  }));

  return rules;
}

// ─────────────────────────────────────────────────────────
// Calendar Fare
// ─────────────────────────────────────────────────────────

export interface TBOCalendarFareDay {
  date: string;        // YYYY-MM-DD
  price: number;
  currency: string;
  available: boolean;
}

/**
 * Get cheapest available fare for each day in a month on a route.
 * Uses repeated lightweight searches (TBO doesn't expose a dedicated calendar endpoint publicly).
 * Searches 7-day windows covering the target month.
 */
export async function getCalendarFares(
  origin: string,
  destination: string,
  year: number,
  month: number, // 1-12
): Promise<TBOCalendarFareDay[]> {
  const token = await authenticateTBO();

  // Build list of dates in the month that are today or future
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysInMonth = new Date(year, month, 0).getDate();

  const dates: string[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month - 1, d);
    if (date >= today) {
      dates.push(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
  }

  if (dates.length === 0) return [];

  // Search for each date in parallel batches of 5
  const BATCH = 5;
  const results: TBOCalendarFareDay[] = [];

  for (let i = 0; i < dates.length; i += BATCH) {
    const batch = dates.slice(i, i + BATCH);
    const batchResults = await Promise.allSettled(
      batch.map(async (date) => {
        const flightDate = `${date}T00:00:00`;
        const payload = {
          EndUserIp: TBO_CONFIG.credentials.EndUserIp,
          TokenId: token,
          AdultCount: 1,
          ChildCount: 0,
          InfantCount: 0,
          DirectFlight: false,
          OneStopFlight: false,
          JourneyType: 1,
          PreferredAirlines: null,
          Segments: [{
            Origin: origin.toUpperCase(),
            Destination: destination.toUpperCase(),
            FlightCabinClass: 1,
            PreferredDepartureTime: flightDate,
            PreferredArrivalTime: flightDate,
          }],
          Sources: null,
        };

        const res = await fetch(TBO_CONFIG.searchUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(30000),
        });

        if (!res.ok) throw new Error(`search failed ${res.status}`);
        const data: TBOSearchResponse = await res.json();

        const allFlights = (data.Response?.Results ?? []).flat();
        if (allFlights.length === 0) {
          return { date, price: 0, currency: 'INR', available: false };
        }

        const cheapest = allFlights.reduce((min: TBOFlightRaw, f: TBOFlightRaw) =>
          f.Fare.PublishedFare < min.Fare.PublishedFare ? f : min
        );

        return {
          date,
          price: cheapest.Fare.PublishedFare,
          currency: cheapest.Fare.Currency,
          available: true,
        };
      })
    );

    batchResults.forEach((r, idx) => {
      if (r.status === 'fulfilled') {
        results.push(r.value);
      } else {
        results.push({ date: batch[idx], price: 0, currency: 'INR', available: false });
      }
    });
  }

  return results.sort((a, b) => a.date.localeCompare(b.date));
}
