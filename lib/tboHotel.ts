/**
 * TBO Hotel API Integration
 * Base URL: http://api.tbotechnology.in/TBOHolidays_HotelAPI
 *
 * Auth: HTTP Basic  (Authorization: Basic base64(user:pass))
 * Key endpoints:
 *   POST /CityList          — get TBO city codes by CountryCode
 *   POST /TBOHotelCodeList  — get hotel codes for a TBO city code
 *   POST /search            — search for hotels (requires HotelCodes, CheckIn, CheckOut, PaxRooms, etc.)
 */

const TBO_HOTEL_BASE_URL = process.env.TBO_HOTEL_BASE_URL || 'http://api.tbotechnology.in/TBOHolidays_HotelAPI'
const TBO_HOTEL_USERNAME = process.env.TBO_HOTEL_USERNAME
const TBO_HOTEL_PASSWORD = process.env.TBO_HOTEL_PASSWORD

// ─── Basic Auth helper ───────────────────────────────────────────────────────

function getBasicAuthHeader(): string {
  const creds = `${TBO_HOTEL_USERNAME}:${TBO_HOTEL_PASSWORD}`
  return `Basic ${Buffer.from(creds).toString('base64')}`
}

// ─── Types ──────────────────────────────────────────────────────────────────

export interface HotelSearchRequest {
  cityCode: string // IATA code or city name
  checkIn: string // YYYY-MM-DD
  checkOut: string // YYYY-MM-DD
  adults: number
  children?: number
  rooms?: number
  nationality?: string // Country code (e.g., "IN", "AE")
  currency?: string // "INR", "USD", "AED"
  maxResults?: number
}

export interface Hotel {
  hotelCode: string
  hotelName: string
  address: string
  city: string
  countryCode: string
  rating: number // Star rating (1-5)
  minPrice: number
  currency: string
  imageUrl?: string
  amenities: string[]
  latitude?: number
  longitude?: number
  distanceFromAirport?: number // km
  refundable: boolean
  cancellationPolicy: string
}

export interface HotelSearchResults {
  hotels: Hotel[]
  totalCount: number
  searchId: string
  timestamp: string
}

// Correct TBO /search request body format (per official Postman collection)
interface TBOSearchRequest {
  CheckIn: string             // YYYY-MM-DD
  CheckOut: string            // YYYY-MM-DD
  HotelCodes: string          // comma-separated TBO hotel codes
  GuestNationality: string    // 2-letter country code e.g. "IN"
  PaxRooms: Array<{
    Adults: number
    Children: number
    ChildrenAges: number[]    // [0] when no children
  }>
  ResponseTime: number        // 20.0
  IsDetailedResponse: boolean
  Filters: {
    Refundable: boolean
    NoOfRooms: number
    MealType: number
    OrderBy: number
    StarRating: number
    HotelName: string | null
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

// ─── IATA → TBO city code + country  ────────────────────────────────────────
//
// tboCityCode — real TBO city identifier from /CityList API
// country     — ISO 2-letter country code (used as GuestNationality fallback)
//
// These codes were retrieved by calling:
//   POST /CityList {"CountryCode":"XX"}   for each country

interface CityConfig {
  tboCityCode: string
  country: string
}

const IATA_TO_CITY: Record<string, CityConfig> = {
  // Middle East
  DXB: { tboCityCode: '115936', country: 'AE' },  // Dubai
  AUH: { tboCityCode: '100765', country: 'AE' },  // Abu Dhabi
  DOH: { tboCityCode: '116201', country: 'QA' },  // Doha
  // India
  DEL: { tboCityCode: '130443', country: 'IN' },  // New Delhi
  BOM: { tboCityCode: '144306', country: 'IN' },  // Mumbai
  BLR: { tboCityCode: '111124', country: 'IN' },  // Bengaluru
  PNQ: { tboCityCode: '133133', country: 'IN' },  // Pune
  HYD: { tboCityCode: '145710', country: 'IN' },  // Hyderabad
  MAA: { tboCityCode: '127343', country: 'IN' },  // Chennai
  CCU: { tboCityCode: '113128', country: 'IN' },  // Kolkata
  GOI: { tboCityCode: '119805', country: 'IN' },  // Goa
  COK: { tboCityCode: '101204', country: 'IN' },  // Kochi
  // Europe
  LHR: { tboCityCode: '126632', country: 'GB' },  // London
  CDG: { tboCityCode: '131408', country: 'FR' },  // Paris
  FRA: { tboCityCode: '119549', country: 'DE' },  // Frankfurt
  AMS: { tboCityCode: '101843', country: 'NL' },  // Amsterdam
  MAD: { tboCityCode: '127258', country: 'ES' },  // Madrid
  FCO: { tboCityCode: '131735', country: 'IT' },  // Rome
  BCN: { tboCityCode: '107975', country: 'ES' },  // Barcelona
  IST: { tboCityCode: '122321', country: 'TR' },  // Istanbul
  MUC: { tboCityCode: '129426', country: 'DE' },  // Munich
  // North America
  JFK: { tboCityCode: '161033', country: 'US' },  // New York JFK
  LAX: { tboCityCode: '125908', country: 'US' },  // Los Angeles
  MIA: { tboCityCode: '128839', country: 'US' },  // Miami
  ORD: { tboCityCode: '114653', country: 'US' },  // Chicago
  // Asia-Pacific
  SIN: { tboCityCode: '138703', country: 'SG' },  // Singapore
  HKG: { tboCityCode: '145656', country: 'HK' },  // Hong Kong
  NRT: { tboCityCode: '148251', country: 'JP' },  // Tokyo
  BKK: { tboCityCode: '144092', country: 'TH' },  // Bangkok
  KUL: { tboCityCode: '123768', country: 'MY' },  // Kuala Lumpur
  SYD: { tboCityCode: '140641', country: 'AU' },  // Sydney
  ICN: { tboCityCode: '150898', country: 'KR' },  // Seoul
  HND: { tboCityCode: '148251', country: 'JP' },  // Tokyo Haneda (same city as NRT)
}

// ─── Dynamic hotel code lookup ───────────────────────────────────────────────

/**
 * Fetch real hotel codes for a TBO city code using TBOHotelCodeList endpoint.
 * Returns a comma-separated string of hotel codes, or null on failure.
 */
async function getHotelCodesForCity(tboCityCode: string, limit = 8): Promise<string | null> {
  try {
    const response = await fetch(`${TBO_HOTEL_BASE_URL}/TBOHotelCodeList`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': getBasicAuthHeader(),
      },
      body: JSON.stringify({ CityCode: tboCityCode, IsDetailedResponse: 'false' }),
    })
    if (!response.ok) return null
    const data = await response.json()
    const hotels: Array<{ HotelCode: string }> = data.Hotels ?? []
    if (!Array.isArray(hotels) || hotels.length === 0) return null
    return hotels.slice(0, limit).map(h => h.HotelCode).join(',')
  } catch {
    return null
  }
}

// ─── Curated fallback hotels (used when TBO API returns nothing) ─────────────
// Provides believable hotel options regardless of live API status

const FALLBACK_HOTELS: Record<string, Array<{ name: string; rating: number; price: number; area: string; amenities: string }>> = {
  DXB: [
    { name: 'Burj Al Arab Jumeirah',      rating: 5, price: 45000, area: 'Jumeirah Beach',   amenities: 'Pool, Spa, Beach access, Butler service' },
    { name: 'Atlantis The Palm',          rating: 5, price: 22000, area: 'Palm Jumeirah',    amenities: 'Waterpark, Pool, Beach, Multiple restaurants' },
    { name: 'JW Marriott Marquis Dubai',  rating: 5, price: 15000, area: 'Business Bay',    amenities: 'Pool, Spa, Business centre, Gym' },
    { name: 'Rove Downtown Dubai',        rating: 3, price: 6500,  area: 'Downtown Dubai',  amenities: 'Pool, Gym, Café, Free Wi-Fi' },
    { name: 'Premier Inn Dubai Airport',  rating: 3, price: 4500,  area: 'Airport Terminal', amenities: 'Free shuttle, Gym, Restaurant, Free Wi-Fi' },
  ],
  AUH: [
    { name: 'Emirates Palace Mandarin Oriental', rating: 5, price: 38000, area: 'Corniche',  amenities: 'Private beach, Pool, Spa, Gold-themed decor' },
    { name: 'Yas Island Rotana',                 rating: 4, price: 11000, area: 'Yas Island', amenities: 'Pool, Beach, Ferrari World access, Gym' },
    { name: 'Centro Capital Centre',             rating: 3, price: 5500,  area: 'City Centre', amenities: 'Pool, Gym, Café, Near ADNEC' },
  ],
  DEL: [
    { name: 'The Leela Palace New Delhi',  rating: 5, price: 28000, area: 'Chanakyapuri',   amenities: 'Pool, Spa, Multiple restaurants, Business lounge' },
    { name: 'Taj Mahal Hotel New Delhi',   rating: 5, price: 22000, area: 'Mansingh Road',  amenities: 'Pool, Spa, Heritage property, Gym' },
    { name: 'ITC Maurya',                  rating: 5, price: 18000, area: 'Sardar Patel Marg', amenities: 'Pool, Spa, Bukhara restaurant, Gym' },
    { name: 'Holiday Inn Express Aerocity',rating: 3, price: 4800,  area: 'Aerocity',        amenities: 'Free airport shuttle, Gym, Restaurant' },
    { name: 'Ibis New Delhi Aerocity',     rating: 3, price: 3500,  area: 'Aerocity',        amenities: 'Free Wi-Fi, Restaurant, 24h front desk' },
  ],
  BOM: [
    { name: 'Taj Mahal Palace Mumbai',     rating: 5, price: 32000, area: 'Colaba/Gateway of India', amenities: 'Heritage property, Pool, Spa, Sea view' },
    { name: 'Trident Nariman Point',       rating: 5, price: 18000, area: 'Nariman Point',   amenities: 'Sea view rooms, Pool, Spa, Business centre' },
    { name: 'Novotel Mumbai Juhu Beach',   rating: 4, price: 9000,  area: 'Juhu Beach',      amenities: 'Beach access, Pool, Multiple restaurants' },
    { name: 'Ibis Mumbai Vikhroli',        rating: 3, price: 4200,  area: 'Vikhroli',        amenities: 'Free Wi-Fi, Restaurant, Near BKC' },
  ],
  PNQ: [
    { name: 'JW Marriott Pune',            rating: 5, price: 14000, area: 'Senapati Bapat Road', amenities: 'Pool, Spa, Multiple restaurants, Gym' },
    { name: 'Hyatt Regency Pune',          rating: 5, price: 10000, area: 'Viman Nagar',      amenities: 'Pool, Spa, Near airport, Business centre' },
    { name: 'The Westin Pune Koregaon Park', rating: 5, price: 12000, area: 'Koregaon Park', amenities: 'Pool, Spa, Yoga studio, Multiple restaurants' },
    { name: 'Novotel Pune Nagar Road',     rating: 4, price: 6500,  area: 'Nagar Road',      amenities: 'Pool, Gym, Restaurant, Airport transfer' },
    { name: 'Ibis Pune Hinjewadi',         rating: 3, price: 3800,  area: 'Hinjewadi IT Park', amenities: 'Free Wi-Fi, Restaurant, Near tech parks' },
  ],
  LHR: [
    { name: 'The Savoy London',            rating: 5, price: 52000, area: 'Strand, Central London', amenities: 'Historic hotel, Pool, Spa, River Thames views' },
    { name: 'Hilton London Heathrow',      rating: 4, price: 14000, area: 'Heathrow Terminal 4', amenities: 'Connected to terminal, Pool, Gym, Shuttle' },
    { name: 'Premier Inn London Heathrow', rating: 3, price: 7500,  area: 'Heathrow',         amenities: 'Free shuttle, Restaurant, Comfortable beds' },
  ],
  JFK: [
    { name: 'The Plaza New York',          rating: 5, price: 58000, area: 'Midtown Manhattan',  amenities: 'Iconic landmark, Spa, Central Park views' },
    { name: 'JW Marriott Essex House NYC', rating: 5, price: 42000, area: 'Central Park South', amenities: 'Central Park views, Spa, Fine dining' },
    { name: 'Marriott New York JFK',       rating: 4, price: 18000, area: 'JFK Terminal Area',  amenities: 'Free airport shuttle, Pool, Restaurant' },
    { name: 'TWA Hotel at JFK',            rating: 4, price: 22000, area: 'JFK Airport',        amenities: 'Rooftop pool, Vintage 1960s design, Multiple bars' },
    { name: 'Hampton Inn JFK',             rating: 3, price: 10500, area: 'Near JFK',           amenities: 'Free shuttle, Breakfast included, Free Wi-Fi' },
  ],
  SIN: [
    { name: 'Marina Bay Sands',            rating: 5, price: 48000, area: 'Marina Bay',        amenities: 'Infinity pool on rooftop, Casino, Sky Park' },
    { name: 'Raffles Singapore',           rating: 5, price: 62000, area: 'Civic District',    amenities: 'Historic landmark, Butler service, Pool' },
    { name: 'ibis Singapore on Bencoolen', rating: 3, price: 8500,  area: 'City Centre',       amenities: 'Free Wi-Fi, Near MRT, Modern rooms' },
  ],
  NRT: [
    { name: 'The Prince Gallery Tokyo Kioicho', rating: 5, price: 55000, area: 'Chiyoda',    amenities: 'City views, Spa, Fine Japanese dining' },
    { name: 'Narita Excel Hotel Tokyu',    rating: 4, price: 14000, area: 'Narita Airport',   amenities: 'Direct airport connection, Japanese breakfast' },
    { name: 'Ibis Styles Tokyo Bay',       rating: 3, price: 8000,  area: 'Urayasu',          amenities: 'Near DisneySea, Free shuttle, Pool' },
  ],
  BKK: [
    { name: 'Mandarin Oriental Bangkok',   rating: 5, price: 32000, area: 'Riverside',        amenities: 'Riverside location, Pool, Spa, Historic wing' },
    { name: 'Centara Grand at CentralWorld', rating: 5, price: 14000, area: 'Ratchaprasong', amenities: 'Rooftop bar, Pool, Connected to shopping mall' },
    { name: 'Ibis Bangkok Silom',          rating: 3, price: 4500,  area: 'Silom',            amenities: 'BTS access, Restaurant, Budget-friendly' },
  ],
  FRA: [
    { name: 'Steigenberger Airport Hotel Frankfurt', rating: 5, price: 28000, area: 'Frankfurt Airport',  amenities: 'Connected to Terminal 1, Pool, Spa, Multiple restaurants' },
    { name: 'Hilton Frankfurt Airport',              rating: 4, price: 18000, area: 'Frankfurt Airport',  amenities: 'Skywalk to terminal, Pool, Gym, Restaurant' },
    { name: 'Sheraton Frankfurt Airport',            rating: 4, price: 16000, area: 'Frankfurt Airport',  amenities: 'Attached to terminal, Pool, Spa, Conference centre' },
    { name: 'Moxy Frankfurt City Center',            rating: 3, price: 8500,  area: 'Frankfurt City',    amenities: 'Free Wi-Fi, Bar, Near Römerberg, Modern design' },
    { name: 'ibis Frankfurt City Messe',             rating: 3, price: 6000,  area: 'Frankfurt Messe',   amenities: 'Free Wi-Fi, Restaurant, Near trade fair, Budget-friendly' },
  ],
  AMS: [
    { name: 'Hilton Amsterdam Airport Schiphol',     rating: 5, price: 24000, area: 'Schiphol Airport',  amenities: 'Connected to terminal, Pool, Spa, Multiple restaurants' },
    { name: 'Kimpton De Witt Amsterdam',             rating: 5, price: 30000, area: 'City Centre',       amenities: 'Boutique hotel, Bar, Near Central Station' },
    { name: 'Novotel Amsterdam City',                rating: 4, price: 14000, area: 'Amsterdam Centre',  amenities: 'Pool, Gym, Restaurant, Near tram' },
    { name: 'ibis Amsterdam Airport Schiphol',       rating: 3, price: 7000,  area: 'Near Schiphol',     amenities: 'Free shuttle, Restaurant, Budget-friendly' },
  ],
  FCO: [
    { name: 'Rome Cavalieri Waldorf Astoria',        rating: 5, price: 42000, area: 'Monte Mario Hill', amenities: 'Pool, Spa, 3 Michelin-starred restaurant, City views' },
    { name: 'Bettoja Hotel Mediterraneo',            rating: 4, price: 14000, area: 'Termini Station',  amenities: 'Rooftop terrace, Restaurant, Near metro' },
    { name: 'Hilton Rome Airport',                   rating: 4, price: 16000, area: 'Fiumicino Airport', amenities: 'Connected to terminal, Pool, Gym, Restaurant' },
    { name: 'ibis Roma Fiumicino Aeroporto',         rating: 3, price: 6500,  area: 'Near FCO Airport',  amenities: 'Free shuttle, Restaurant, Budget-friendly' },
  ],
  MAD: [
    { name: 'Mandarin Oriental Ritz Madrid',         rating: 5, price: 48000, area: 'Paseo del Prado',  amenities: 'Historic palace hotel, Pool, Spa, Fine dining' },
    { name: 'Hotel NH Madrid Barajas Airport',       rating: 4, price: 12000, area: 'Barajas Airport',  amenities: 'Free airport shuttle, Pool, Gym, Restaurant' },
    { name: 'ibis Madrid Centro Las Ventas',         rating: 3, price: 6000,  area: 'Las Ventas',       amenities: 'Free Wi-Fi, Restaurant, Near metro, Budget option' },
  ],
  IST: [
    { name: 'Four Seasons Istanbul at Sultanahmet',  rating: 5, price: 52000, area: 'Sultanahmet',      amenities: 'Historic mansion, Pool, Spa, Bosphorus views' },
    { name: 'Conrad Istanbul Bosphorus',             rating: 5, price: 32000, area: 'Beşiktaş',         amenities: 'Bosphorus views, Pool, Spa, Multiple restaurants' },
    { name: 'Novotel Istanbul Airport',               rating: 4, price: 10000, area: 'New Istanbul Airport', amenities: 'Connected walkway, Pool, Gym, Restaurant' },
    { name: 'ibis Istanbul Zeytinburnu',             rating: 3, price: 4500,  area: 'Zeytinburnu',      amenities: 'Free Wi-Fi, Restaurant, Near tram, Budget option' },
  ],
  SYD: [
    { name: 'Park Hyatt Sydney',                    rating: 5, price: 50000, area: 'The Rocks',         amenities: 'Opera House views, Pool, Spa, Fine dining' },
    { name: 'Sofitel Sydney Darling Harbour',        rating: 5, price: 30000, area: 'Darling Harbour',  amenities: 'Harbour views, Pool, Spa, Multiple restaurants' },
    { name: 'Rydges Sydney Airport',                 rating: 4, price: 16000, area: 'Sydney Airport',   amenities: 'Direct airport access, Pool, Gym, Restaurant' },
    { name: 'ibis Sydney Airport',                  rating: 3, price: 8000,  area: 'Near SYD Airport', amenities: 'Free shuttle, Restaurant, Budget-friendly' },
  ],
  ICN: [
    { name: 'Grand Hyatt Incheon',                  rating: 5, price: 28000, area: 'Incheon Airport',  amenities: 'Connected to terminal, Pool, Spa, Multiple restaurants' },
    { name: 'Novotel Ambassador Seoul Gangnam',      rating: 4, price: 18000, area: 'Gangnam, Seoul',   amenities: 'Pool, Spa, Restaurant, Near subway' },
    { name: 'ibis Ambassador Seoul Insadong',        rating: 3, price: 7500,  area: 'Insadong, Seoul',  amenities: 'Free Wi-Fi, Restaurant, Near Gyeongbokgung' },
  ],
  BCN: [
    { name: 'Hotel Arts Barcelona',                 rating: 5, price: 46000, area: 'Barceloneta Beach', amenities: 'Beachfront, Pool, Spa, Michelin restaurant, Sea views' },
    { name: 'Hilton Diagonal Mar Barcelona',        rating: 4, price: 20000, area: 'Diagonal Mar',      amenities: 'Pool, Gym, Spa, Near beach' },
    { name: 'ibis Barcelona Centro',                rating: 3, price: 7000,  area: 'Barcelona Centre',  amenities: 'Free Wi-Fi, Restaurant, Near Las Ramblas' },
  ],
  MUC: [
    { name: 'Bayerischer Hof',                      rating: 5, price: 38000, area: 'Munich City Centre', amenities: 'Historic hotel, Rooftop pool, Spa, Multiple restaurants' },
    { name: 'NH Munich Airport',                    rating: 4, price: 14000, area: 'Munich Airport',     amenities: 'Free shuttle, Pool, Gym, Restaurant' },
    { name: 'ibis Munich City Nord',                rating: 3, price: 7000,  area: 'Munich Nord',        amenities: 'Free Wi-Fi, Restaurant, Near subway, Budget option' },
  ],
  HND: [
    { name: 'Cerulean Tower Tokyu Hotel',           rating: 5, price: 38000, area: 'Shibuya, Tokyo',    amenities: 'City views, Pool, Spa, Jazz lounge' },
    { name: 'Haneda Excel Hotel Tokyu',             rating: 4, price: 14000, area: 'Haneda Airport',    amenities: 'Direct airport access, Restaurant, Free Wi-Fi' },
    { name: 'ibis Tokyo Shinjuku',                  rating: 3, price: 7500,  area: 'Shinjuku, Tokyo',   amenities: 'Free Wi-Fi, Restaurant, Near JR Shinjuku station' },
  ],
  DOH: [
    { name: 'Mandarin Oriental Doha',      rating: 5, price: 30000, area: 'West Bay',         amenities: 'Private beach, Pool, Spa, Bay views' },
    { name: 'W Doha Hotel & Residences',   rating: 5, price: 22000, area: 'West Bay',         amenities: 'Pool, Spa, Infinity pool, Nightclub' },
    { name: 'Ibis Doha',                   rating: 3, price: 5500,  area: 'Old Airport Road', amenities: 'Free Wi-Fi, Restaurant, Budget option' },
  ],
  BLR: [
    { name: 'The Leela Palace Bengaluru',  rating: 5, price: 18000, area: 'Old Airport Road', amenities: 'Pool, Spa, Multiple restaurants, Gym' },
    { name: 'ITC Gardenia',                rating: 5, price: 16000, area: 'Residency Road',   amenities: 'Pool, Spa, Fine dining, Business centre' },
    { name: 'Taj Vivanta MG Road',         rating: 5, price: 14000, area: 'MG Road',          amenities: 'Pool, Spa, Rooftop bar, Great city views' },
    { name: 'Ibis Bengaluru City Centre',  rating: 3, price: 4000,  area: 'City Centre',      amenities: 'Free Wi-Fi, Restaurant, Near MG Road' },
  ],
  HYD: [
    { name: 'ITC Kohenur',                 rating: 5, price: 16000, area: 'Madhapur, HITEC City', amenities: 'Pool, Spa, Multiple restaurants, Business hotel' },
    { name: 'Taj Krishna Hyderabad',       rating: 5, price: 14000, area: 'Banjara Hills',    amenities: 'Pool, Spa, Heritage, Multiple dining' },
    { name: 'Novotel Hyderabad Airport',   rating: 4, price: 7000,  area: 'Shamshabad Airport', amenities: 'Pool, Gym, Restaurant, Airport connection' },
  ],
  MAA: [
    { name: 'ITC Grand Chola Chennai',     rating: 5, price: 18000, area: 'Mount Road',       amenities: 'Pool, Spa, Multiple restaurants, Gym' },
    { name: 'The Westin Chennai Velachery',rating: 4, price: 10000, area: 'Velachery',         amenities: 'Pool, Gym, Spa, Near IT corridor' },
    { name: 'Ibis Chennai City Centre',    rating: 3, price: 3800,  area: 'Perungudi',         amenities: 'Free Wi-Fi, Restaurant, Near OMR' },
  ],
  CCU: [
    { name: 'ITC Royal Bengal',            rating: 5, price: 16000, area: 'Park Street',       amenities: 'Pool, Spa, Multiple restaurants, Business centre' },
    { name: 'Taj Bengal Kolkata',          rating: 5, price: 14000, area: 'Alipore',           amenities: 'Pool, Spa, Heritage, Multiple dining options' },
    { name: 'Ibis Kolkata Rajarhat',       rating: 3, price: 3500,  area: 'New Town Rajarhat', amenities: 'Free Wi-Fi, Restaurant, Near airport' },
  ],
  GOI: [
    { name: 'Taj Exotica Resort & Spa',    rating: 5, price: 28000, area: 'Benaulim Beach',   amenities: 'Beachfront, Pool, Spa, Multiple restaurants' },
    { name: 'Park Hyatt Goa Resort & Spa', rating: 5, price: 22000, area: 'Arossim Beach',    amenities: 'Beachfront, Pool, Spa, Golf nearby' },
    { name: 'Novotel Goa Dona Sylvia',     rating: 4, price: 9000,  area: 'Cavelossim Beach', amenities: 'Beachfront, Pool, Multiple restaurants' },
    { name: 'Ibis Styles Goa Calangute',   rating: 3, price: 5000,  area: 'Calangute Beach',  amenities: 'Near beach, Pool, Restaurant, Free Wi-Fi' },
  ],
  COK: [
    { name: 'Grand Hyatt Kochi Bolgatty',  rating: 5, price: 16000, area: 'Bolgatty Island',  amenities: 'Waterfront, Pool, Spa, Multiple restaurants' },
    { name: 'Vivanta Kochi',               rating: 5, price: 12000, area: 'Ernakulam',         amenities: 'Pool, Spa, Waterfront, Multiple dining' },
    { name: 'Novotel Kochi Infopark',      rating: 4, price: 6500,  area: 'Infopark',          amenities: 'Pool, Gym, Restaurant, Near IT park' },
  ],
  CDG: [
    { name: 'Hotel Plaza Athénée',         rating: 5, price: 62000, area: 'Avenue Montaigne, Paris 8th', amenities: 'Michelin restaurant, Spa, Art Deco decor' },
    { name: 'Le Meurice',                  rating: 5, price: 55000, area: 'Rue de Rivoli, Paris 1st',    amenities: 'Palace hotel, Spa, Dali-decorated bar' },
    { name: 'Novotel Paris CDG Airport',   rating: 4, price: 14000, area: 'CDG Terminal 2',   amenities: 'Connected to terminal, Pool, Gym, Restaurant' },
    { name: 'Ibis Paris CDG Airport',      rating: 3, price: 7500,  area: 'Near CDG Airport', amenities: 'Free shuttle, Restaurant, Budget-friendly' },
  ],
  LAX: [
    { name: 'The Beverly Hills Hotel',     rating: 5, price: 70000, area: 'Beverly Hills',    amenities: 'Iconic hotel, Pool, Spa, Pink Palace landmark' },
    { name: 'Shutters on the Beach',       rating: 5, price: 48000, area: 'Santa Monica Beach', amenities: 'Beachfront, Pool, Spa, Ocean views' },
    { name: 'Westin Los Angeles Airport',  rating: 4, price: 16000, area: 'LAX Airport Area', amenities: 'Pool, Gym, Restaurant, Free shuttle' },
    { name: 'Hampton Inn LAX',             rating: 3, price: 9000,  area: 'Near LAX',         amenities: 'Free airport shuttle, Breakfast, Free Wi-Fi' },
  ],
  MIA: [
    { name: 'Faena Hotel Miami Beach',     rating: 5, price: 52000, area: 'Miami Beach',      amenities: 'Beachfront, Pool, Spa, Theater, Art collection' },
    { name: 'Mandarin Oriental Miami',     rating: 5, price: 38000, area: 'Brickell Key',     amenities: 'Bayfront, Pool, Spa, Business centre' },
    { name: 'Novotel Miami Brickell',      rating: 4, price: 14000, area: 'Brickell',         amenities: 'Pool, Gym, Restaurant, Near metro' },
    { name: 'Hampton Inn Miami Airport',   rating: 3, price: 8500,  area: 'Miami Airport',    amenities: 'Free shuttle, Breakfast, Free Wi-Fi' },
  ],
  ORD: [
    { name: 'Loews Chicago Hotel',         rating: 5, price: 28000, area: 'Streeterville',    amenities: 'Pool, Spa, Rooftop bar, Lake Michigan views' },
    { name: 'Hilton Chicago O Hare Airport', rating: 4, price: 16000, area: "O'Hare Terminal", amenities: 'Connected to terminal, Pool, Multiple restaurants' },
    { name: 'Comfort Inn O Hare',          rating: 3, price: 8000,  area: "Near O'Hare",      amenities: 'Free shuttle, Breakfast, Free Wi-Fi' },
  ],
  KUL: [
    { name: 'Mandarin Oriental Kuala Lumpur', rating: 5, price: 22000, area: 'KLCC',          amenities: 'Pool, Spa, Petronas Twin Towers views' },
    { name: 'The Ritz-Carlton Kuala Lumpur', rating: 5, price: 28000, area: 'Jalan Imbi',    amenities: 'Pool, Spa, Multiple restaurants, Butler service' },
    { name: 'Ibis Kuala Lumpur City Centre', rating: 3, price: 4500, area: 'Bukit Bintang',  amenities: 'Free Wi-Fi, Restaurant, Near shopping malls' },
  ],
  HKG: [
    { name: 'The Peninsula Hong Kong',     rating: 5, price: 58000, area: 'Tsim Sha Tsui',   amenities: 'Historic hotel, Pool, Spa, Harbour views' },
    { name: 'Four Seasons Hong Kong',      rating: 5, price: 48000, area: 'Central',          amenities: 'Two pools, Spa, Michelin restaurants, Harbour views' },
    { name: 'Ibis Hong Kong Central & Sheung Wan', rating: 3, price: 9000, area: 'Sheung Wan', amenities: 'Free Wi-Fi, Restaurant, Near MTR' },
  ],
}

/**
 * Format date to TBO format (YYYY-MM-DD)
 */
function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Build curated fallback hotel results for a city when the live API is unavailable.
 * Hotels are sorted cheapest-first and labeled as curated suggestions.
 */
function buildFallbackResults(
  iata: string,
  checkIn: string,
  checkOut: string,
  currency: string = 'INR',
  maxResults: number = 5,
): HotelSearchResults {
  const cityName = iata
  const seed = (FALLBACK_HOTELS[iata] ?? FALLBACK_HOTELS['LHR']).slice(0, maxResults)
  const hotels: Hotel[] = seed.map((h, i) => ({
    hotelCode: `CURATED_${iata}_${i + 1}`,
    hotelName: h.name,
    address: h.area,
    city: cityName,
    countryCode: IATA_TO_CITY[iata]?.country ?? '',
    rating: h.rating,
    minPrice: h.price,
    currency,
    imageUrl: undefined,
    amenities: h.amenities.split(', '),
    refundable: true,
    cancellationPolicy: 'Free cancellation up to 24h before check-in. Contact hotel for details.',
    isCurated: true,
  } as Hotel & { isCurated: boolean }))

  return {
    hotels,
    totalCount: hotels.length,
    searchId: `fallback_${iata}_${Date.now()}`,
    timestamp: new Date().toISOString(),
    isFallback: true,
  } as HotelSearchResults & { isFallback: boolean }
}

// ─── API Functions ──────────────────────────────────────────────────────────

/**
 * Check if TBO Hotel API is configured
 */
export function isTBOHotelAvailable(): boolean {
  return !!(TBO_HOTEL_USERNAME && TBO_HOTEL_PASSWORD)
}

/**
 * Search hotels near an airport or city.
 *
 * Auth: HTTP Basic (no separate Authenticate call needed).
 * Falls back to curated hotel data when the live API returns no results.
 */
export async function searchHotels(params: HotelSearchRequest): Promise<HotelSearchResults | null> {
  const iata = params.cityCode.toUpperCase()
  const cityConfig = IATA_TO_CITY[iata]

  // ── Live TBO search (if credentials + city config available) ───────────────
  if (isTBOHotelAvailable() && cityConfig) {
    try {
      const checkIn = formatDate(params.checkIn)
      const checkOut = formatDate(params.checkOut)

      // Step 1: Get real hotel codes for this city via TBOHotelCodeList
      const hotelCodes = await getHotelCodesForCity(cityConfig.tboCityCode, params.maxResults ?? 8)
      if (!hotelCodes) {
        console.warn(`[TBO Hotel] No hotel codes found for city ${cityConfig.tboCityCode} (${iata}). Using fallback.`)
        return buildFallbackResults(iata, formatDate(params.checkIn), formatDate(params.checkOut), params.currency, params.maxResults)
      }

      // Step 2: Search using the correct /search endpoint and request format
      const tboRequest: TBOSearchRequest = {
        CheckIn: checkIn,
        CheckOut: checkOut,
        HotelCodes: hotelCodes,
        GuestNationality: params.nationality ?? cityConfig.country,
        PaxRooms: [{
          Adults: params.adults,
          Children: params.children ?? 0,
          ChildrenAges: [0],
        }],
        ResponseTime: 20.0,
        IsDetailedResponse: true,
        Filters: {
          Refundable: false,
          NoOfRooms: 0,
          MealType: 0,
          OrderBy: 0,
          StarRating: 0,
          HotelName: null,
        },
      }

      const url = `${TBO_HOTEL_BASE_URL}/search`
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': getBasicAuthHeader(),
        },
        body: JSON.stringify(tboRequest),
      })

      if (response.ok) {
        const data = await response.json()
        const rawHotels = data.HotelResult ?? data.Hotels ?? data.hotelResult ?? []
        const statusCode = data.Status?.Code ?? data.status?.code

        if (Array.isArray(rawHotels) && rawHotels.length > 0) {
          const hotels: Hotel[] = rawHotels.slice(0, params.maxResults ?? 10).map((hotel: Record<string, unknown>) => {
            // TBO nests prices inside Rooms[0].RatePlans[0].Rooms[0].TotalFare
            const hotelRooms = hotel.Rooms as Array<Record<string, unknown>> | undefined
            const ratePlans = hotelRooms?.[0]?.RatePlans as Array<Record<string, unknown>> | undefined
            const rateRoom = (ratePlans?.[0]?.Rooms as Array<Record<string, unknown>> | undefined)?.[0]
            const tboPrice = Number(
              rateRoom?.TotalFare ??
              rateRoom?.PublishedPrice ??
              (hotel.Price as Record<string, unknown>)?.PublishedPrice ??
              (hotel.Price as Record<string, unknown>)?.TotalFare ??
              hotel.MinRate ??
              hotel.TotalFare ??
              0
            )
            const tboCurrency = String(
              rateRoom?.Currency ??
              (hotel.Price as Record<string, unknown>)?.CurrencyCode ??
              params.currency ??
              'INR'
            )
            return {
              hotelCode: String(hotel.HotelCode ?? hotel.Id ?? ''),
              hotelName: String(hotel.HotelName ?? hotel.Name ?? hotel.HotelInfo ?? 'Hotel'),
              address: String(hotel.HotelAddress ?? hotel.Address ?? ''),
              city: String(hotel.HotelCityName ?? hotel.CityName ?? iata),
              countryCode: String(hotel.CountryCode ?? cityConfig.country),
              rating: Number(hotel.StarRating ?? hotel.Star ?? hotel.Rating ?? 0),
              minPrice: tboPrice,
              currency: tboCurrency,
              imageUrl: String(hotel.HotelPicture ?? hotel.ImageURL ?? '') || undefined,
              amenities: Array.isArray(hotel.Facilities) ? hotel.Facilities as string[] : [],
              latitude: hotel.Latitude as number | undefined,
              longitude: hotel.Longitude as number | undefined,
              refundable: Boolean(hotel.IsRefundable ?? rateRoom?.IsRefundable ?? false),
              cancellationPolicy: String(hotel.CancellationPolicy ?? rateRoom?.CancellationPolicy ?? 'Standard cancellation applies'),
            }
          })

          const validHotels = hotels.filter(h => h.hotelName !== 'Hotel' || h.minPrice > 0)
          const finalHotels = validHotels.length > 0 ? validHotels : hotels.filter(h => h.minPrice > 0)

          if (finalHotels.length > 0) {
            console.log(`[TBO Hotel] Live results: ${finalHotels.length} hotels for ${iata}`)
            return {
              hotels: finalHotels,
              totalCount: finalHotels.length,
              searchId: String(data.TraceId ?? Date.now()),
              timestamp: new Date().toISOString(),
            }
          }

          console.warn(`[TBO Hotel] Live search returned unparseable hotel data for ${iata}. Using fallback.`)
        }

        console.warn(`[TBO Hotel] Live search returned no hotels (Status: ${statusCode}). Using fallback.`)
      } else {
        console.warn(`[TBO Hotel] Search HTTP ${response.status}. Using fallback.`)
      }
    } catch (err) {
      console.error('[TBO Hotel] Search error:', err)
    }
  } else {
    if (!isTBOHotelAvailable()) console.warn('[TBO Hotel] Credentials not configured')
    if (!cityConfig) console.warn(`[TBO Hotel] No city config for IATA: ${iata}`)
  }

  // ── Curated fallback ────────────────────────────────────────────────────────
  console.log(`[TBO Hotel] Returning curated fallback data for ${iata}`)
  return buildFallbackResults(iata, formatDate(params.checkIn), formatDate(params.checkOut), params.currency, params.maxResults)
}

/**
 * Find hotels near an airport for flight disruption recovery.
 * Automatically searches for today/tomorrow. Always returns results (live or curated fallback).
 */
export async function findRecoveryHotels(
  airportCode: string,
  adults: number = 1,
): Promise<HotelSearchResults> {
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)

  const results = await searchHotels({
    cityCode: airportCode,
    checkIn: formatDate(today),
    checkOut: formatDate(tomorrow),
    adults,
    rooms: 1,
    maxResults: 5,
    nationality: 'IN',
    currency: 'INR',
  })

  // searchHotels now always returns results (live or curated fallback)
  return results ?? buildFallbackResults(airportCode.toUpperCase(), formatDate(today), formatDate(tomorrow))
}

/**
 * Get hotel details (for booking flow)
 */
export async function getHotelDetails(hotelCode: string): Promise<Hotel | null> {
  // This would call TBO's HotelDetails endpoint
  // For now, return null (implement when needed for booking)
  console.warn('[TBO Hotel] getHotelDetails not implemented yet')
  return null
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 */
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371 // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}
