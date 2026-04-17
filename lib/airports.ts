/**
 * lib/airports.ts
 *
 * Comprehensive list of major world airports for autocomplete.
 * Each entry has IATA code, airport name, and city/country.
 */

export interface Airport {
  iata: string
  name: string
  city: string
  country: string
}

export const AIRPORTS: Airport[] = [
  // ─── India ──────────────────────────────────────────
  { iata: 'DEL', name: 'Indira Gandhi International Airport', city: 'New Delhi', country: 'India' },
  { iata: 'BOM', name: 'Chhatrapati Shivaji Maharaj International Airport', city: 'Mumbai', country: 'India' },
  { iata: 'BLR', name: 'Kempegowda International Airport', city: 'Bengaluru', country: 'India' },
  { iata: 'MAA', name: 'Chennai International Airport', city: 'Chennai', country: 'India' },
  { iata: 'CCU', name: 'Netaji Subhas Chandra Bose International Airport', city: 'Kolkata', country: 'India' },
  { iata: 'HYD', name: 'Rajiv Gandhi International Airport', city: 'Hyderabad', country: 'India' },
  { iata: 'PNQ', name: 'Pune Airport', city: 'Pune', country: 'India' },
  { iata: 'GOI', name: 'Goa International Airport (Dabolim)', city: 'Goa', country: 'India' },
  { iata: 'COK', name: 'Cochin International Airport', city: 'Kochi', country: 'India' },
  { iata: 'AMD', name: 'Sardar Vallabhbhai Patel International Airport', city: 'Ahmedabad', country: 'India' },
  { iata: 'JAI', name: 'Jaipur International Airport', city: 'Jaipur', country: 'India' },
  { iata: 'LKO', name: 'Chaudhary Charan Singh International Airport', city: 'Lucknow', country: 'India' },
  { iata: 'GAU', name: 'Lokpriya Gopinath Bordoloi International Airport', city: 'Guwahati', country: 'India' },
  { iata: 'TRV', name: 'Trivandrum International Airport', city: 'Thiruvananthapuram', country: 'India' },
  { iata: 'IXC', name: 'Chandigarh International Airport', city: 'Chandigarh', country: 'India' },
  { iata: 'PAT', name: 'Jay Prakash Narayan International Airport', city: 'Patna', country: 'India' },
  { iata: 'VNS', name: 'Lal Bahadur Shastri International Airport', city: 'Varanasi', country: 'India' },
  { iata: 'NAG', name: 'Dr. Babasaheb Ambedkar International Airport', city: 'Nagpur', country: 'India' },
  { iata: 'IDR', name: 'Devi Ahilya Bai Holkar Airport', city: 'Indore', country: 'India' },
  { iata: 'BBI', name: 'Biju Patnaik International Airport', city: 'Bhubaneswar', country: 'India' },
  { iata: 'IXB', name: 'Bagdogra Airport', city: 'Siliguri', country: 'India' },
  { iata: 'SXR', name: 'Sheikh ul-Alam International Airport', city: 'Srinagar', country: 'India' },
  { iata: 'RPR', name: 'Swami Vivekananda Airport', city: 'Raipur', country: 'India' },
  { iata: 'VTZ', name: 'Visakhapatnam Airport', city: 'Visakhapatnam', country: 'India' },
  { iata: 'IXR', name: 'Birsa Munda Airport', city: 'Ranchi', country: 'India' },
  { iata: 'CCJ', name: 'Calicut International Airport', city: 'Kozhikode', country: 'India' },
  { iata: 'IMF', name: 'Imphal International Airport', city: 'Imphal', country: 'India' },
  { iata: 'IXA', name: 'Maharaja Bir Bikram Airport', city: 'Agartala', country: 'India' },
  { iata: 'UDR', name: 'Maharana Pratap Airport', city: 'Udaipur', country: 'India' },
  { iata: 'STV', name: 'Surat Airport', city: 'Surat', country: 'India' },
  { iata: 'RAJ', name: 'Rajkot Airport', city: 'Rajkot', country: 'India' },
  { iata: 'DIB', name: 'Dibrugarh Airport', city: 'Dibrugarh', country: 'India' },
  { iata: 'JLR', name: 'Jabalpur Airport', city: 'Jabalpur', country: 'India' },
  { iata: 'BDQ', name: 'Vadodara Airport', city: 'Vadodara', country: 'India' },
  { iata: 'GAY', name: 'Gaya Airport', city: 'Gaya', country: 'India' },
  { iata: 'IXM', name: 'Madurai Airport', city: 'Madurai', country: 'India' },
  { iata: 'TRZ', name: 'Tiruchirappalli International Airport', city: 'Tiruchirappalli', country: 'India' },
  { iata: 'CJB', name: 'Coimbatore International Airport', city: 'Coimbatore', country: 'India' },
  { iata: 'IXE', name: 'Mangalore International Airport', city: 'Mangalore', country: 'India' },
  { iata: 'HBX', name: 'Hubli Airport', city: 'Hubli', country: 'India' },
  { iata: 'BHO', name: 'Raja Bhoj Airport', city: 'Bhopal', country: 'India' },
  { iata: 'DED', name: 'Jolly Grant Airport', city: 'Dehradun', country: 'India' },
  { iata: 'DHM', name: 'Gaggal Airport', city: 'Dharamshala', country: 'India' },
  { iata: 'KUU', name: 'Bhuntar Airport', city: 'Kullu', country: 'India' },
  { iata: 'IXJ', name: 'Jammu Airport', city: 'Jammu', country: 'India' },
  { iata: 'IXL', name: 'Kushok Bakula Rimpochee Airport', city: 'Leh', country: 'India' },
  { iata: 'PUN', name: 'Pune Airport (Lohegaon)', city: 'Pune', country: 'India' },

  // ─── Middle East ────────────────────────────────────
  { iata: 'DXB', name: 'Dubai International Airport', city: 'Dubai', country: 'UAE' },
  { iata: 'AUH', name: 'Abu Dhabi International Airport', city: 'Abu Dhabi', country: 'UAE' },
  { iata: 'SHJ', name: 'Sharjah International Airport', city: 'Sharjah', country: 'UAE' },
  { iata: 'DWC', name: 'Al Maktoum International Airport', city: 'Dubai', country: 'UAE' },
  { iata: 'DOH', name: 'Hamad International Airport', city: 'Doha', country: 'Qatar' },
  { iata: 'BAH', name: 'Bahrain International Airport', city: 'Manama', country: 'Bahrain' },
  { iata: 'MCT', name: 'Muscat International Airport', city: 'Muscat', country: 'Oman' },
  { iata: 'KWI', name: 'Kuwait International Airport', city: 'Kuwait City', country: 'Kuwait' },
  { iata: 'RUH', name: 'King Khalid International Airport', city: 'Riyadh', country: 'Saudi Arabia' },
  { iata: 'JED', name: 'King Abdulaziz International Airport', city: 'Jeddah', country: 'Saudi Arabia' },
  { iata: 'DMM', name: 'King Fahd International Airport', city: 'Dammam', country: 'Saudi Arabia' },
  { iata: 'AMM', name: 'Queen Alia International Airport', city: 'Amman', country: 'Jordan' },
  { iata: 'TLV', name: 'Ben Gurion Airport', city: 'Tel Aviv', country: 'Israel' },
  { iata: 'BEY', name: 'Beirut–Rafic Hariri International Airport', city: 'Beirut', country: 'Lebanon' },

  // ─── Europe ─────────────────────────────────────────
  { iata: 'LHR', name: 'Heathrow Airport', city: 'London', country: 'United Kingdom' },
  { iata: 'LGW', name: 'Gatwick Airport', city: 'London', country: 'United Kingdom' },
  { iata: 'STN', name: 'Stansted Airport', city: 'London', country: 'United Kingdom' },
  { iata: 'LTN', name: 'Luton Airport', city: 'London', country: 'United Kingdom' },
  { iata: 'MAN', name: 'Manchester Airport', city: 'Manchester', country: 'United Kingdom' },
  { iata: 'EDI', name: 'Edinburgh Airport', city: 'Edinburgh', country: 'United Kingdom' },
  { iata: 'CDG', name: 'Charles de Gaulle Airport', city: 'Paris', country: 'France' },
  { iata: 'ORY', name: 'Orly Airport', city: 'Paris', country: 'France' },
  { iata: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany' },
  { iata: 'MUC', name: 'Munich Airport', city: 'Munich', country: 'Germany' },
  { iata: 'BER', name: 'Berlin Brandenburg Airport', city: 'Berlin', country: 'Germany' },
  { iata: 'AMS', name: 'Amsterdam Schiphol Airport', city: 'Amsterdam', country: 'Netherlands' },
  { iata: 'MAD', name: 'Adolfo Suárez Madrid–Barajas Airport', city: 'Madrid', country: 'Spain' },
  { iata: 'BCN', name: 'Barcelona–El Prat Airport', city: 'Barcelona', country: 'Spain' },
  { iata: 'FCO', name: 'Leonardo da Vinci–Fiumicino Airport', city: 'Rome', country: 'Italy' },
  { iata: 'MXP', name: 'Milan Malpensa Airport', city: 'Milan', country: 'Italy' },
  { iata: 'ZRH', name: 'Zurich Airport', city: 'Zurich', country: 'Switzerland' },
  { iata: 'VIE', name: 'Vienna International Airport', city: 'Vienna', country: 'Austria' },
  { iata: 'CPH', name: 'Copenhagen Airport', city: 'Copenhagen', country: 'Denmark' },
  { iata: 'OSL', name: 'Oslo Gardermoen Airport', city: 'Oslo', country: 'Norway' },
  { iata: 'ARN', name: 'Stockholm Arlanda Airport', city: 'Stockholm', country: 'Sweden' },
  { iata: 'HEL', name: 'Helsinki-Vantaa Airport', city: 'Helsinki', country: 'Finland' },
  { iata: 'ATH', name: 'Athens International Airport', city: 'Athens', country: 'Greece' },
  { iata: 'IST', name: 'Istanbul Airport', city: 'Istanbul', country: 'Turkey' },
  { iata: 'SAW', name: 'Sabiha Gökçen International Airport', city: 'Istanbul', country: 'Turkey' },
  { iata: 'LIS', name: 'Humberto Delgado Airport', city: 'Lisbon', country: 'Portugal' },
  { iata: 'DUB', name: 'Dublin Airport', city: 'Dublin', country: 'Ireland' },
  { iata: 'BRU', name: 'Brussels Airport', city: 'Brussels', country: 'Belgium' },
  { iata: 'WAW', name: 'Warsaw Chopin Airport', city: 'Warsaw', country: 'Poland' },
  { iata: 'PRG', name: 'Václav Havel Airport Prague', city: 'Prague', country: 'Czech Republic' },
  { iata: 'BUD', name: 'Budapest Ferenc Liszt Airport', city: 'Budapest', country: 'Hungary' },
  { iata: 'OTP', name: 'Henri Coandă International Airport', city: 'Bucharest', country: 'Romania' },

  // ─── North America ──────────────────────────────────
  { iata: 'JFK', name: 'John F. Kennedy International Airport', city: 'New York', country: 'United States' },
  { iata: 'LAX', name: 'Los Angeles International Airport', city: 'Los Angeles', country: 'United States' },
  { iata: 'ORD', name: "O'Hare International Airport", city: 'Chicago', country: 'United States' },
  { iata: 'ATL', name: 'Hartsfield-Jackson Atlanta International Airport', city: 'Atlanta', country: 'United States' },
  { iata: 'DFW', name: 'Dallas/Fort Worth International Airport', city: 'Dallas', country: 'United States' },
  { iata: 'DEN', name: 'Denver International Airport', city: 'Denver', country: 'United States' },
  { iata: 'SFO', name: 'San Francisco International Airport', city: 'San Francisco', country: 'United States' },
  { iata: 'SEA', name: 'Seattle-Tacoma International Airport', city: 'Seattle', country: 'United States' },
  { iata: 'MIA', name: 'Miami International Airport', city: 'Miami', country: 'United States' },
  { iata: 'BOS', name: 'Boston Logan International Airport', city: 'Boston', country: 'United States' },
  { iata: 'EWR', name: 'Newark Liberty International Airport', city: 'Newark', country: 'United States' },
  { iata: 'IAD', name: 'Washington Dulles International Airport', city: 'Washington D.C.', country: 'United States' },
  { iata: 'IAH', name: 'George Bush Intercontinental Airport', city: 'Houston', country: 'United States' },
  { iata: 'PHX', name: 'Phoenix Sky Harbor International Airport', city: 'Phoenix', country: 'United States' },
  { iata: 'LAS', name: 'Harry Reid International Airport', city: 'Las Vegas', country: 'United States' },
  { iata: 'MCO', name: 'Orlando International Airport', city: 'Orlando', country: 'United States' },
  { iata: 'MSP', name: 'Minneapolis-Saint Paul International Airport', city: 'Minneapolis', country: 'United States' },
  { iata: 'DTW', name: 'Detroit Metropolitan Wayne County Airport', city: 'Detroit', country: 'United States' },
  { iata: 'YYZ', name: 'Toronto Pearson International Airport', city: 'Toronto', country: 'Canada' },
  { iata: 'YVR', name: 'Vancouver International Airport', city: 'Vancouver', country: 'Canada' },
  { iata: 'YUL', name: 'Montréal-Pierre Elliott Trudeau International Airport', city: 'Montréal', country: 'Canada' },
  { iata: 'YOW', name: 'Ottawa Macdonald-Cartier International Airport', city: 'Ottawa', country: 'Canada' },
  { iata: 'YYC', name: 'Calgary International Airport', city: 'Calgary', country: 'Canada' },
  { iata: 'MEX', name: 'Mexico City International Airport', city: 'Mexico City', country: 'Mexico' },
  { iata: 'CUN', name: 'Cancún International Airport', city: 'Cancún', country: 'Mexico' },

  // ─── Asia-Pacific ───────────────────────────────────
  { iata: 'SIN', name: 'Singapore Changi Airport', city: 'Singapore', country: 'Singapore' },
  { iata: 'HKG', name: 'Hong Kong International Airport', city: 'Hong Kong', country: 'China' },
  { iata: 'NRT', name: 'Narita International Airport', city: 'Tokyo', country: 'Japan' },
  { iata: 'HND', name: 'Haneda Airport', city: 'Tokyo', country: 'Japan' },
  { iata: 'KIX', name: 'Kansai International Airport', city: 'Osaka', country: 'Japan' },
  { iata: 'ICN', name: 'Incheon International Airport', city: 'Seoul', country: 'South Korea' },
  { iata: 'PEK', name: 'Beijing Capital International Airport', city: 'Beijing', country: 'China' },
  { iata: 'PKX', name: 'Beijing Daxing International Airport', city: 'Beijing', country: 'China' },
  { iata: 'PVG', name: 'Shanghai Pudong International Airport', city: 'Shanghai', country: 'China' },
  { iata: 'CAN', name: 'Guangzhou Baiyun International Airport', city: 'Guangzhou', country: 'China' },
  { iata: 'TPE', name: 'Taiwan Taoyuan International Airport', city: 'Taipei', country: 'Taiwan' },
  { iata: 'BKK', name: 'Suvarnabhumi Airport', city: 'Bangkok', country: 'Thailand' },
  { iata: 'DMK', name: 'Don Mueang International Airport', city: 'Bangkok', country: 'Thailand' },
  { iata: 'KUL', name: 'Kuala Lumpur International Airport', city: 'Kuala Lumpur', country: 'Malaysia' },
  { iata: 'CGK', name: 'Soekarno-Hatta International Airport', city: 'Jakarta', country: 'Indonesia' },
  { iata: 'DPS', name: 'Ngurah Rai International Airport', city: 'Bali', country: 'Indonesia' },
  { iata: 'MNL', name: 'Ninoy Aquino International Airport', city: 'Manila', country: 'Philippines' },
  { iata: 'SGN', name: 'Tan Son Nhat International Airport', city: 'Ho Chi Minh City', country: 'Vietnam' },
  { iata: 'HAN', name: 'Noi Bai International Airport', city: 'Hanoi', country: 'Vietnam' },
  { iata: 'DAD', name: 'Da Nang International Airport', city: 'Da Nang', country: 'Vietnam' },
  { iata: 'CMB', name: 'Bandaranaike International Airport', city: 'Colombo', country: 'Sri Lanka' },
  { iata: 'KTM', name: 'Tribhuvan International Airport', city: 'Kathmandu', country: 'Nepal' },
  { iata: 'DAC', name: 'Hazrat Shahjalal International Airport', city: 'Dhaka', country: 'Bangladesh' },
  { iata: 'MLE', name: 'Velana International Airport', city: 'Malé', country: 'Maldives' },
  { iata: 'SYD', name: 'Sydney Kingsford Smith Airport', city: 'Sydney', country: 'Australia' },
  { iata: 'MEL', name: 'Melbourne Airport', city: 'Melbourne', country: 'Australia' },
  { iata: 'BNE', name: 'Brisbane Airport', city: 'Brisbane', country: 'Australia' },
  { iata: 'PER', name: 'Perth Airport', city: 'Perth', country: 'Australia' },
  { iata: 'AKL', name: 'Auckland Airport', city: 'Auckland', country: 'New Zealand' },

  // ─── Africa ─────────────────────────────────────────
  { iata: 'JNB', name: 'O.R. Tambo International Airport', city: 'Johannesburg', country: 'South Africa' },
  { iata: 'CPT', name: 'Cape Town International Airport', city: 'Cape Town', country: 'South Africa' },
  { iata: 'NBO', name: 'Jomo Kenyatta International Airport', city: 'Nairobi', country: 'Kenya' },
  { iata: 'CAI', name: 'Cairo International Airport', city: 'Cairo', country: 'Egypt' },
  { iata: 'CMN', name: 'Mohammed V International Airport', city: 'Casablanca', country: 'Morocco' },
  { iata: 'ADD', name: 'Addis Ababa Bole International Airport', city: 'Addis Ababa', country: 'Ethiopia' },
  { iata: 'LOS', name: 'Murtala Muhammed International Airport', city: 'Lagos', country: 'Nigeria' },
  { iata: 'ABJ', name: 'Félix-Houphouët-Boigny International Airport', city: 'Abidjan', country: 'Ivory Coast' },
  { iata: 'ACC', name: 'Kotoka International Airport', city: 'Accra', country: 'Ghana' },
  { iata: 'DSS', name: 'Blaise Diagne International Airport', city: 'Dakar', country: 'Senegal' },
  { iata: 'DAR', name: 'Julius Nyerere International Airport', city: 'Dar es Salaam', country: 'Tanzania' },

  // ─── South America ──────────────────────────────────
  { iata: 'GRU', name: 'São Paulo-Guarulhos International Airport', city: 'São Paulo', country: 'Brazil' },
  { iata: 'GIG', name: 'Rio de Janeiro-Galeão International Airport', city: 'Rio de Janeiro', country: 'Brazil' },
  { iata: 'EZE', name: 'Ministro Pistarini International Airport', city: 'Buenos Aires', country: 'Argentina' },
  { iata: 'SCL', name: 'Santiago International Airport', city: 'Santiago', country: 'Chile' },
  { iata: 'BOG', name: 'El Dorado International Airport', city: 'Bogotá', country: 'Colombia' },
  { iata: 'LIM', name: 'Jorge Chávez International Airport', city: 'Lima', country: 'Peru' },

  // ─── Central Asia / CIS ─────────────────────────────
  { iata: 'SVO', name: 'Sheremetyevo International Airport', city: 'Moscow', country: 'Russia' },
  { iata: 'DME', name: 'Domodedovo International Airport', city: 'Moscow', country: 'Russia' },
  { iata: 'LED', name: 'Pulkovo Airport', city: 'Saint Petersburg', country: 'Russia' },
  { iata: 'NQZ', name: 'Nursultan Nazarbayev International Airport', city: 'Astana', country: 'Kazakhstan' },
  { iata: 'ALA', name: 'Almaty International Airport', city: 'Almaty', country: 'Kazakhstan' },
  { iata: 'TAS', name: 'Tashkent International Airport', city: 'Tashkent', country: 'Uzbekistan' },
]

/**
 * Search airports by IATA code, city name, airport name, or country.
 * Returns top `limit` matches sorted by relevance.
 */
export function searchAirports(query: string, limit = 8): Airport[] {
  const q = query.trim().toLowerCase()
  if (!q) return []

  // Exact IATA match first
  const exactIata = AIRPORTS.filter(a => a.iata.toLowerCase() === q)

  // Starts-with matches (IATA or city)
  const startsWithIata = AIRPORTS.filter(
    a => a.iata.toLowerCase().startsWith(q) && a.iata.toLowerCase() !== q
  )
  const startsWithCity = AIRPORTS.filter(
    a => a.city.toLowerCase().startsWith(q) && !a.iata.toLowerCase().startsWith(q)
  )

  // Contains matches
  const contains = AIRPORTS.filter(
    a =>
      !a.iata.toLowerCase().startsWith(q) &&
      !a.city.toLowerCase().startsWith(q) &&
      (a.name.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.country.toLowerCase().includes(q))
  )

  // Deduplicate and limit
  const seen = new Set<string>()
  const results: Airport[] = []

  for (const list of [exactIata, startsWithIata, startsWithCity, contains]) {
    for (const airport of list) {
      if (seen.has(airport.iata)) continue
      seen.add(airport.iata)
      results.push(airport)
      if (results.length >= limit) return results
    }
  }

  return results
}
