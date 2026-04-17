/**
 * OpenWeather API Integration
 * Free tier: 1,000 calls/day, 5-day forecast
 * Docs: https://openweathermap.org/api
 */

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY
const BASE_URL = 'https://api.openweathermap.org/data/2.5'

// ─── Types ──────────────────────────────────────────────────────────────────

export interface WeatherConditions {
  temperature: number // Celsius
  condition: string // "Clear", "Clouds", "Rain", etc.
  description: string // "few clouds", "light rain"
  humidity: number // percentage
  windSpeed: number // m/s
  visibility: number // meters
  pressure: number // hPa
  timestamp: string // ISO 8601
  icon: string // weather icon code
}

export interface WeatherForecast {
  location: {
    city: string
    country: string
    lat: number
    lon: number
  }
  current: WeatherConditions
  forecast: WeatherConditions[]
}

interface OpenWeatherResponse {
  coord?: { lon: number; lat: number }
  weather: Array<{
    id: number
    main: string // Clear, Clouds, Rain, Snow
    description: string
    icon: string
  }>
  main: {
    temp: number // Kelvin
    feels_like: number
    temp_min: number
    temp_max: number
    pressure: number
    humidity: number
  }
  visibility: number
  wind: {
    speed: number
    deg: number
  }
  dt: number // Unix timestamp
  sys?: {
    country: string
  }
  name?: string
}

interface ForecastResponse {
  list: Array<{
    dt: number
    main: {
      temp: number
      temp_min: number
      temp_max: number
      pressure: number
      humidity: number
    }
    weather: Array<{
      id: number
      main: string
      description: string
      icon: string
    }>
    wind: {
      speed: number
      deg: number
    }
    visibility: number
    dt_txt: string
  }>
  city: {
    name: string
    country: string
    coord: { lat: number; lon: number }
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function kelvinToCelsius(kelvin: number): number {
  return Math.round((kelvin - 273.15) * 10) / 10
}

function parseWeatherConditions(data: OpenWeatherResponse | ForecastResponse['list'][0]): WeatherConditions {
  const weather = data.weather[0]
  const main = data.main
  const wind = data.wind

  return {
    temperature: kelvinToCelsius(main.temp),
    condition: weather.main,
    description: weather.description,
    humidity: main.humidity,
    windSpeed: Math.round(wind.speed * 10) / 10,
    visibility: data.visibility,
    pressure: main.pressure,
    timestamp: new Date(data.dt * 1000).toISOString(),
    icon: weather.icon,
  }
}

// ─── Airport Coordinates ────────────────────────────────────────────────────
// Major airports for flight risk analysis

const AIRPORT_COORDS: Record<string, { lat: number; lon: number; name: string; city: string }> = {
  // Middle East
  DXB: { lat: 25.2532, lon:  55.3657, name: 'Dubai International',         city: 'Dubai' },
  AUH: { lat: 24.4330, lon:  54.6511, name: 'Abu Dhabi International',      city: 'Abu Dhabi' },
  DOH: { lat: 25.2731, lon:  51.6080, name: 'Hamad International',          city: 'Doha' },
  RUH: { lat: 24.9576, lon:  46.6988, name: 'King Khalid International',    city: 'Riyadh' },
  JED: { lat: 21.6796, lon:  39.1565, name: 'King Abdulaziz International', city: 'Jeddah' },
  MCT: { lat: 23.5932, lon:  58.2844, name: 'Muscat International',         city: 'Muscat' },
  KWI: { lat: 29.2267, lon:  47.9689, name: 'Kuwait International',         city: 'Kuwait City' },
  BAH: { lat: 26.2708, lon:  50.6336, name: 'Bahrain International',        city: 'Manama' },
  AMM: { lat: 31.7226, lon:  35.9932, name: 'Queen Alia International',     city: 'Amman' },
  BEY: { lat: 33.8208, lon:  35.4883, name: 'Rafic Hariri International',   city: 'Beirut' },
  // India
  DEL: { lat: 28.5562, lon:  77.1000, name: 'Indira Gandhi International',  city: 'New Delhi' },
  BOM: { lat: 19.0896, lon:  72.8681, name: 'Chhatrapati Shivaji',          city: 'Mumbai' },
  BLR: { lat: 13.1986, lon:  77.7066, name: 'Kempegowda International',     city: 'Bangalore' },
  MAA: { lat: 12.9941, lon:  80.1709, name: 'Chennai International',        city: 'Chennai' },
  CCU: { lat: 22.6547, lon:  88.4467, name: 'Netaji Subhas Chandra Bose',   city: 'Kolkata' },
  HYD: { lat: 17.2403, lon:  78.4294, name: 'Rajiv Gandhi International',   city: 'Hyderabad' },
  COK: { lat:  9.9944, lon:  76.2672, name: 'Cochin International',         city: 'Kochi' },
  JAI: { lat: 26.8242, lon:  75.8122, name: 'Jaipur International',         city: 'Jaipur' },
  TRV: { lat:  8.4812, lon:  76.9212, name: 'Trivandrum International',     city: 'Thiruvananthapuram' },
  // South Asia
  DAC: { lat: 23.8433, lon:  90.3979, name: 'Hazrat Shahjalal International', city: 'Dhaka' },
  KHI: { lat: 24.9065, lon:  67.1608, name: 'Jinnah International',         city: 'Karachi' },
  LHE: { lat: 31.5216, lon:  74.4036, name: 'Allama Iqbal International',   city: 'Lahore' },
  ISB: { lat: 33.5467, lon:  72.8167, name: 'Islamabad International',      city: 'Islamabad' },
  CMB: { lat:  7.1808, lon:  79.8841, name: 'Bandaranaike International',   city: 'Colombo' },
  KTM: { lat: 27.6966, lon:  85.3591, name: 'Tribhuvan International',      city: 'Kathmandu' },
  MLE: { lat:  4.1918, lon:  73.5290, name: 'Velana International',         city: 'Malé' },
  // Europe
  LHR: { lat: 51.4700, lon:  -0.4543, name: 'Heathrow',                    city: 'London' },
  LGW: { lat: 51.1537, lon:  -0.1821, name: 'Gatwick',                     city: 'London' },
  CDG: { lat: 49.0097, lon:   2.5479, name: 'Charles de Gaulle',            city: 'Paris' },
  FRA: { lat: 50.0379, lon:   8.5622, name: 'Frankfurt',                   city: 'Frankfurt' },
  AMS: { lat: 52.3086, lon:   4.7639, name: 'Schiphol',                    city: 'Amsterdam' },
  MUC: { lat: 48.3537, lon:  11.7860, name: 'Munich Airport',              city: 'Munich' },
  BCN: { lat: 41.2971, lon:   2.0785, name: 'El Prat',                     city: 'Barcelona' },
  MAD: { lat: 40.4936, lon:  -3.5668, name: 'Barajas',                     city: 'Madrid' },
  FCO: { lat: 41.8003, lon:  12.2389, name: 'Leonardo da Vinci',           city: 'Rome' },
  ZRH: { lat: 47.4647, lon:   8.5492, name: 'Zürich Airport',              city: 'Zürich' },
  VIE: { lat: 48.1103, lon:  16.5697, name: 'Vienna International',        city: 'Vienna' },
  BRU: { lat: 50.9010, lon:   4.4844, name: 'Brussels Airport',            city: 'Brussels' },
  CPH: { lat: 55.6180, lon:  12.6560, name: 'Copenhagen Airport',          city: 'Copenhagen' },
  ARN: { lat: 59.6519, lon:  17.9186, name: 'Arlanda',                     city: 'Stockholm' },
  OSL: { lat: 60.1976, lon:  11.1004, name: 'Gardermoen',                  city: 'Oslo' },
  HEL: { lat: 60.3172, lon:  24.9633, name: 'Helsinki-Vantaa',             city: 'Helsinki' },
  ATH: { lat: 37.9364, lon:  23.9445, name: 'Athens Eleftherios Venizelos', city: 'Athens' },
  IST: { lat: 41.2753, lon:  28.7519, name: 'Istanbul Airport',            city: 'Istanbul' },
  LIS: { lat: 38.7756, lon:  -9.1354, name: 'Humberto Delgado',            city: 'Lisbon' },
  DUB: { lat: 53.4213, lon:  -6.2701, name: 'Dublin Airport',              city: 'Dublin' },
  WAW: { lat: 52.1657, lon:  20.9671, name: 'Warsaw Chopin',               city: 'Warsaw' },
  PRG: { lat: 50.1008, lon:  14.2600, name: 'Václav Havel Airport',        city: 'Prague' },
  BUD: { lat: 47.4389, lon:  19.2611, name: 'Ferenc Liszt Airport',        city: 'Budapest' },
  // North America
  JFK: { lat: 40.6413, lon: -73.7781, name: 'John F Kennedy',              city: 'New York' },
  EWR: { lat: 40.6895, lon: -74.1745, name: 'Newark Liberty',              city: 'Newark' },
  LAX: { lat: 33.9416, lon:-118.4085, name: 'Los Angeles International',   city: 'Los Angeles' },
  ORD: { lat: 41.9742, lon: -87.9073, name: "O'Hare International",        city: 'Chicago' },
  ATL: { lat: 33.6407, lon: -84.4277, name: 'Hartsfield-Jackson',          city: 'Atlanta' },
  DFW: { lat: 32.8998, lon: -97.0403, name: 'Dallas/Fort Worth',           city: 'Dallas' },
  DEN: { lat: 39.8561, lon:-104.6737, name: 'Denver International',        city: 'Denver' },
  SFO: { lat: 37.6213, lon:-122.3790, name: 'San Francisco International', city: 'San Francisco' },
  MIA: { lat: 25.7959, lon: -80.2870, name: 'Miami International',         city: 'Miami' },
  SEA: { lat: 47.4502, lon:-122.3088, name: 'Seattle-Tacoma',              city: 'Seattle' },
  BOS: { lat: 42.3656, lon: -71.0096, name: 'Boston Logan',                city: 'Boston' },
  IAD: { lat: 38.9531, lon: -77.4565, name: 'Washington Dulles',           city: 'Washington D.C.' },
  IAH: { lat: 29.9902, lon: -95.3368, name: 'George Bush Intercontinental', city: 'Houston' },
  LAS: { lat: 36.0840, lon:-115.1537, name: 'Harry Reid International',    city: 'Las Vegas' },
  MCO: { lat: 28.4312, lon: -81.3081, name: 'Orlando International',       city: 'Orlando' },
  YYZ: { lat: 43.6777, lon: -79.6248, name: 'Toronto Pearson',             city: 'Toronto' },
  YVR: { lat: 49.1967, lon:-123.1815, name: 'Vancouver International',     city: 'Vancouver' },
  YUL: { lat: 45.4706, lon: -73.7408, name: 'Montréal-Trudeau',            city: 'Montréal' },
  // Asia-Pacific
  SIN: { lat:  1.3644, lon: 103.9915, name: 'Changi',                      city: 'Singapore' },
  HKG: { lat: 22.3080, lon: 113.9185, name: 'Hong Kong International',     city: 'Hong Kong' },
  NRT: { lat: 35.7720, lon: 140.3929, name: 'Narita International',        city: 'Tokyo' },
  HND: { lat: 35.5494, lon: 139.7798, name: 'Haneda Airport',              city: 'Tokyo' },
  KIX: { lat: 34.4347, lon: 135.2440, name: 'Kansai International',        city: 'Osaka' },
  ICN: { lat: 37.4602, lon: 126.4407, name: 'Incheon International',       city: 'Seoul' },
  PEK: { lat: 40.0799, lon: 116.6031, name: 'Beijing Capital',             city: 'Beijing' },
  PKX: { lat: 39.5095, lon: 116.4105, name: 'Beijing Daxing',              city: 'Beijing' },
  PVG: { lat: 31.1443, lon: 121.8083, name: 'Shanghai Pudong',             city: 'Shanghai' },
  CAN: { lat: 23.3924, lon: 113.2990, name: 'Guangzhou Baiyun',            city: 'Guangzhou' },
  TPE: { lat: 25.0777, lon: 121.2330, name: 'Taiwan Taoyuan',              city: 'Taipei' },
  BKK: { lat: 13.6900, lon: 100.7501, name: 'Suvarnabhumi',                city: 'Bangkok' },
  DMK: { lat: 13.9126, lon: 100.6067, name: 'Don Mueang',                  city: 'Bangkok' },
  KUL: { lat:  2.7456, lon: 101.7099, name: 'Kuala Lumpur International',  city: 'Kuala Lumpur' },
  CGK: { lat: -6.1256, lon: 106.6559, name: 'Soekarno-Hatta',             city: 'Jakarta' },
  DPS: { lat: -8.7482, lon: 115.1672, name: 'Ngurah Rai',                  city: 'Bali' },
  MNL: { lat: 14.5086, lon: 121.0194, name: 'Ninoy Aquino International',  city: 'Manila' },
  SGN: { lat: 10.8188, lon: 106.6520, name: 'Tan Son Nhat',                city: 'Ho Chi Minh City' },
  HAN: { lat: 21.2187, lon: 105.8074, name: 'Noi Bai International',       city: 'Hanoi' },
  SYD: { lat:-33.9399, lon: 151.1753, name: 'Kingsford Smith',             city: 'Sydney' },
  MEL: { lat:-37.6690, lon: 144.8410, name: 'Melbourne Airport',           city: 'Melbourne' },
  BNE: { lat:-27.3842, lon: 153.1175, name: 'Brisbane Airport',            city: 'Brisbane' },
  PER: { lat:-31.9403, lon: 115.9669, name: 'Perth Airport',               city: 'Perth' },
  AKL: { lat:-37.0082, lon: 174.7917, name: 'Auckland Airport',            city: 'Auckland' },
  // Africa
  JNB: { lat:-26.1367, lon:  28.2411, name: 'O.R. Tambo International',    city: 'Johannesburg' },
  CPT: { lat:-33.9648, lon:  18.6017, name: 'Cape Town International',     city: 'Cape Town' },
  CAI: { lat: 30.1219, lon:  31.4056, name: 'Cairo International',         city: 'Cairo' },
  NBO: { lat: -1.3192, lon:  36.9275, name: 'Jomo Kenyatta International', city: 'Nairobi' },
  ADD: { lat:  8.9779, lon:  38.7993, name: 'Addis Ababa Bole International', city: 'Addis Ababa' },
  LOS: { lat:  6.5774, lon:   3.3212, name: 'Murtala Muhammed International', city: 'Lagos' },
  CMN: { lat: 33.3675, lon:  -7.5898, name: 'Mohammed V International',    city: 'Casablanca' },
  DAR: { lat: -6.8781, lon:  39.2026, name: 'Julius Nyerere International', city: 'Dar es Salaam' },
  // South America
  GRU: { lat:-23.4356, lon: -46.4731, name: 'São Paulo-Guarulhos',         city: 'São Paulo' },
  GIG: { lat:-22.8099, lon: -43.2506, name: 'Rio de Janeiro-Galeão',       city: 'Rio de Janeiro' },
  EZE: { lat:-34.8222, lon: -58.5358, name: 'Ministro Pistarini',          city: 'Buenos Aires' },
  SCL: { lat:-33.3930, lon: -70.7858, name: 'Arturo Merino Benítez',       city: 'Santiago' },
  BOG: { lat:  4.7016, lon: -74.1469, name: 'El Dorado International',     city: 'Bogotá' },
  LIM: { lat:-12.0219, lon: -77.1143, name: 'Jorge Chávez International',  city: 'Lima' },
}

// ─── API Functions ──────────────────────────────────────────────────────────

/**
 * Check if OpenWeather API is configured
 */
export function isOpenWeatherAvailable(): boolean {
  return !!OPENWEATHER_API_KEY && OPENWEATHER_API_KEY !== 'your_api_key_here'
}

/**
 * Get current weather for an airport by IATA code
 */
export async function getAirportWeather(iataCode: string): Promise<WeatherConditions | null> {
  if (!isOpenWeatherAvailable()) {
    console.warn('[OpenWeather] API key not configured')
    return null
  }

  const coords = AIRPORT_COORDS[iataCode.toUpperCase()]
  if (!coords) {
    console.warn(`[OpenWeather] Unknown airport code: ${iataCode}`)
    return null
  }

  try {
    const url = `${BASE_URL}/weather?lat=${coords.lat}&lon=${coords.lon}&appid=${OPENWEATHER_API_KEY}`
    const response = await fetch(url, { next: { revalidate: 1800 } }) // Cache 30 min

    if (!response.ok) {
      console.error(`[OpenWeather] API error: ${response.status}`)
      return null
    }

    const data: OpenWeatherResponse = await response.json()
    return parseWeatherConditions(data)
  } catch (error) {
    console.error('[OpenWeather] Error fetching weather:', error)
    return null
  }
}

/**
 * Get 5-day forecast for an airport
 */
export async function getAirportForecast(iataCode: string): Promise<WeatherForecast | null> {
  if (!isOpenWeatherAvailable()) {
    console.warn('[OpenWeather] API key not configured')
    return null
  }

  const coords = AIRPORT_COORDS[iataCode.toUpperCase()]
  if (!coords) {
    console.warn(`[OpenWeather] Unknown airport code: ${iataCode}`)
    return null
  }

  try {
    const url = `${BASE_URL}/forecast?lat=${coords.lat}&lon=${coords.lon}&appid=${OPENWEATHER_API_KEY}`
    const response = await fetch(url, { next: { revalidate: 3600 } }) // Cache 1 hour

    if (!response.ok) {
      console.error(`[OpenWeather] API error: ${response.status}`)
      return null
    }

    const data: ForecastResponse = await response.json()
    const current = await getAirportWeather(iataCode)

    return {
      location: {
        city: coords.city,
        country: data.city.country,
        lat: coords.lat,
        lon: coords.lon,
      },
      current: current || parseWeatherConditions(data.list[0]),
      forecast: data.list.slice(0, 12).map(parseWeatherConditions), // Next 3 days (8 per day)
    }
  } catch (error) {
    console.error('[OpenWeather] Error fetching forecast:', error)
    return null
  }
}

/**
 * Calculate weather risk score (0-100)
 * Used for flight risk analysis
 */
export function calculateWeatherRisk(weather: WeatherConditions): number {
  let risk = 0

  // Poor visibility
  if (weather.visibility < 1000) risk += 40
  else if (weather.visibility < 5000) risk += 20
  else if (weather.visibility < 10000) risk += 10

  // Adverse weather conditions
  if (weather.condition === 'Thunderstorm') risk += 30
  else if (weather.condition === 'Snow') risk += 25
  else if (weather.condition === 'Rain') risk += 15
  else if (weather.condition === 'Drizzle') risk += 8
  else if (weather.condition === 'Fog' || weather.condition === 'Mist') risk += 20

  // High winds
  if (weather.windSpeed > 15) risk += 20 // >54 km/h
  else if (weather.windSpeed > 10) risk += 10 // >36 km/h

  // Extreme temperatures (operational issues)
  if (weather.temperature < -20 || weather.temperature > 45) risk += 15

  return Math.min(risk, 100)
}

/**
 * Get weather summary for multiple airports
 */
export async function getBulkAirportWeather(iataCodes: string[]): Promise<Map<string, WeatherConditions | null>> {
  const results = new Map<string, WeatherConditions | null>()
  
  // Fetch in parallel
  await Promise.all(
    iataCodes.map(async (code) => {
      const weather = await getAirportWeather(code)
      results.set(code.toUpperCase(), weather)
    })
  )

  return results
}
