import type { ChatCompletionTool } from 'groq-sdk/resources/chat/completions'
import { searchTBOFlights, type TBOFlightSearchParams } from '@/lib/tboAir'
import { queryRouteDelays } from '@/lib/kaggleDelays'
import { getAirportDelays, getFlightDelayStats, getFlightSchedule } from '@/lib/aerodatabox'
import { calculateEnhancedRisk } from '@/lib/riskEngine'
import { getAirportWeather, calculateWeatherRisk, isOpenWeatherAvailable } from '@/lib/openweather'
import { searchHotels, isTBOHotelAvailable, type HotelSearchResults } from '@/lib/tboHotel'

// ─── City-name → IATA lookup (shared by hotel + weather executors) ───────────

const CITY_NAME_TO_IATA: Record<string, string> = {
  // India
  'delhi': 'DEL', 'new delhi': 'DEL',
  'mumbai': 'BOM', 'bombay': 'BOM',
  'bangalore': 'BLR', 'bengaluru': 'BLR',
  'pune': 'PNQ',
  'hyderabad': 'HYD',
  'chennai': 'MAA', 'madras': 'MAA',
  'kolkata': 'CCU', 'calcutta': 'CCU',
  'goa': 'GOI',
  'ahmedabad': 'AMD',
  'kochi': 'COK', 'cochin': 'COK',
  // Middle East
  'dubai': 'DXB',
  'abu dhabi': 'AUH',
  'doha': 'DOH',
  // Europe
  'london': 'LHR',
  'paris': 'CDG',
  'frankfurt': 'FRA',
  'amsterdam': 'AMS',
  'madrid': 'MAD',
  'barcelona': 'BCN',
  'rome': 'FCO',
  'zurich': 'ZRH',
  'vienna': 'VIE',
  // North America
  'new york': 'JFK', 'nyc': 'JFK',
  'los angeles': 'LAX',
  'chicago': 'ORD',
  'miami': 'MIA',
  'san francisco': 'SFO',
  'seattle': 'SEA',
  'boston': 'BOS',
  // Asia-Pacific
  'singapore': 'SIN',
  'hong kong': 'HKG',
  'tokyo': 'NRT',
  'beijing': 'PEK',
  'shanghai': 'PVG',
  'seoul': 'ICN',
  'kuala lumpur': 'KUL',
  'bangkok': 'BKK',
  'sydney': 'SYD',
  'melbourne': 'MEL',
  'auckland': 'AKL',
}

/** Resolve city name or IATA code to an IATA code */
function resolveIATA(input: string): string {
  const lower = input.trim().toLowerCase()
  return CITY_NAME_TO_IATA[lower] ?? input.toUpperCase()
}

// ─── AI Tool Definitions ────────────────────────────────────────────────────

/**
 * Tools available to the AI for function calling
 * These match the OpenAI function calling spec
 */
export const AI_TOOLS: ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'searchFlights',
      description: 'Search for available flights between two airports on a specific date. Returns real-time flight options with prices, times, and risk scores.',
      parameters: {
        type: 'object',
        properties: {
          origin: {
            type: 'string',
            description: 'IATA airport code for departure (e.g., DXB for Dubai, JFK for New York)',
          },
          destination: {
            type: 'string',
            description: 'IATA airport code for arrival (e.g., DEL for Delhi, LHR for London)',
          },
          date: {
            type: 'string',
            description: 'Departure date in YYYY-MM-DD format (e.g., 2026-03-15)',
          },
          adults: {
            type: 'number',
            description: 'Number of adult passengers (minimum 1, maximum 9)',
            default: 1,
          },
          cabinClass: {
            type: 'string',
            enum: ['Economy', 'Business', 'First'],
            description: 'Cabin class preference',
            default: 'Economy',
          },
        },
        required: ['origin', 'destination', 'date'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'analyzeRisk',
      description: 'Analyze the risk score for a specific flight route. Returns detailed risk assessment including delay probability, weather impact, and historical reliability.',
      parameters: {
        type: 'object',
        properties: {
          origin: {
            type: 'string',
            description: 'IATA airport code for departure',
          },
          destination: {
            type: 'string',
            description: 'IATA airport code for arrival',
          },
          flightNumber: {
            type: 'string',
            description: 'Optional flight number for specific analysis (e.g., EK203)',
          },
        },
        required: ['origin', 'destination'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'getWeather',
      description: 'Get current weather conditions and forecast for a city or airport. Returns temperature, conditions, wind, and travel impact assessment.',
      parameters: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'City name, airport code, or "latitude,longitude" (e.g., Dubai, DXB, or 25.2048,55.2708)',
          },
          forecast: {
            type: 'boolean',
            description: 'Include 5-day forecast',
            default: false,
          },
        },
        required: ['location'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'searchHotels',
      description: 'Search for available hotels in a destination city. Returns hotel options with ratings, prices, and amenities.',
      parameters: {
        type: 'object',
        properties: {
          destination: {
            type: 'string',
            description: 'City name or airport code for hotel search (e.g., Delhi, DEL)',
          },
          checkIn: {
            type: 'string',
            description: 'Check-in date in YYYY-MM-DD format',
          },
          checkOut: {
            type: 'string',
            description: 'Check-out date in YYYY-MM-DD format',
          },
          guests: {
            type: 'number',
            description: 'Number of guests',
            default: 1,
          },
          maxPrice: {
            type: 'number',
            description: 'Maximum price per night in USD',
          },
        },
        required: ['destination', 'checkIn', 'checkOut'],
      },
    },
  },
]

// ─── Tool Execution Logic ───────────────────────────────────────────────────

/**
 * Execute a tool function call from the AI
 */
export async function executeAITool(
  toolName: string,
  args: Record<string, unknown>
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    console.log(`[AI Tools] Executing: ${toolName}`, args)

    switch (toolName) {
      case 'searchFlights':
        return await executeSearchFlights(args)
      
      case 'analyzeRisk':
        return await executeAnalyzeRisk(args)
      
      case 'getWeather':
        return await executeGetWeather(args)
      
      case 'searchHotels':
        return await executeSearchHotels(args)
      
      default:
        return {
          success: false,
          error: `Unknown tool: ${toolName}`,
        }
    }
  } catch (error) {
    console.error(`[AI Tools] Error executing ${toolName}:`, error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Tool execution failed',
    }
  }
}

// ─── Individual Tool Implementations ────────────────────────────────────────

async function executeSearchFlights(args: Record<string, unknown>) {
  const params: TBOFlightSearchParams = {
    origin: String(args.origin || '').toUpperCase(),
    destination: String(args.destination || '').toUpperCase(),
    date: String(args.date || ''),
    adults: Number(args.adults || 1),
    cabinClass: (args.cabinClass === 'Business' ? 3 : args.cabinClass === 'First' ? 4 : 1) as 1 | 2 | 3 | 4,
  }

  // Search TBO flights
  let flights: any[] = []
  try {
    flights = await searchTBOFlights(params)
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Flight search failed',
    }
  }

  if (!flights || flights.length === 0) {
    return {
      success: false,
      error: 'No flights found for this route and date',
    }
  }

  // Get historical Kaggle data
  const stats = await queryRouteDelays({ origin: params.origin, destination: params.destination })
  
  // Get live airport delays
  const liveDelays = await getAirportDelays([params.origin, params.destination])
  const originDelay = liveDelays?.delays.find(d => d.iata === params.origin)
  const destDelay = liveDelays?.delays.find(d => d.iata === params.destination)
  
  const currentDepartureDelayObj = originDelay?.departures || { averageDelayMinutes: 0 }

  // Enhance with risk scores
  const flightsWithRisk = await Promise.all(
    flights.slice(0, 8).map(async (flight) => {
      // Calculate risk score
      const riskInput = {
        flightNumber: flight.flightNumber,
        origin: params.origin,
        destination: params.destination,
        departureTime: flight.departureTime,
        arrivalTime: flight.arrivalTime,
        historicalDelayRate: stats?.delayRate || 0.2,
        reliabilityScore: stats?.reliabilityScore || 75,
        weatherScore: 0,
        routeFrequencyScore: 0.8,
        airlinePerformanceScore: 0.8
      }

      const riskAssessment = await calculateEnhancedRisk(riskInput, currentDepartureDelayObj.averageDelayMinutes)

      return {
        ...flight,
        riskScore: riskAssessment.overallScore,
        riskLevel: riskAssessment.riskLevel,
        riskSummary: riskAssessment.summary,
        riskFactors: {
          historical: { score: Math.round(riskAssessment.factors.historical.weightedScore), label: 'Historical delays' },
          weather:    { score: Math.round(riskAssessment.factors.weather.weightedScore),    label: 'Weather conditions' },
          route:      { score: Math.round(riskAssessment.factors.route.weightedScore),      label: 'Route reliability' },
          airline:    { score: Math.round(riskAssessment.factors.airline.weightedScore),    label: 'Airline performance' },
        },
        insuranceRecommended: riskAssessment.insuranceRecommendation.recommended,
      }
    })
  )

  return {
    success: true,
    data: {
      route: `${params.origin} → ${params.destination}`,
      date: params.date,
      count: flights.length,
      flights: flightsWithRisk,
    },
  }
}

async function executeAnalyzeRisk(args: Record<string, unknown>) {
  const origin = String(args.origin || '').toUpperCase()
  const destination = String(args.destination || '').toUpperCase()
  const flightNumber = String(args.flightNumber || 'Unknown')

  // Get historical Kaggle data
  const stats = await queryRouteDelays({ origin, destination })
  
  // Get live airport delays
  const liveDelays = await getAirportDelays([origin, destination])
  const originDelay = liveDelays?.delays.find(d => d.iata === origin)
  const destDelay = liveDelays?.delays.find(d => d.iata === destination)

  if (!stats) {
    return {
      success: false,
      error: 'Unable to analyze risk for this route',
    }
  }

  // Calculate live congestion/delay impact
  const currentDepartureDelayObj = originDelay?.departures || { averageDelayMinutes: 0 }
  const currentArrivalDelayObj = destDelay?.arrivals || { averageDelayMinutes: 0 }

  // Use riskEngine (Mocking enhanced input, since we don't have weather here)
  const riskInput = {
    flightNumber,
    origin,
    destination,
    departureTime: new Date().toISOString(),
    arrivalTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    historicalDelayRate: stats.delayRate,
    routeFrequencyScore: stats.reliabilityScore / 100,
    airlinePerformanceScore: 0.8, // Fallback
    weatherScore: 0, 
    // we also inject simulated layover and duration
    durationMinutes: 240,
    layoverMinutes: 0,
    isRedEye: false,
    refundability: 'full' as const
  }

  const riskAssessment = await calculateEnhancedRisk(riskInput, currentDepartureDelayObj.averageDelayMinutes) // Passing delay config to congestion/aircraft count fallback

  return {
    success: true,
    data: {
      route: `${origin} → ${destination}`,
      riskScore: riskAssessment.overallScore, // mapped to score
      riskLevel: riskAssessment.riskLevel,
      factors: riskAssessment.factors,
      historicalData: {
        totalFlights: stats.totalFlights,
        delayRate: `${(stats.delayRate * 100).toFixed(1)}%`,
        reliability: `${stats.reliabilityScore}/100`,
      },
      liveAirportConditions: {
        originAvgDelayMins: currentDepartureDelayObj.averageDelayMinutes,
        destAvgDelayMins: currentArrivalDelayObj.averageDelayMinutes
      },
      recommendation: riskAssessment.summary,
    },
  }
}

async function executeGetWeather(args: Record<string, unknown>) {
  const location = resolveIATA(String(args.location || ''))
  const includeForecast = Boolean(args.forecast)

  // Check if OpenWeather API is available
  if (!isOpenWeatherAvailable()) {
    return {
      success: false,
      error: 'Weather API not configured. OpenWeather API key required.',
      data: null,
    }
  }

  try {
    // Get current weather for the airport
    const weather = await getAirportWeather(location)
    
    if (!weather) {
      return {
        success: false,
        error: `Weather data not available for ${location}. Please use a valid IATA airport code.`,
        data: null,
      }
    }

    // Calculate weather-related flight risk
    const weatherRisk = calculateWeatherRisk(weather)
    
    // Determine travel impact
    let flightRisk = 'low'
    let recommendation = 'Good weather conditions for flying'
    
    if (weatherRisk >= 70) {
      flightRisk = 'high'
      recommendation = 'Significant flight delays/cancellations likely due to weather. Consider alternative dates.'
    } else if (weatherRisk >= 40) {
      flightRisk = 'medium'
      recommendation = 'Weather may cause minor delays. Monitor flight status closely.'
    } else if (weatherRisk >= 20) {
      flightRisk = 'low'
      recommendation = 'Minor weather impact possible, but flights should operate normally.'
    }

    return {
      success: true,
      data: {
        location,
        current: {
          temperature: weather.temperature,
          condition: weather.condition,
          description: weather.description,
          humidity: weather.humidity,
          windSpeed: weather.windSpeed,
          visibility: (weather.visibility / 1000).toFixed(1) + ' km',
          pressure: weather.pressure,
        },
        weatherRiskScore: weatherRisk,
        travelImpact: {
          flightRisk,
          recommendation,
        },
        timestamp: weather.timestamp,
      },
    }
  } catch (error) {
    console.error('[executeGetWeather] Error:', error)
    return {
      success: false,
      error: 'Failed to retrieve weather data',
      data: null,
    }
  }
}

async function executeSearchHotels(args: Record<string, unknown>) {
  const rawDest = String(args.destination || args.location || '')
  const location = resolveIATA(rawDest)
  const checkIn = String(args.checkIn || '')
  const checkOut = String(args.checkOut || '')
  const adults = Number(args.guests ?? args.adults ?? 1)

  // Check if TBO Hotel API is configured
  if (!isTBOHotelAvailable()) {
    return {
      success: false,
      error: 'Hotel API not configured. TBO Hotel credentials required.',
      data: { hotels: [], message: 'Hotel search unavailable' },
    }
  }

  // Validate inputs
  if (!location || !checkIn || !checkOut) {
    return {
      success: false,
      error: 'Missing required parameters: location, checkIn, checkOut',
      data: { hotels: [] },
    }
  }

  try {
    // Search hotels using TBO Hotel API
    const results = await searchHotels({
      cityCode: location,
      checkIn,
      checkOut,
      adults,
      rooms: 1,
      maxResults: 5,
      nationality: 'IN',
      currency: 'INR',
    })

    if (!results || results.hotels.length === 0) {
      return {
        success: true,
        data: {
          hotels: [],
          message: `No hotel options found for ${location} from ${checkIn} to ${checkOut}. Try adjusting dates.`,
          totalFound: 0,
        },
      }
    }

    // Detect if these are curated fallback results
    const isFallback = !!(results as HotelSearchResults & { isFallback?: boolean }).isFallback

    // Format hotels for AI response
    const formattedHotels = results.hotels.map((hotel) => ({
      name: hotel.hotelName,
      address: hotel.address,
      rating: hotel.rating ? `${hotel.rating} stars` : 'Rating unavailable',
      price: `${hotel.currency} ${hotel.minPrice.toLocaleString()} per night`,
      refundable: hotel.refundable,
      amenities: hotel.amenities.slice(0, 5).join(', ') || 'Standard amenities',
      distanceFromAirport: hotel.distanceFromAirport 
        ? `${hotel.distanceFromAirport.toFixed(1)} km` 
        : undefined,
    }))

    return {
      success: true,
      data: {
        hotels: formattedHotels,
        totalFound: results.totalCount,
        location,
        checkIn,
        checkOut,
        message: isFallback
          ? `Showing ${formattedHotels.length} curated hotel options in ${location}. These are representative properties — live availability may vary.`
          : `Found ${results.totalCount} hotels in ${location}. Showing top ${formattedHotels.length}.`,
        source: isFallback ? 'curated' : 'live',
        searchId: results.searchId,
      },
    }
  } catch (error) {
    console.error('[executeSearchHotels] Error:', error)
    return {
      success: false,
      error: 'Failed to search hotels. Please try again.',
      data: { hotels: [] },
    }
  }
}
