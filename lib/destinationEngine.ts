/**
 * lib/destinationEngine.ts
 *
 * Destination Intelligence engine — provides safety scores, emergency contacts,
 * transportation suggestions, cultural tips, and weather-based advisories
 * for airports/countries worldwide.
 *
 * All data is deterministic (static dataset). No external API calls.
 * In production, this would be backed by a real database.
 */

import type {
  DestinationInsight,
  EmergencyContact,
  TransportSuggestion,
  WeatherCondition,
} from "@/types";

// ─────────────────────────────────────────────────────────
// Static datasets
// ─────────────────────────────────────────────────────────

interface CountryProfile {
  country: string;
  flag: string;
  safetyScore: number;
  emergencyContacts: EmergencyContact[];
  culturalTips: string[];
}

const countryProfiles: Record<string, CountryProfile> = {
  IN: {
    country: "India",
    flag: "🇮🇳",
    safetyScore: 62,
    emergencyContacts: [
      { service: "Police", number: "100", notes: "Available 24/7" },
      { service: "Ambulance", number: "102" },
      { service: "Fire", number: "101" },
      { service: "Tourist Helpline", number: "1363", notes: "Multi-language support" },
    ],
    culturalTips: [
      "Remove shoes before entering temples and homes.",
      "Dress modestly at religious sites — cover shoulders and knees.",
      "Tipping 10% is customary at restaurants.",
      "Avoid tap water; stick to bottled or filtered water.",
      "Bargaining is expected at street markets, not in malls.",
    ],
  },
  GB: {
    country: "United Kingdom",
    flag: "🇬🇧",
    safetyScore: 82,
    emergencyContacts: [
      { service: "Emergency (all)", number: "999" },
      { service: "Non-emergency police", number: "101" },
      { service: "NHS Direct", number: "111", notes: "Medical advice line" },
    ],
    culturalTips: [
      "Queue etiquette is taken seriously — always wait in line.",
      "Tipping 10–15% is customary at sit-down restaurants.",
      "The Tube (London Underground) uses contactless payment.",
      "Stand on the right side of escalators in London.",
    ],
  },
  US: {
    country: "United States",
    flag: "🇺🇸",
    safetyScore: 75,
    emergencyContacts: [
      { service: "Emergency (all)", number: "911" },
      { service: "Poison Control", number: "1-800-222-1222" },
      { service: "Non-emergency police", number: "311" },
    ],
    culturalTips: [
      "Tipping 18–20% is standard at restaurants and for taxi rides.",
      "Sales tax is added at checkout (not included in displayed prices).",
      "TSA screening may include shoe removal; allow extra time.",
      "Right turns on red lights are generally permitted unless posted.",
    ],
  },
  AE: {
    country: "United Arab Emirates",
    flag: "🇦🇪",
    safetyScore: 91,
    emergencyContacts: [
      { service: "Police", number: "999" },
      { service: "Ambulance", number: "998" },
      { service: "Fire", number: "997" },
      { service: "Tourist Police", number: "800-2626", notes: "Dubai & Abu Dhabi" },
    ],
    culturalTips: [
      "Dress modestly in public — avoid overly revealing clothing.",
      "Alcohol is only permitted in licensed venues and hotels.",
      "Public displays of affection should be kept to a minimum.",
      "Friday is the weekly day of rest; many businesses close.",
      "Photographing government buildings is prohibited.",
    ],
  },
  JP: {
    country: "Japan",
    flag: "🇯🇵",
    safetyScore: 93,
    emergencyContacts: [
      { service: "Police", number: "110" },
      { service: "Ambulance / Fire", number: "119" },
      { service: "Japan Helpline", number: "0570-000-911", notes: "English-speaking" },
    ],
    culturalTips: [
      "Bow when greeting — a slight nod is sufficient for tourists.",
      "Remove shoes before entering homes, temples, and many restaurants.",
      "Tipping is not customary and can be considered rude.",
      "Speak quietly on public transport; phone calls are discouraged.",
      "Cash is still king — many places don't accept cards.",
    ],
  },
  DE: {
    country: "Germany",
    flag: "🇩🇪",
    safetyScore: 85,
    emergencyContacts: [
      { service: "Police", number: "110" },
      { service: "Ambulance / Fire", number: "112" },
      { service: "Medical on-call", number: "116-117" },
    ],
    culturalTips: [
      "Punctuality is highly valued — arrive on time.",
      "Many shops are closed on Sundays.",
      "Cash (Bargeld) is preferred at many restaurants and shops.",
      "Recycling is mandatory — separate your waste.",
    ],
  },
  SG: {
    country: "Singapore",
    flag: "🇸🇬",
    safetyScore: 95,
    emergencyContacts: [
      { service: "Police", number: "999" },
      { service: "Ambulance / Fire", number: "995" },
      { service: "Non-emergency", number: "1800-255-0000" },
    ],
    culturalTips: [
      "Chewing gum is banned — don't bring it into the country.",
      "Fines for littering can be substantial ($300+).",
      "Tipping is not expected; a 10% service charge is standard.",
      "The MRT (subway) is efficient and covers the entire island.",
    ],
  },
  TH: {
    country: "Thailand",
    flag: "🇹🇭",
    safetyScore: 68,
    emergencyContacts: [
      { service: "Police", number: "191" },
      { service: "Tourist Police", number: "1155", notes: "English-speaking" },
      { service: "Ambulance", number: "1669" },
    ],
    culturalTips: [
      "The Thai monarchy is deeply revered — never disrespect it.",
      "Remove shoes before entering temples.",
      "The 'wai' (palms together bow) is the traditional greeting.",
      "Bargain at markets, but keep it friendly and respectful.",
    ],
  },
  FR: {
    country: "France",
    flag: "🇫🇷",
    safetyScore: 80,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police", number: "17" },
      { service: "Ambulance (SAMU)", number: "15" },
    ],
    culturalTips: [
      "Always say 'Bonjour' before any interaction — omitting it is considered rude.",
      "Tipping is not compulsory; a few euros is appreciated.",
      "Most shops close on Sundays; plan accordingly.",
      "Validate your metro or train ticket before boarding to avoid fines.",
    ],
  },
  NL: {
    country: "Netherlands",
    flag: "🇳🇱",
    safetyScore: 84,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police (non-emergency)", number: "0900-8844" },
    ],
    culturalTips: [
      "Cycling is king — always watch for bike lanes before crossing.",
      "Dutch directness in conversation is normal, not rudeness.",
      "Tipping ~10% is appreciated but not mandatory.",
    ],
  },
  ES: {
    country: "Spain",
    flag: "🇪🇸",
    safetyScore: 79,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police (National)", number: "091" },
      { service: "Ambulance", number: "061" },
    ],
    culturalTips: [
      "Lunch is the main meal, usually 2–4 PM; dinner starts at 9–11 PM.",
      "Siesta hours (2–5 PM) mean some smaller shops may close mid-afternoon.",
      "Tipping 5–10% is appreciated but not always expected.",
    ],
  },
  IT: {
    country: "Italy",
    flag: "🇮🇹",
    safetyScore: 76,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police (Carabinieri)", number: "112" },
      { service: "Ambulance", number: "118" },
    ],
    culturalTips: [
      "Dress modestly when entering churches — cover shoulders and knees.",
      "Cappuccino is a morning drink; ordering one after noon is unusual.",
      "Validate train tickets before boarding or face a fine.",
    ],
  },
  PT: {
    country: "Portugal",
    flag: "🇵🇹",
    safetyScore: 83,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
    ],
    culturalTips: [
      "Portuguese is spoken here, not Spanish — appreciate the distinction.",
      "Tipping 10% is customary at restaurants.",
      "Lisbon's hills and cobblestones require comfortable walking shoes.",
    ],
  },
  CH: {
    country: "Switzerland",
    flag: "🇨🇭",
    safetyScore: 92,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police", number: "117" },
      { service: "Ambulance", number: "144" },
    ],
    culturalTips: [
      "Punctuality is paramount — being late is considered disrespectful.",
      "Keep noise to a minimum on Sundays (laundry and vacuuming are frowned upon).",
      "Card payments are widely accepted; carry some Swiss francs for smaller shops.",
    ],
  },
  AT: {
    country: "Austria",
    flag: "🇦🇹",
    safetyScore: 87,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police", number: "133" },
      { service: "Ambulance", number: "144" },
    ],
    culturalTips: [
      "Vienna's coffee house culture is UNESCO heritage — linger over your Kaffee.",
      "Tipping 5–10% is customary.",
      "Recycling is mandatory — separate your waste correctly.",
    ],
  },
  TR: {
    country: "Turkey",
    flag: "🇹🇷",
    safetyScore: 65,
    emergencyContacts: [
      { service: "Police", number: "155" },
      { service: "Ambulance", number: "112" },
      { service: "Fire", number: "110" },
    ],
    culturalTips: [
      "Remove shoes before entering mosques.",
      "Bargaining is normal at bazaars but not in shops.",
      "Tap water is generally not safe to drink — use bottled water.",
    ],
  },
  KR: {
    country: "South Korea",
    flag: "🇰🇷",
    safetyScore: 88,
    emergencyContacts: [
      { service: "Police", number: "112" },
      { service: "Ambulance / Fire", number: "119" },
      { service: "Tourist Helpline", number: "1330", notes: "English available" },
    ],
    culturalTips: [
      "Tipping is not customary and can sometimes cause confusion.",
      "Remove shoes when entering homes and some traditional restaurants.",
      "Respect elders — offer your seat on public transport.",
    ],
  },
  CN: {
    country: "China",
    flag: "🇨🇳",
    safetyScore: 72,
    emergencyContacts: [
      { service: "Police", number: "110" },
      { service: "Ambulance", number: "120" },
      { service: "Fire", number: "119" },
    ],
    culturalTips: [
      "A VPN is required to access Google, WhatsApp, and most Western apps.",
      "Use Alipay or WeChat Pay — cash is rarely needed in cities.",
      "Tipping is not customary in mainland China.",
      "Monitor AQI levels in major cities; air quality can vary significantly.",
    ],
  },
  HK: {
    country: "Hong Kong",
    flag: "🇭🇰",
    safetyScore: 80,
    emergencyContacts: [
      { service: "Emergency (all)", number: "999" },
    ],
    culturalTips: [
      "The Octopus card works on all public transport and many shops.",
      "English is widely spoken alongside Cantonese.",
      "Keep taxi receipts — they help recover lost property.",
    ],
  },
  MY: {
    country: "Malaysia",
    flag: "🇲🇾",
    safetyScore: 72,
    emergencyContacts: [
      { service: "Police", number: "999" },
      { service: "Ambulance / Fire", number: "994" },
    ],
    culturalTips: [
      "Malaysia is multicultural — show respect for all religions and cultures.",
      "Remove shoes before entering homes and places of worship.",
      "Grab is the dominant rideshare app throughout Malaysia.",
    ],
  },
  AU: {
    country: "Australia",
    flag: "🇦🇺",
    safetyScore: 88,
    emergencyContacts: [
      { service: "Emergency (all)", number: "000" },
      { service: "Non-emergency police", number: "131 444" },
    ],
    culturalTips: [
      "Strict biosecurity — declare all food, plant, and animal items at customs.",
      "Sun protection is essential; UV levels are among the highest in the world.",
      "Tipping is appreciated but not mandatory.",
    ],
  },
  CA: {
    country: "Canada",
    flag: "🇨🇦",
    safetyScore: 86,
    emergencyContacts: [
      { service: "Emergency (all)", number: "911" },
    ],
    culturalTips: [
      "ETA (Electronic Travel Authorization) required for visa-exempt flyers.",
      "In Québec, French is the primary language and is preferred in interactions.",
      "Prices displayed often exclude tax — the final price will be higher.",
    ],
  },
  ZA: {
    country: "South Africa",
    flag: "🇿🇦",
    safetyScore: 45,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police (SAPS)", number: "10111" },
      { service: "Ambulance", number: "10177" },
    ],
    culturalTips: [
      "Avoid displaying valuables in public areas.",
      "Use Uber rather than street taxis, especially at night.",
      "Power cuts (load-shedding) are frequent — plan with offline maps and cash.",
    ],
  },
  QA: {
    country: "Qatar",
    flag: "🇶🇦",
    safetyScore: 87,
    emergencyContacts: [
      { service: "Police", number: "999" },
      { service: "Ambulance", number: "999" },
    ],
    culturalTips: [
      "Dress modestly in public, especially outside tourist hotels.",
      "Alcohol is available only at licensed hotel venues.",
      "Photography of government buildings and locals without consent is prohibited.",
    ],
  },
  ID: {
    country: "Indonesia",
    flag: "🇮🇩",
    safetyScore: 65,
    emergencyContacts: [
      { service: "Police", number: "110" },
      { service: "Ambulance", number: "118" },
      { service: "Fire", number: "113" },
    ],
    culturalTips: [
      "Indonesia is the world's largest Muslim nation — dress and behave respectfully.",
      "Gojek and Grab are the primary rideshare and delivery apps.",
      "Be aware of natural disaster risks — earthquakes and volcanoes are present.",
    ],
  },
  BR: {
    country: "Brazil",
    flag: "🇧🇷",
    safetyScore: 52,
    emergencyContacts: [
      { service: "Police", number: "190" },
      { service: "Ambulance", number: "192" },
      { service: "Fire", number: "193" },
    ],
    culturalTips: [
      "Avoid walking alone at night in unfamiliar areas.",
      "Uber is widely used and considered safer than hailing street taxis.",
      "Greet with a kiss on the cheek — one or two, depending on the region.",
    ],
  },
  PH: {
    country: "Philippines",
    flag: "🇵🇭",
    safetyScore: 62,
    emergencyContacts: [
      { service: "Emergency (all)", number: "911" },
      { service: "Police", number: "117" },
    ],
    culturalTips: [
      "Traffic in Manila can be severe — allow extra time for all journeys.",
      "Grab is the dominant rideshare app.",
      "Respect for elders ('po' and 'opo') is deeply embedded in culture.",
    ],
  },
  BE: {
    country: "Belgium",
    flag: "🇧🇪",
    safetyScore: 80,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police", number: "101" },
    ],
    culturalTips: [
      "Belgium has three official languages: French, Dutch (Flemish), and German.",
      "Tipping is appreciated but not mandatory — service charge is usually included.",
      "Chocolate and waffles are national institutions — try authentic local shops.",
    ],
  },
  DK: {
    country: "Denmark",
    flag: "🇩🇰",
    safetyScore: 88,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police non-emergency", number: "114" },
    ],
    culturalTips: [
      "Cycling is a primary mode of transport — respect bike lanes.",
      "Danes value punctuality and directness in communication.",
      "Tipping is not obligatory; a small amount is appreciated for good service.",
    ],
  },
  SE: {
    country: "Sweden",
    flag: "🇸🇪",
    safetyScore: 87,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Non-emergency", number: "114 14" },
    ],
    culturalTips: [
      "Swedes take personal space seriously — avoid unnecessary physical contact.",
      "Most transactions are cashless; cards and Swish are universally accepted.",
      "Outdoor activities (hiking, skiing) are popular; dress for the weather.",
    ],
  },
  NO: {
    country: "Norway",
    flag: "🇳🇴",
    safetyScore: 90,
    emergencyContacts: [
      { service: "Police", number: "112" },
      { service: "Ambulance", number: "113" },
      { service: "Fire", number: "110" },
    ],
    culturalTips: [
      "Norway is one of the world's most expensive countries — budget accordingly.",
      "The Northern Lights are visible north of the Arctic Circle from Sep–Mar.",
      "Right to roam ('allemannsretten') allows hiking on most uncultivated land.",
    ],
  },
  FI: {
    country: "Finland",
    flag: "🇫🇮",
    safetyScore: 91,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
    ],
    culturalTips: [
      "Sauna culture is central to Finnish life — accept an invitation graciously.",
      "Finns value silence and personal space — it's a sign of respect, not rudeness.",
      "Helsinki is compact and very walkable; public transport is excellent.",
    ],
  },
  PL: {
    country: "Poland",
    flag: "🇵🇱",
    safetyScore: 78,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police", number: "997" },
      { service: "Ambulance", number: "999" },
    ],
    culturalTips: [
      "Polish cuisine is hearty — try pierogi, bigos, and żurek.",
      "Cash is still widely used alongside cards.",
      "Warsaw and Kraków are popular city-break destinations.",
    ],
  },
  CZ: {
    country: "Czech Republic",
    flag: "🇨🇿",
    safetyScore: 80,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police", number: "158" },
      { service: "Ambulance", number: "155" },
    ],
    culturalTips: [
      "Prague's historic centre is a UNESCO World Heritage Site — be respectful.",
      "Czech Koruna (CZK) is the currency; euros are not always accepted.",
      "Tipping 10% is customary at restaurants.",
    ],
  },
  HU: {
    country: "Hungary",
    flag: "🇭🇺",
    safetyScore: 75,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police", number: "107" },
      { service: "Ambulance", number: "104" },
    ],
    culturalTips: [
      "Hungarian Forint (HUF) is the currency; exchange at banks for best rates.",
      "Thermal baths are a Budapest institution — bring flip-flops.",
      "Hungarian cuisine features paprika prominently — goulash is a must-try.",
    ],
  },
  GR: {
    country: "Greece",
    flag: "🇬🇷",
    safetyScore: 76,
    emergencyContacts: [
      { service: "Emergency (all)", number: "112" },
      { service: "Police", number: "100" },
      { service: "Ambulance", number: "166" },
      { service: "Tourist Police", number: "1571" },
    ],
    culturalTips: [
      "Dress modestly when visiting Orthodox churches and monasteries.",
      "Dining is unhurried — expect meals to last several hours.",
      "Tipping 10% is customary; leave cash on the table.",
    ],
  },
  VN: {
    country: "Vietnam",
    flag: "🇻🇳",
    safetyScore: 68,
    emergencyContacts: [
      { service: "Police", number: "113" },
      { service: "Ambulance", number: "115" },
      { service: "Fire", number: "114" },
    ],
    culturalTips: [
      "Traffic in Ho Chi Minh City and Hanoi is chaotic — cross roads steadily.",
      "Bargaining is expected at markets but not in air-conditioned shops.",
      "Dress modestly at temples and pagodas — cover knees and shoulders.",
    ],
  },
  NZ: {
    country: "New Zealand",
    flag: "🇳🇿",
    safetyScore: 89,
    emergencyContacts: [
      { service: "Emergency (all)", number: "111" },
    ],
    culturalTips: [
      "NZeTA (Electronic Travel Authority) required for visa-waiver nationalities.",
      "Strict biosecurity — declare all food, plant, and animal items at customs.",
      "Māori culture is central to NZ identity — learn the basics of tikanga.",
    ],
  },
  EG: {
    country: "Egypt",
    flag: "🇪🇬",
    safetyScore: 58,
    emergencyContacts: [
      { service: "Police", number: "122" },
      { service: "Ambulance", number: "123" },
      { service: "Fire", number: "180" },
      { service: "Tourist Police", number: "126" },
    ],
    culturalTips: [
      "Dress conservatively, especially outside tourist resorts.",
      "Bargaining is expected at souks (markets).",
      "Photography of military installations and government buildings is forbidden.",
    ],
  },
  KE: {
    country: "Kenya",
    flag: "🇰🇪",
    safetyScore: 55,
    emergencyContacts: [
      { service: "Police", number: "999" },
      { service: "Ambulance", number: "999" },
      { service: "Flying Doctor", number: "+254 20 699 2299", notes: "Medical evacuation service" },
    ],
    culturalTips: [
      "Use official registered taxis or Uber; avoid unlicensed taxis.",
      "Wildlife parks are world-class — Masai Mara, Amboseli, and Tsavo are highlights.",
      "Respect for elders is highly valued in Kenyan culture.",
    ],
  },
  SA: {
    country: "Saudi Arabia",
    flag: "🇸🇦",
    safetyScore: 82,
    emergencyContacts: [
      { service: "Police", number: "999" },
      { service: "Ambulance", number: "920008246" },
      { service: "Fire", number: "998" },
    ],
    culturalTips: [
      "Saudi Vision 2030 has relaxed many social restrictions; tourist visa now widely available.",
      "Dress modestly in public — women are no longer required to wear an abaya.",
      "Alcohol is strictly prohibited throughout the country.",
      "Prayer times occur five times daily; some businesses temporarily close.",
    ],
  },
};

interface AirportInfo {
  iata: string;
  city: string;
  countryCode: string;
  airport: string;
  timezone: string;
  topAlternatives: string[];
}

const airportDatabase: Record<string, AirportInfo> = {
  DEL: {
    iata: "DEL",
    city: "New Delhi",
    countryCode: "IN",
    airport: "Indira Gandhi International (DEL)",
    timezone: "IST (UTC+5:30)",
    topAlternatives: ["BOM", "BLR", "HYD"],
  },
  BOM: {
    iata: "BOM",
    city: "Mumbai",
    countryCode: "IN",
    airport: "Chhatrapati Shivaji Maharaj International (BOM)",
    timezone: "IST (UTC+5:30)",
    topAlternatives: ["DEL", "GOI", "PNQ"],
  },
  LHR: {
    iata: "LHR",
    city: "London",
    countryCode: "GB",
    airport: "Heathrow Airport (LHR)",
    timezone: "GMT (UTC+0)",
    topAlternatives: ["LGW", "STN", "LTN"],
  },
  JFK: {
    iata: "JFK",
    city: "New York",
    countryCode: "US",
    airport: "John F. Kennedy International (JFK)",
    timezone: "EST (UTC-5)",
    topAlternatives: ["EWR", "LGA"],
  },
  DXB: {
    iata: "DXB",
    city: "Dubai",
    countryCode: "AE",
    airport: "Dubai International (DXB)",
    timezone: "GST (UTC+4)",
    topAlternatives: ["AUH", "SHJ"],
  },
  NRT: {
    iata: "NRT",
    city: "Tokyo",
    countryCode: "JP",
    airport: "Narita International Airport (NRT)",
    timezone: "JST (UTC+9)",
    topAlternatives: ["HND", "KIX"],
  },
  HND: {
    iata: "HND",
    city: "Tokyo",
    countryCode: "JP",
    airport: "Haneda Airport (HND)",
    timezone: "JST (UTC+9)",
    topAlternatives: ["NRT", "KIX"],
  },
  FRA: {
    iata: "FRA",
    city: "Frankfurt",
    countryCode: "DE",
    airport: "Frankfurt Airport (FRA)",
    timezone: "CET (UTC+1)",
    topAlternatives: ["MUC", "DUS", "CGN"],
  },
  SIN: {
    iata: "SIN",
    city: "Singapore",
    countryCode: "SG",
    airport: "Changi Airport (SIN)",
    timezone: "SGT (UTC+8)",
    topAlternatives: ["KUL", "JHB"],
  },
  BKK: {
    iata: "BKK",
    city: "Bangkok",
    countryCode: "TH",
    airport: "Suvarnabhumi Airport (BKK)",
    timezone: "ICT (UTC+7)",
    topAlternatives: ["DMK", "CNX"],
  },
  // ── Europe ────────────────────────────────────────────────────────────────
  CDG: { iata: "CDG", city: "Paris", countryCode: "FR", airport: "Charles de Gaulle Airport (CDG)", timezone: "CET (UTC+1)", topAlternatives: ["ORY", "BVA"] },
  ORY: { iata: "ORY", city: "Paris", countryCode: "FR", airport: "Paris Orly Airport (ORY)", timezone: "CET (UTC+1)", topAlternatives: ["CDG", "BVA"] },
  AMS: { iata: "AMS", city: "Amsterdam", countryCode: "NL", airport: "Amsterdam Schiphol (AMS)", timezone: "CET (UTC+1)", topAlternatives: ["EIN", "RTM"] },
  MAD: { iata: "MAD", city: "Madrid", countryCode: "ES", airport: "Adolfo Suárez Madrid–Barajas (MAD)", timezone: "CET (UTC+1)", topAlternatives: ["BCN", "VLC"] },
  BCN: { iata: "BCN", city: "Barcelona", countryCode: "ES", airport: "Barcelona El Prat Airport (BCN)", timezone: "CET (UTC+1)", topAlternatives: ["MAD", "GRO"] },
  FCO: { iata: "FCO", city: "Rome", countryCode: "IT", airport: "Leonardo da Vinci–Fiumicino Airport (FCO)", timezone: "CET (UTC+1)", topAlternatives: ["CIA", "MXP"] },
  MXP: { iata: "MXP", city: "Milan", countryCode: "IT", airport: "Milan Malpensa Airport (MXP)", timezone: "CET (UTC+1)", topAlternatives: ["LIN", "BGY"] },
  ZRH: { iata: "ZRH", city: "Zurich", countryCode: "CH", airport: "Zurich Airport (ZRH)", timezone: "CET (UTC+1)", topAlternatives: ["BSL", "GVA"] },
  GVA: { iata: "GVA", city: "Geneva", countryCode: "CH", airport: "Geneva Airport (GVA)", timezone: "CET (UTC+1)", topAlternatives: ["ZRH", "BSL"] },
  VIE: { iata: "VIE", city: "Vienna", countryCode: "AT", airport: "Vienna International Airport (VIE)", timezone: "CET (UTC+1)", topAlternatives: ["BTS", "PRG"] },
  LIS: { iata: "LIS", city: "Lisbon", countryCode: "PT", airport: "Humberto Delgado Airport (LIS)", timezone: "WET (UTC+0)", topAlternatives: ["OPO", "FAO"] },
  OPO: { iata: "OPO", city: "Porto", countryCode: "PT", airport: "Francisco Sá Carneiro Airport (OPO)", timezone: "WET (UTC+0)", topAlternatives: ["LIS", "FAO"] },
  IST: { iata: "IST", city: "Istanbul", countryCode: "TR", airport: "Istanbul Airport (IST)", timezone: "TRT (UTC+3)", topAlternatives: ["SAW"] },
  MUC: { iata: "MUC", city: "Munich", countryCode: "DE", airport: "Munich Airport (MUC)", timezone: "CET (UTC+1)", topAlternatives: ["FRA", "NUE"] },
  LGW: { iata: "LGW", city: "London", countryCode: "GB", airport: "London Gatwick (LGW)", timezone: "GMT (UTC+0)", topAlternatives: ["LHR", "STN"] },
  STN: { iata: "STN", city: "London", countryCode: "GB", airport: "London Stansted (STN)", timezone: "GMT (UTC+0)", topAlternatives: ["LHR", "LGW"] },
  DUS: { iata: "DUS", city: "Düsseldorf", countryCode: "DE", airport: "Düsseldorf Airport (DUS)", timezone: "CET (UTC+1)", topAlternatives: ["CGN", "FRA"] },
  BRU: { iata: "BRU", city: "Brussels", countryCode: "BE", airport: "Brussels Airport (BRU)", timezone: "CET (UTC+1)", topAlternatives: ["LGG", "CRL"] },
  CPH: { iata: "CPH", city: "Copenhagen", countryCode: "DK", airport: "Copenhagen Airport (CPH)", timezone: "CET (UTC+1)", topAlternatives: ["MMX", "ARN"] },
  ARN: { iata: "ARN", city: "Stockholm", countryCode: "SE", airport: "Stockholm Arlanda Airport (ARN)", timezone: "CET (UTC+1)", topAlternatives: ["BMA", "NYO"] },
  OSL: { iata: "OSL", city: "Oslo", countryCode: "NO", airport: "Oslo Gardermoen Airport (OSL)", timezone: "CET (UTC+1)", topAlternatives: ["TRF", "RYG"] },
  HEL: { iata: "HEL", city: "Helsinki", countryCode: "FI", airport: "Helsinki Vantaa Airport (HEL)", timezone: "EET (UTC+2)", topAlternatives: ["TMP"] },
  WAW: { iata: "WAW", city: "Warsaw", countryCode: "PL", airport: "Warsaw Chopin Airport (WAW)", timezone: "CET (UTC+1)", topAlternatives: ["WMI"] },
  PRG: { iata: "PRG", city: "Prague", countryCode: "CZ", airport: "Václav Havel Airport Prague (PRG)", timezone: "CET (UTC+1)", topAlternatives: ["VIE", "BRQ"] },
  BUD: { iata: "BUD", city: "Budapest", countryCode: "HU", airport: "Budapest Ferenc Liszt International (BUD)", timezone: "CET (UTC+1)", topAlternatives: ["VIE", "BTS"] },
  ATH: { iata: "ATH", city: "Athens", countryCode: "GR", airport: "Athens International (Eleftherios Venizelos) (ATH)", timezone: "EET (UTC+2)", topAlternatives: ["SKG"] },
  // ── Asia-Pacific ──────────────────────────────────────────────────────────
  ICN: { iata: "ICN", city: "Seoul", countryCode: "KR", airport: "Incheon International Airport (ICN)", timezone: "KST (UTC+9)", topAlternatives: ["GMP"] },
  GMP: { iata: "GMP", city: "Seoul", countryCode: "KR", airport: "Gimpo International Airport (GMP)", timezone: "KST (UTC+9)", topAlternatives: ["ICN"] },
  PEK: { iata: "PEK", city: "Beijing", countryCode: "CN", airport: "Beijing Capital International (PEK)", timezone: "CST (UTC+8)", topAlternatives: ["PKX", "TSN"] },
  PKX: { iata: "PKX", city: "Beijing", countryCode: "CN", airport: "Beijing Daxing International (PKX)", timezone: "CST (UTC+8)", topAlternatives: ["PEK"] },
  PVG: { iata: "PVG", city: "Shanghai", countryCode: "CN", airport: "Shanghai Pudong International (PVG)", timezone: "CST (UTC+8)", topAlternatives: ["SHA"] },
  CAN: { iata: "CAN", city: "Guangzhou", countryCode: "CN", airport: "Guangzhou Baiyun International (CAN)", timezone: "CST (UTC+8)", topAlternatives: ["SZX", "ZUH"] },
  HKG: { iata: "HKG", city: "Hong Kong", countryCode: "HK", airport: "Hong Kong International (HKG)", timezone: "HKT (UTC+8)", topAlternatives: ["MFM", "SZX"] },
  KUL: { iata: "KUL", city: "Kuala Lumpur", countryCode: "MY", airport: "Kuala Lumpur International (KUL)", timezone: "MYT (UTC+8)", topAlternatives: ["SZB"] },
  CGK: { iata: "CGK", city: "Jakarta", countryCode: "ID", airport: "Soekarno–Hatta International (CGK)", timezone: "WIB (UTC+7)", topAlternatives: ["HLP"] },
  MNL: { iata: "MNL", city: "Manila", countryCode: "PH", airport: "Ninoy Aquino International (MNL)", timezone: "PHT (UTC+8)", topAlternatives: ["CRK", "CEB"] },
  SGN: { iata: "SGN", city: "Ho Chi Minh City", countryCode: "VN", airport: "Tan Son Nhat International (SGN)", timezone: "ICT (UTC+7)", topAlternatives: ["HAN"] },
  HAN: { iata: "HAN", city: "Hanoi", countryCode: "VN", airport: "Noi Bai International (HAN)", timezone: "ICT (UTC+7)", topAlternatives: ["SGN"] },
  SYD: { iata: "SYD", city: "Sydney", countryCode: "AU", airport: "Sydney Kingsford Smith Airport (SYD)", timezone: "AEDT (UTC+11)", topAlternatives: ["MEL", "BNE"] },
  MEL: { iata: "MEL", city: "Melbourne", countryCode: "AU", airport: "Melbourne Airport (MEL)", timezone: "AEDT (UTC+11)", topAlternatives: ["SYD", "BNE"] },
  BNE: { iata: "BNE", city: "Brisbane", countryCode: "AU", airport: "Brisbane Airport (BNE)", timezone: "AEST (UTC+10)", topAlternatives: ["SYD", "MEL"] },
  PER: { iata: "PER", city: "Perth", countryCode: "AU", airport: "Perth Airport (PER)", timezone: "AWST (UTC+8)", topAlternatives: ["MEL", "SYD"] },
  AKL: { iata: "AKL", city: "Auckland", countryCode: "NZ", airport: "Auckland Airport (AKL)", timezone: "NZDT (UTC+13)", topAlternatives: ["CHC", "WLG"] },
  // ── India ─────────────────────────────────────────────────────────────────
  BLR: { iata: "BLR", city: "Bengaluru", countryCode: "IN", airport: "Kempegowda International (BLR)", timezone: "IST (UTC+5:30)", topAlternatives: ["MAA", "HYD"] },
  HYD: { iata: "HYD", city: "Hyderabad", countryCode: "IN", airport: "Rajiv Gandhi International (HYD)", timezone: "IST (UTC+5:30)", topAlternatives: ["BLR", "MAA"] },
  MAA: { iata: "MAA", city: "Chennai", countryCode: "IN", airport: "Chennai International (MAA)", timezone: "IST (UTC+5:30)", topAlternatives: ["HYD", "BLR"] },
  CCU: { iata: "CCU", city: "Kolkata", countryCode: "IN", airport: "Netaji Subhas Chandra Bose International (CCU)", timezone: "IST (UTC+5:30)", topAlternatives: ["BBI", "GAU"] },
  GOI: { iata: "GOI", city: "Goa", countryCode: "IN", airport: "Goa International Airport (GOI)", timezone: "IST (UTC+5:30)", topAlternatives: ["BOM", "MAA"] },
  COK: { iata: "COK", city: "Kochi", countryCode: "IN", airport: "Cochin International Airport (COK)", timezone: "IST (UTC+5:30)", topAlternatives: ["TRV", "MAA"] },
  PNQ: { iata: "PNQ", city: "Pune", countryCode: "IN", airport: "Pune Airport (PNQ)", timezone: "IST (UTC+5:30)", topAlternatives: ["BOM", "BLR"] },
  AMD: { iata: "AMD", city: "Ahmedabad", countryCode: "IN", airport: "Sardar Vallabhbhai Patel International (AMD)", timezone: "IST (UTC+5:30)", topAlternatives: ["BOM", "DEL"] },
  ATQ: { iata: "ATQ", city: "Amritsar", countryCode: "IN", airport: "Sri Guru Ram Dass Jee International (ATQ)", timezone: "IST (UTC+5:30)", topAlternatives: ["DEL", "IXC"] },
  // ── Middle East ───────────────────────────────────────────────────────────
  AUH: { iata: "AUH", city: "Abu Dhabi", countryCode: "AE", airport: "Abu Dhabi International (AUH)", timezone: "GST (UTC+4)", topAlternatives: ["DXB", "SHJ"] },
  DOH: { iata: "DOH", city: "Doha", countryCode: "QA", airport: "Hamad International Airport (DOH)", timezone: "AST (UTC+3)", topAlternatives: ["AUH", "DXB"] },
  RUH: { iata: "RUH", city: "Riyadh", countryCode: "SA", airport: "King Khalid International Airport (RUH)", timezone: "AST (UTC+3)", topAlternatives: ["JED", "DMM"] },
  JED: { iata: "JED", city: "Jeddah", countryCode: "SA", airport: "King Abdulaziz International (JED)", timezone: "AST (UTC+3)", topAlternatives: ["RUH", "DMM"] },
  // ── North America ─────────────────────────────────────────────────────────
  LAX: { iata: "LAX", city: "Los Angeles", countryCode: "US", airport: "Los Angeles International (LAX)", timezone: "PST (UTC-8)", topAlternatives: ["BUR", "LGB", "SNA"] },
  ORD: { iata: "ORD", city: "Chicago", countryCode: "US", airport: "O'Hare International (ORD)", timezone: "CST (UTC-6)", topAlternatives: ["MDW", "MKE"] },
  MIA: { iata: "MIA", city: "Miami", countryCode: "US", airport: "Miami International Airport (MIA)", timezone: "EST (UTC-5)", topAlternatives: ["FLL", "PBI"] },
  SFO: { iata: "SFO", city: "San Francisco", countryCode: "US", airport: "San Francisco International (SFO)", timezone: "PST (UTC-8)", topAlternatives: ["OAK", "SJC"] },
  SEA: { iata: "SEA", city: "Seattle", countryCode: "US", airport: "Seattle–Tacoma International (SEA)", timezone: "PST (UTC-8)", topAlternatives: ["PAE", "BFI"] },
  BOS: { iata: "BOS", city: "Boston", countryCode: "US", airport: "Logan International Airport (BOS)", timezone: "EST (UTC-5)", topAlternatives: ["MHT", "PVD"] },
  ATL: { iata: "ATL", city: "Atlanta", countryCode: "US", airport: "Hartsfield-Jackson Atlanta International (ATL)", timezone: "EST (UTC-5)", topAlternatives: ["PDK"] },
  DFW: { iata: "DFW", city: "Dallas", countryCode: "US", airport: "Dallas/Fort Worth International (DFW)", timezone: "CST (UTC-6)", topAlternatives: ["DAL", "AFW"] },
  EWR: { iata: "EWR", city: "New York", countryCode: "US", airport: "Newark Liberty International (EWR)", timezone: "EST (UTC-5)", topAlternatives: ["JFK", "LGA"] },
  YYZ: { iata: "YYZ", city: "Toronto", countryCode: "CA", airport: "Toronto Pearson International (YYZ)", timezone: "EST (UTC-5)", topAlternatives: ["YTZ", "HM"] },
  YVR: { iata: "YVR", city: "Vancouver", countryCode: "CA", airport: "Vancouver International (YVR)", timezone: "PST (UTC-8)", topAlternatives: ["YXX"] },
  YUL: { iata: "YUL", city: "Montreal", countryCode: "CA", airport: "Montréal–Trudeau International (YUL)", timezone: "EST (UTC-5)", topAlternatives: ["YHU"] },
  GRU: { iata: "GRU", city: "São Paulo", countryCode: "BR", airport: "São Paulo/Guarulhos International (GRU)", timezone: "BRT (UTC-3)", topAlternatives: ["CGH", "VCP"] },
  // ── Africa ────────────────────────────────────────────────────────────────
  JNB: { iata: "JNB", city: "Johannesburg", countryCode: "ZA", airport: "O.R. Tambo International (JNB)", timezone: "SAST (UTC+2)", topAlternatives: ["HLA", "CPT"] },
  CPT: { iata: "CPT", city: "Cape Town", countryCode: "ZA", airport: "Cape Town International (CPT)", timezone: "SAST (UTC+2)", topAlternatives: ["JNB"] },
  NBO: { iata: "NBO", city: "Nairobi", countryCode: "KE", airport: "Jomo Kenyatta International (NBO)", timezone: "EAT (UTC+3)", topAlternatives: ["WIL"] },
  CAI: { iata: "CAI", city: "Cairo", countryCode: "EG", airport: "Cairo International Airport (CAI)", timezone: "EET (UTC+2)", topAlternatives: ["HBE"] },
};

const transportByCity: Record<string, TransportSuggestion[]> = {
  DEL: [
    { type: "Metro", name: "Airport Express Line", description: "Direct metro link to New Delhi station (20 min)", estimatedCost: "₹60 ($0.70)" },
    { type: "Taxi", name: "Prepaid Taxi", description: "Government-approved prepaid taxi booth in arrivals", estimatedCost: "₹400–800 ($5–10)" },
    { type: "Rideshare", name: "Uber / Ola", description: "Available at dedicated pickup zones outside Terminal 3", estimatedCost: "₹300–600 ($4–7)" },
  ],
  LHR: [
    { type: "Train", name: "Heathrow Express", description: "Non-stop to Paddington station (15 min)", estimatedCost: "£25 ($32)" },
    { type: "Tube", name: "Piccadilly Line", description: "London Underground — cheapest option (50 min to central)", estimatedCost: "£5.50 ($7)" },
    { type: "Coach", name: "National Express", description: "Coach services to multiple UK destinations", estimatedCost: "£6–30 ($8–38)" },
  ],
  JFK: [
    { type: "Train", name: "AirTrain + LIRR", description: "AirTrain to Jamaica Station, then LIRR to Penn Station", estimatedCost: "$15–18" },
    { type: "Taxi", name: "Yellow Cab", description: "Flat rate to Manhattan ($52 + tolls + tip)", estimatedCost: "$70–85" },
    { type: "Rideshare", name: "Uber / Lyft", description: "Available curbside; surge pricing during peak hours", estimatedCost: "$55–90" },
  ],
  DXB: [
    { type: "Metro", name: "Dubai Metro Red Line", description: "Connects Terminals 1 & 3 to central Dubai (30 min)", estimatedCost: "AED 6–15 ($2–4)" },
    { type: "Taxi", name: "RTA Taxi", description: "Metered taxis available at all terminals", estimatedCost: "AED 60–120 ($16–33)" },
    { type: "Bus", name: "RTA Airport Bus", description: "Multiple routes connecting to downtown and Deira", estimatedCost: "AED 5 ($1.40)" },
  ],
  NRT: [
    { type: "Train", name: "Narita Express (N'EX)", description: "Direct to Tokyo Station / Shinjuku (60 min)", estimatedCost: "¥3,250 ($22)" },
    { type: "Bus", name: "Airport Limousine Bus", description: "Comfortable buses to major hotels and stations", estimatedCost: "¥3,200 ($21)" },
    { type: "Rideshare", name: "Japan Taxi App", description: "Pre-book via Japan Taxi app; limited availability", estimatedCost: "¥25,000+ ($170+)" },
  ],
  SIN: [
    { type: "Train", name: "MRT (CG Line)", description: "Direct train from Changi to city centre (30 min)", estimatedCost: "SGD 2.50 ($1.80)" },
    { type: "Taxi", name: "Metered Taxi", description: "Available 24/7 at all terminals; surcharges apply at night", estimatedCost: "SGD 20–40 ($15–30)" },
    { type: "Bus", name: "Public Bus 36", description: "Bus service connecting to Changi Business Park and MRT", estimatedCost: "SGD 2 ($1.50)" },
  ],
  BKK: [
    { type: "Train", name: "Airport Rail Link", description: "Express to Makkasan station (15 min), then connect to BTS/MRT", estimatedCost: "฿45 ($1.30)" },
    { type: "Taxi", name: "Metered Taxi", description: "Official taxis from Level 1 arrivals; insist on meter", estimatedCost: "฿200–400 ($6–12)" },
    { type: "Rideshare", name: "Grab", description: "Southeast Asia's leading rideshare; dedicated pickup area", estimatedCost: "฿250–500 ($7–14)" },
  ],
  FRA: [
    { type: "Train", name: "S-Bahn (S8/S9)", description: "Direct to Frankfurt Hauptbahnhof (15 min)", estimatedCost: "€5.35 ($5.80)" },
    { type: "Taxi", name: "Taxi", description: "Metered taxis available outside arrivals", estimatedCost: "€30–45 ($33–49)" },
    { type: "Bus", name: "FlixBus", description: "Long-distance coaches to major German cities", estimatedCost: "€10–30 ($11–33)" },
  ],
  BOM: [
    { type: "Train", name: "Mumbai Metro", description: "Limited metro access near the airport; auto-rickshaw to station", estimatedCost: "₹40–80 ($0.50–1)" },
    { type: "Taxi", name: "Prepaid Taxi", description: "MERU / prepaid taxi counter in arrivals hall", estimatedCost: "₹500–1200 ($6–15)" },
    { type: "Rideshare", name: "Uber / Ola", description: "Available at Terminal 2 pickup zone", estimatedCost: "₹300–800 ($4–10)" },
  ],
  HND: [
    { type: "Train", name: "Keikyu Line", description: "Direct to Shinagawa (15 min), connect to JR Yamanote", estimatedCost: "¥410 ($2.80)" },
    { type: "Monorail", name: "Tokyo Monorail", description: "Connects to Hamamatsuchō station (18 min)", estimatedCost: "¥500 ($3.40)" },
    { type: "Bus", name: "Airport Limousine", description: "Comfortable buses to Shinjuku, Shibuya, and hotels", estimatedCost: "¥1,000–1,300 ($7–9)" },
  ],
  // ── Additional airports ──────────────────────────────────────────────────
  BLR: [
    { type: "Bus", name: "KSRTC Vayu Vajra", description: "AC bus to Majestic, Kempegowda Bus Stand, and IT corridors", estimatedCost: "₹200–350 ($2.40–4.20)" },
    { type: "Taxi", name: "Prepaid Taxi", description: "BMTC prepaid taxis from arrivals; also Ola/Uber available", estimatedCost: "₹600–1200 ($7–15)" },
    { type: "Rideshare", name: "Ola / Uber", description: "Pickup from designated zone outside Terminal", estimatedCost: "₹400–900 ($5–11)" },
  ],
  HYD: [
    { type: "Bus", name: "Push Bus (APSRTC)", description: "AC bus services to Secunderabad and Jubilee Hills", estimatedCost: "₹220–300 ($2.70–3.60)" },
    { type: "Taxi", name: "Prepaid Taxi", description: "Pre-paid counters in arrivals; fixed-fare to city zones", estimatedCost: "₹500–1000 ($6–12)" },
    { type: "Rideshare", name: "Ola / Uber", description: "Available from designated pickup area", estimatedCost: "₹350–750 ($4–9)" },
  ],
  MAA: [
    { type: "Train", name: "MRTS / Suburban Rail", description: "Tirusulam station (15 min walk); connects to Chennai Beach", estimatedCost: "₹35 ($0.40)" },
    { type: "Taxi", name: "Prepaid Taxi", description: "Official prepaid taxi from arrivals", estimatedCost: "₹450–900 ($5.50–11)" },
    { type: "Rideshare", name: "Ola / Uber", description: "Available; pickup from designated parking zones", estimatedCost: "₹300–700 ($3.60–8.50)" },
  ],
  CCU: [
    { type: "Metro", name: "Kolkata Metro", description: "Noapara station connects to city metro network (₹30 auto to metro)", estimatedCost: "₹30–60 ($0.35–0.70)" },
    { type: "Taxi", name: "Pre-Paid Taxi", description: "Yellow ambassador taxis and AC cabs from arrivals", estimatedCost: "₹400–800 ($5–10)" },
    { type: "Rideshare", name: "Ola / Uber", description: "Available; allow extra time for pickup", estimatedCost: "₹250–600 ($3–7)" },
  ],
  CDG: [
    { type: "Train", name: "RER B", description: "Direct train to Gare du Nord / Châtelet–Les Halles (30–35 min)", estimatedCost: "€11.80 ($13)" },
    { type: "Bus", name: "Le Bus Direct", description: "Comfortable coaches to Eiffel Tower, Opéra, and Lyon station", estimatedCost: "€17 ($19)" },
    { type: "Taxi", name: "Taxi / G7", description: "Fixed-rate taxis: Left Bank €55, Right Bank €50", estimatedCost: "€50–60 ($55–66)" },
  ],
  AMS: [
    { type: "Train", name: "Amsterdam Centraal", description: "Direct Intercity train every 15 min (17 min journey)", estimatedCost: "€6.10 ($6.70)" },
    { type: "Taxi", name: "Taxi / Uber", description: "Taxis from Taxi Square outside arrivals; Uber widely available", estimatedCost: "€40–55 ($44–60)" },
    { type: "Bus", name: "Connexxion", description: "Regional bus services to Leiden, Haarlem, and The Hague", estimatedCost: "€4–10 ($4.40–11)" },
  ],
  MAD: [
    { type: "Metro", name: "Metro Line 8", description: "Direct to Nuevos Ministerios (25 min), then change for city", estimatedCost: "€5 + supplement ($5.50)" },
    { type: "Express Bus", name: "Exprés Aeropuerto", description: "24-hour bus to Atocha station (40 min)", estimatedCost: "€5 ($5.50)" },
    { type: "Taxi", name: "Official Taxi", description: "Fixed rate €30 to city centre; official white taxis only", estimatedCost: "€30 ($33)" },
  ],
  BCN: [
    { type: "Train", name: "Rodalies L9 Sud", description: "Metro to Zona Universitaria (35 min), then change", estimatedCost: "€5.15 ($5.65)" },
    { type: "Bus", name: "Aerobús", description: "Express bus to Plaça de Catalunya (35 min)", estimatedCost: "€6.75 ($7.40)" },
    { type: "Taxi", name: "Taxi", description: "Metered taxis from Terminal 1 and 2", estimatedCost: "€30–40 ($33–44)" },
  ],
  FCO: [
    { type: "Train", name: "Leonardo Express", description: "Non-stop to Roma Termini (32 min)", estimatedCost: "€14 ($15)" },
    { type: "Train", name: "FM1 Regional", description: "Slower local train; cheaper but stops more", estimatedCost: "€8 ($8.75)" },
    { type: "Taxi", name: "Official Taxi", description: "Fixed rate €50 to city centre within Aurelian Walls", estimatedCost: "€50 ($55)" },
  ],
  ZRH: [
    { type: "Train", name: "Zurich HB (Main Station)", description: "Direct airport train every 10 min (10 min journey)", estimatedCost: "CHF 6.80 ($7.70)" },
    { type: "Taxi", name: "Taxi", description: "Metered taxis; Zurich is one of Europe's most expensive", estimatedCost: "CHF 55–70 ($62–79)" },
    { type: "Bus", name: "Airport Bus", description: "Regional buses to surrounding towns and suburbs", estimatedCost: "CHF 4–8 ($4.50–9)" },
  ],
  IST: [
    { type: "Metro", name: "M11 Airport Metro", description: "Direct to Gayrettepe and Hacıosman (38 min)", estimatedCost: "₺90 ($2.75)" },
    { type: "Taxi", name: "Taxi", description: "Metered taxis; negotiate beforehand for flat rate", estimatedCost: "₺600–900 ($18–28)" },
    { type: "Bus", name: "Havaist (HAVABüS)", description: "Direct shuttle buses to Taksim, Beşiktaş, Kadıköy", estimatedCost: "₺130 ($4)" },
  ],
  ICN: [
    { type: "Train", name: "AREX Express", description: "Non-stop to Seoul Station (43 min)", estimatedCost: "KRW 11,000 ($8.50)" },
    { type: "Bus", name: "Airport Limousine Bus", description: "Direct buses to Gangnam, Hongdae, and major hotels", estimatedCost: "KRW 17,000–25,000 ($13–19)" },
    { type: "Taxi", name: "Taxi / KakaoTaxi", description: "Standard and luxury taxis from arrivals level 1", estimatedCost: "KRW 60,000–100,000 ($46–77)" },
  ],
  HKG: [
    { type: "Train", name: "Airport Express (AEL)", description: "Non-stop to Hong Kong Station (24 min), in-town check in available", estimatedCost: "HKD 115 ($14.70)" },
    { type: "Bus", name: "Cityflyer Buses", description: "Air-conditioned express buses to Kowloon, HK Island, NT", estimatedCost: "HKD 33–45 ($4.25–5.75)" },
    { type: "Taxi", name: "Taxi", description: "Red (urban), green (NT), and blue (Lantau) taxis from arrivals", estimatedCost: "HKD 300–400 ($38–51)" },
  ],
  KUL: [
    { type: "Train", name: "KLIA Ekspres", description: "Direct to KL Sentral (28 min)", estimatedCost: "MYR 55 ($12.50)" },
    { type: "Train", name: "KLIA Transit", description: "Slower local train with stops (37 min to KL Sentral)", estimatedCost: "MYR 55 ($12.50)" },
    { type: "Taxi", name: "Airport Taxi (Fixed Fare)", description: "Fixed-fare coupons from arrivals hall; avoid metered taxis", estimatedCost: "MYR 80–120 ($18–27)" },
  ],
  SYD: [
    { type: "Train", name: "Airport Link (T8)", description: "Direct train to Central Station (13 min)", estimatedCost: "AU$21.20 ($14)" },
    { type: "Bus", name: "Sydney Buses (400)", description: "Cheaper option to Burwood / Strathfield with transfer", estimatedCost: "AU$3.60 ($2.35)" },
    { type: "Taxi", name: "Taxi / Uber", description: "Available from taxi rank outside arrivals; tolls apply", estimatedCost: "AU$45–60 ($30–40)" },
  ],
  MEL: [
    { type: "Bus", name: "SkyBus", description: "Express coach to Southern Cross Station (30 min) every 10 min", estimatedCost: "AU$22 ($14.50)" },
    { type: "Taxi", name: "Taxi / Uber", description: "Taxis and rideshare from ground transport hub", estimatedCost: "AU$55–75 ($36–50)" },
  ],
  AUH: [
    { type: "Bus", name: "ADNOC Express Bus", description: "Sheikh Khalifa Bus Station and Abu Dhabi National Exhibition Centre", estimatedCost: "AED 4 ($1.10)" },
    { type: "Taxi", name: "TransAD Taxi", description: "Metered Abu Dhabi taxis from all terminals", estimatedCost: "AED 70–120 ($19–33)" },
    { type: "Rideshare", name: "Careem / Uber", description: "Available from designated pickup area", estimatedCost: "AED 50–100 ($14–27)" },
  ],
  DOH: [
    { type: "Metro", name: "Doha Metro (Red Line)", description: "Gold Line to Al Matar / Airport station, then Red Line to city", estimatedCost: "QAR 3–10 ($0.80–2.75)" },
    { type: "Taxi", name: "Karwa Taxi", description: "Official state-licensed taxis from arrivals", estimatedCost: "QAR 50–100 ($14–27)" },
    { type: "Rideshare", name: "Uber / Careem", description: "Widely used; designated pickup area in arrivals", estimatedCost: "QAR 40–80 ($11–22)" },
  ],
  LAX: [
    { type: "APM", name: "LAX People Mover", description: "Automated train connecting terminals and LAX/Metro station", estimatedCost: "Free" },
    { type: "Metro", name: "Metro C Line", description: "From APM to Crenshaw/LAX metro; connect to downtown (~45 min)", estimatedCost: "$1.75" },
    { type: "Taxi", name: "Taxi / Rideshare", description: "Rideshare designated zone at lower-level LAX-it lot", estimatedCost: "$35–65" },
  ],
  SFO: [
    { type: "Train", name: "BART", description: "Direct to downtown San Francisco (30 min)", estimatedCost: "$10.25" },
    { type: "Taxi", name: "Taxi / Uber", description: "Available from upper-level departures or app-based pickup zones", estimatedCost: "$40–60" },
  ],
  ORD: [
    { type: "Train", name: "CTA Blue Line", description: "Direct to downtown/Loop (45 min)", estimatedCost: "$5" },
    { type: "Taxi", name: "Taxi / Rideshare", description: "Rideshare pickup on lower level; taxi rank on upper level", estimatedCost: "$35–55" },
  ],
  ATL: [
    { type: "Train", name: "MARTA Rail", description: "Gold/Red Line to downtown Atlanta (25 min)", estimatedCost: "$2.50" },
    { type: "Taxi", name: "Taxi / Rideshare", description: "Ground transportation lower level; Lyft/Uber designated zones", estimatedCost: "$25–45" },
  ],
  MIA: [
    { type: "Train", name: "Metrorail (Orange Line)", description: "To Government Center / Brickell (35 min via MIA Mover)", estimatedCost: "$2.25" },
    { type: "Taxi", name: "Taxi / Uber", description: "Available from Ground Transportation level", estimatedCost: "$25–50" },
  ],
  JNB: [
    { type: "Train", name: "Gautrain", description: "Direct to Sandton (15 min) and Pretoria (1 hr)", estimatedCost: "ZAR 200 ($11)" },
    { type: "Taxi", name: "Airport Shuttle / Uber", description: "Official Airport Shuttles and Uber; avoid unlicensed taxis", estimatedCost: "ZAR 300–500 ($16–27)" },
  ],
  NBO: [
    { type: "Taxi", name: "Uber / Approved Taxi", description: "Use Uber or pre-booked hotel transfers; official taxi booking desk in arrivals", estimatedCost: "KES 2,500–4,000 ($19–31)" },
    { type: "Shuttle", name: "Hotel Shuttle", description: "Many Nairobi hotels offer complimentary transfers", estimatedCost: "Free–KES 1,500 ($0–12)" },
  ],
};

// ─────────────────────────────────────────────────────────
// Simulated weather (deterministic based on city)
// ─────────────────────────────────────────────────────────

function getSimulatedWeather(iata: string): WeatherCondition {
  const weatherMap: Record<string, WeatherCondition> = {
    // Indian subcontinent
    DEL: { summary: "Hazy sunshine",    temperature: 28, humidity: 55, windSpeed: 12, icon: "🌤️" },
    BOM: { summary: "Partly cloudy",    temperature: 31, humidity: 72, windSpeed: 18, icon: "⛅" },
    BLR: { summary: "Pleasant & sunny", temperature: 27, humidity: 50, windSpeed: 10, icon: "☀️" },
    MAA: { summary: "Warm & humid",     temperature: 32, humidity: 75, windSpeed: 14, icon: "🌤️" },
    HYD: { summary: "Sunny",            temperature: 30, humidity: 48, windSpeed: 11, icon: "☀️" },
    CCU: { summary: "Partly cloudy",    temperature: 29, humidity: 68, windSpeed: 16, icon: "⛅" },
    PNQ: { summary: "Clear skies",      temperature: 28, humidity: 45, windSpeed: 9,  icon: "☀️" },
    GOI: { summary: "Warm & breezy",    temperature: 31, humidity: 70, windSpeed: 20, icon: "🌤️" },
    COK: { summary: "Humid & cloudy",   temperature: 32, humidity: 80, windSpeed: 15, icon: "⛅" },
    AMD: { summary: "Warm sunshine",    temperature: 30, humidity: 38, windSpeed: 14, icon: "☀️" },
    ATQ: { summary: "Mostly sunny",     temperature: 22, humidity: 45, windSpeed: 10, icon: "🌤️" },
    // Europe
    LHR: { summary: "Overcast",         temperature: 9,  humidity: 78, windSpeed: 22, icon: "☁️" },
    LGW: { summary: "Cloudy",           temperature: 9,  humidity: 76, windSpeed: 20, icon: "☁️" },
    STN: { summary: "Overcast",         temperature: 8,  humidity: 80, windSpeed: 18, icon: "☁️" },
    FRA: { summary: "Cloudy",           temperature: 7,  humidity: 70, windSpeed: 20, icon: "☁️" },
    MUC: { summary: "Light snow",       temperature: 2,  humidity: 82, windSpeed: 8,  icon: "🌨️" },
    DUS: { summary: "Overcast",         temperature: 8,  humidity: 75, windSpeed: 22, icon: "☁️" },
    CDG: { summary: "Partly cloudy",    temperature: 10, humidity: 68, windSpeed: 16, icon: "⛅" },
    ORY: { summary: "Partly cloudy",    temperature: 10, humidity: 66, windSpeed: 14, icon: "⛅" },
    AMS: { summary: "Windy & cloudy",   temperature: 8,  humidity: 80, windSpeed: 28, icon: "🌬️" },
    MAD: { summary: "Sunny",            temperature: 13, humidity: 42, windSpeed: 18, icon: "☀️" },
    BCN: { summary: "Mild sunshine",    temperature: 14, humidity: 55, windSpeed: 12, icon: "🌤️" },
    FCO: { summary: "Mild & sunny",     temperature: 13, humidity: 58, windSpeed: 10, icon: "☀️" },
    MXP: { summary: "Foggy",            temperature: 6,  humidity: 88, windSpeed: 5,  icon: "🌫️" },
    ZRH: { summary: "Partly cloudy",    temperature: 5,  humidity: 72, windSpeed: 12, icon: "⛅" },
    GVA: { summary: "Cold & clear",     temperature: 4,  humidity: 65, windSpeed: 10, icon: "❄️" },
    VIE: { summary: "Overcast",         temperature: 5,  humidity: 74, windSpeed: 14, icon: "☁️" },
    LIS: { summary: "Mild sunshine",    temperature: 14, humidity: 62, windSpeed: 16, icon: "🌤️" },
    OPO: { summary: "Partly cloudy",    temperature: 13, humidity: 65, windSpeed: 18, icon: "⛅" },
    IST: { summary: "Cloudy & cool",    temperature: 8,  humidity: 72, windSpeed: 20, icon: "☁️" },
    BRU: { summary: "Rainy",            temperature: 8,  humidity: 85, windSpeed: 20, icon: "🌧️" },
    CPH: { summary: "Cold & windy",     temperature: 3,  humidity: 78, windSpeed: 26, icon: "🌬️" },
    ARN: { summary: "Snow showers",     temperature: -1, humidity: 80, windSpeed: 12, icon: "🌨️" },
    OSL: { summary: "Light snow",       temperature: -2, humidity: 82, windSpeed: 10, icon: "🌨️" },
    HEL: { summary: "Snowing",          temperature: -4, humidity: 85, windSpeed: 8,  icon: "❄️" },
    WAW: { summary: "Overcast",         temperature: 2,  humidity: 78, windSpeed: 14, icon: "☁️" },
    PRG: { summary: "Cold & cloudy",    temperature: 3,  humidity: 76, windSpeed: 12, icon: "☁️" },
    BUD: { summary: "Partly cloudy",    temperature: 6,  humidity: 70, windSpeed: 14, icon: "⛅" },
    ATH: { summary: "Mild & sunny",     temperature: 13, humidity: 55, windSpeed: 14, icon: "☀️" },
    // East Asia
    NRT: { summary: "Light rain",       temperature: 14, humidity: 80, windSpeed: 10, icon: "🌧️" },
    HND: { summary: "Partly cloudy",    temperature: 15, humidity: 65, windSpeed: 14, icon: "⛅" },
    ICN: { summary: "Cold & clear",     temperature: 2,  humidity: 45, windSpeed: 18, icon: "❄️" },
    GMP: { summary: "Cold & sunny",     temperature: 3,  humidity: 42, windSpeed: 16, icon: "☀️" },
    PEK: { summary: "Dusty & hazy",     temperature: 8,  humidity: 38, windSpeed: 22, icon: "🌫️" },
    PKX: { summary: "Hazy",             temperature: 8,  humidity: 40, windSpeed: 20, icon: "🌫️" },
    PVG: { summary: "Overcast",         temperature: 11, humidity: 72, windSpeed: 16, icon: "☁️" },
    HKG: { summary: "Mild & cloudy",    temperature: 18, humidity: 78, windSpeed: 12, icon: "⛅" },
    CAN: { summary: "Humid & overcast", temperature: 19, humidity: 80, windSpeed: 10, icon: "☁️" },
    // Southeast Asia
    SIN: { summary: "Thunderstorms",    temperature: 30, humidity: 88, windSpeed: 6,  icon: "⛈️" },
    BKK: { summary: "Hot & humid",      temperature: 33, humidity: 82, windSpeed: 5,  icon: "🌤️" },
    KUL: { summary: "Humid & cloudy",   temperature: 31, humidity: 85, windSpeed: 8,  icon: "⛅" },
    CGK: { summary: "Rainy season",     temperature: 29, humidity: 88, windSpeed: 10, icon: "🌧️" },
    MNL: { summary: "Hot & humid",      temperature: 33, humidity: 80, windSpeed: 14, icon: "🌤️" },
    SGN: { summary: "Warm & cloudy",    temperature: 30, humidity: 78, windSpeed: 8,  icon: "⛅" },
    HAN: { summary: "Drizzly",          temperature: 18, humidity: 82, windSpeed: 10, icon: "🌦️" },
    // Middle East
    DXB: { summary: "Sunny & hot",      temperature: 36, humidity: 35, windSpeed: 8,  icon: "☀️" },
    AUH: { summary: "Sunny & warm",     temperature: 34, humidity: 38, windSpeed: 10, icon: "☀️" },
    DOH: { summary: "Hot & clear",      temperature: 30, humidity: 40, windSpeed: 12, icon: "☀️" },
    RUH: { summary: "Hot & dry",        temperature: 26, humidity: 22, windSpeed: 16, icon: "☀️" },
    JED: { summary: "Warm & sunny",     temperature: 28, humidity: 48, windSpeed: 14, icon: "🌤️" },
    CAI: { summary: "Warm & sunny",     temperature: 20, humidity: 40, windSpeed: 18, icon: "☀️" },
    // North America
    JFK: { summary: "Clear skies",      temperature: 5,  humidity: 40, windSpeed: 15, icon: "☀️" },
    EWR: { summary: "Partly cloudy",    temperature: 5,  humidity: 42, windSpeed: 18, icon: "⛅" },
    LAX: { summary: "Mild sunshine",    temperature: 17, humidity: 55, windSpeed: 10, icon: "☀️" },
    SFO: { summary: "Foggy morning",    temperature: 13, humidity: 72, windSpeed: 20, icon: "🌫️" },
    ORD: { summary: "Freezing wind",    temperature: -3, humidity: 60, windSpeed: 35, icon: "🌬️" },
    ATL: { summary: "Partly cloudy",    temperature: 14, humidity: 52, windSpeed: 14, icon: "⛅" },
    MIA: { summary: "Warm sunshine",    temperature: 25, humidity: 65, windSpeed: 16, icon: "☀️" },
    DFW: { summary: "Sunny & mild",     temperature: 18, humidity: 42, windSpeed: 18, icon: "🌤️" },
    BOS: { summary: "Cold & overcast",  temperature: 2,  humidity: 70, windSpeed: 22, icon: "☁️" },
    SEA: { summary: "Rainy",            temperature: 8,  humidity: 82, windSpeed: 14, icon: "🌧️" },
    YYZ: { summary: "Snow flurries",    temperature: -2, humidity: 70, windSpeed: 18, icon: "🌨️" },
    YVR: { summary: "Rainy",            temperature: 7,  humidity: 85, windSpeed: 16, icon: "🌧️" },
    YUL: { summary: "Snowstorm",        temperature: -8, humidity: 78, windSpeed: 22, icon: "❄️" },
    GRU: { summary: "Humid & stormy",   temperature: 28, humidity: 80, windSpeed: 12, icon: "⛈️" },
    // Africa
    JNB: { summary: "Warm & sunny",     temperature: 23, humidity: 42, windSpeed: 14, icon: "☀️" },
    CPT: { summary: "Mild & windy",     temperature: 20, humidity: 68, windSpeed: 28, icon: "🌬️" },
    NBO: { summary: "Warm & overcast",  temperature: 22, humidity: 62, windSpeed: 10, icon: "⛅" },
    // Australia / Pacific
    SYD: { summary: "Warm sunshine",    temperature: 26, humidity: 55, windSpeed: 14, icon: "☀️" },
    MEL: { summary: "Changeable",       temperature: 20, humidity: 60, windSpeed: 22, icon: "⛅" },
    BNE: { summary: "Sunny & warm",     temperature: 28, humidity: 58, windSpeed: 12, icon: "🌤️" },
    PER: { summary: "Hot sunshine",     temperature: 30, humidity: 32, windSpeed: 18, icon: "☀️" },
    AKL: { summary: "Mild & cloudy",    temperature: 18, humidity: 72, windSpeed: 20, icon: "⛅" },
  };

  // Sensible default based on iata initial letter / no data
  return weatherMap[iata] ?? {
    summary: "Partly cloudy",
    temperature: 20,
    humidity: 60,
    windSpeed: 12,
    icon: "⛅",
  };
}

// ─────────────────────────────────────────────────────────
// Disruption index (simulated)
// ─────────────────────────────────────────────────────────

function getDisruptionIndex(iata: string): number {
  const map: Record<string, number> = {
    // India
    DEL: 31, BOM: 42, BLR: 24, MAA: 26, HYD: 22, CCU: 38, PNQ: 20, GOI: 18, COK: 22, AMD: 25, ATQ: 20,
    // Europe
    LHR: 44, LGW: 38, STN: 30, FRA: 35, MUC: 28, DUS: 32, CDG: 40, ORY: 34, AMS: 38, MAD: 26,
    BCN: 24, FCO: 30, MXP: 28, ZRH: 22, GVA: 20, VIE: 25, LIS: 22, OPO: 18, IST: 38, BRU: 34,
    CPH: 26, ARN: 28, OSL: 30, HEL: 24, WAW: 28, PRG: 22, BUD: 24, ATH: 26,
    // East Asia
    NRT: 22, HND: 18, ICN: 20, GMP: 18, PEK: 35, PKX: 30, PVG: 30, HKG: 22, CAN: 32,
    // Southeast Asia
    SIN: 12, BKK: 28, KUL: 25, CGK: 40, MNL: 45, SGN: 30, HAN: 28,
    // Middle East
    DXB: 15, AUH: 14, DOH: 16, RUH: 20, JED: 22, CAI: 35,
    // North America
    JFK: 38, EWR: 40, LAX: 36, SFO: 34, ORD: 52, ATL: 44, MIA: 32, DFW: 38, BOS: 44, SEA: 30,
    YYZ: 42, YVR: 28, YUL: 45, GRU: 38,
    // Africa
    JNB: 32, CPT: 28, NBO: 35,
    // Australia / Pacific
    SYD: 24, MEL: 26, BNE: 22, PER: 18, AKL: 28,
  };
  return map[iata] ?? 50;
}

// ─────────────────────────────────────────────────────────
// Advisory logic
// ─────────────────────────────────────────────────────────

function getAdvisoryLevel(
  safetyScore: number,
  disruptionIndex: number,
): "none" | "low" | "moderate" | "high" {
  const combined = (100 - safetyScore) * 0.6 + disruptionIndex * 0.4;
  if (combined >= 55) return "high";
  if (combined >= 35) return "moderate";
  if (combined >= 15) return "low";
  return "none";
}

function getAdvisoryNotes(iata: string): string[] {
  const notesMap: Record<string, string[]> = {
    DEL: [
      "E-visa available for most nationalities.",
      "Yellow fever certificate required if arriving from endemic zones.",
      "Air quality may be poor during winter months — pack a mask.",
    ],
    BOM: [
      "E-visa available for most nationalities.",
      "Check traffic conditions — road congestion can affect transfer times.",
      "Monsoon season (Jun–Sep) causes frequent disruptions.",
    ],
    BLR: [
      "E-visa available; airport processes are generally efficient.",
      "Bengaluru traffic is notorious — allow 2+ hours from city to airport.",
      "New Terminal 2 (T2) opened in 2023; confirm your terminal.",
    ],
    MAA: [
      "E-visa available for most nationalities.",
      "Yellow fever vaccination required from endemic countries.",
      "Tamil Nadu has vibrant cultural sites nearby.",
    ],
    HYD: [
      "E-visa available; Rajiv Gandhi airport is modern and well-organised.",
      "Pre-paid taxi strongly recommended over street hailing.",
    ],
    CCU: [
      "E-visa available; Kolkata has significant monsoon flooding (Jun–Sep).",
      "Winter fog (Dec–Jan) frequently causes flight delays.",
    ],
    GOI: [
      "Goa is a beach destination — high season is October–March.",
      "Taxis do not use meters; always negotiate fares in advance.",
    ],
    COK: [
      "Kerala E-visa available.",
      "Monsoon season (Jun–Aug) affects coastal areas; flooding possible.",
    ],
    LHR: [
      "ETA required for visa-waiver nationals from 2 Jan 2026.",
      "Border Force delays possible at peak times.",
      "Heathrow Express is the fastest route to central London (15 min).",
    ],
    LGW: [
      "ETA required for visa-waiver nationals from 2 Jan 2026.",
      "Gatwick Express serves London Bridge / London Victoria.",
    ],
    FRA: [
      "Schengen visa required for non-EU nationals (90 days in 180).",
      "ETIAS required for visa-exempt travellers from 2026.",
      "Frankfurt has fast-track security for business class passengers.",
    ],
    MUC: [
      "Schengen visa required for non-EU nationals.",
      "Munich Airport consistently ranks among Europe's best.",
      "Oktoberfest (Sep–Oct) causes extreme hotel and traffic congestion.",
    ],
    CDG: [
      "Schengen visa required for non-EU nationals.",
      "ETIAS required for visa-exempt travellers from 2026.",
      "CDG has multiple terminals — confirm your terminal before travelling.",
    ],
    AMS: [
      "Schengen visa required for non-EU nationals.",
      "Schiphol has had significant security queues in recent years.",
      "OV-chipkaart required for all public transport in the Netherlands.",
    ],
    IST: [
      "E-visa (e-Visa) available for many nationalities online.",
      "Istanbul Airport (IST) is 35 km from the city centre — allow 45–60 min.",
      "Currency: Turkish Lira (TRY); cards widely accepted.",
    ],
    JFK: [
      "ESTA required for Visa Waiver Program nationals.",
      "Global Entry expedites customs clearance.",
      "TSA PreCheck can reduce security wait times significantly.",
    ],
    EWR: [
      "ESTA required for Visa Waiver Program nationals.",
      "Newark is in New Jersey — add tolls/time to Manhattan travel.",
    ],
    LAX: [
      "ESTA required for Visa Waiver Program nationals.",
      "LAX Automated People Mover (APM) connects central terminal area.",
      "Traffic around LAX is severe — allow extra time for drop-off.",
    ],
    ORD: [
      "ESTA required for Visa Waiver Program nationals.",
      "Chicago winters cause frequent delays — check real-time status.",
      "O'Hare is a United/American hub; connections to 200+ destinations.",
    ],
    ATL: [
      "ESTA required for Visa Waiver Program nationals.",
      "ATL is the world's busiest airport; allow extra connection time.",
      "Automated airport train connects all terminals and concourses.",
    ],
    MIA: [
      "ESTA required for Visa Waiver Program nationals.",
      "Hurricane season June–November; monitor weather advisories.",
      "PortMiami cruise terminal is 10 minutes from the airport.",
    ],
    DXB: [
      "UAE visa on arrival for 70+ nationalities.",
      "Alcohol is allowed in licensed venues and duty-free.",
      "Dress modestly in public areas outside hotels and resorts.",
    ],
    AUH: [
      "UAE visa on arrival for most nationalities.",
      "Abu Dhabi has stricter dress codes than Dubai — dress modestly.",
      "Etihad Airways hub; direct routes to most global destinations.",
    ],
    DOH: [
      "Visa on arrival for many nationalities; pre-register via Hayya portal.",
      "Qatar is an Islamic country — dress codes apply in public.",
      "Hamad International consistently rated world's best airport.",
    ],
    NRT: [
      "Visit Japan Web registration recommended pre-arrival.",
      "Japan Rail Pass can be activated at the airport.",
      "Declare any medication containing codeine or pseudoephedrine.",
    ],
    HND: [
      "Haneda is closer to central Tokyo than Narita (30 min vs 60 min).",
      "Visit Japan Web pre-registration recommended.",
      "Japan is largely cash-based; withdraw yen at 7-Eleven ATMs.",
    ],
    ICN: [
      "K-ETA required for many nationalities — apply online before flying.",
      "Incheon Airport consistently rated among the world's best.",
      "All Nippon Airways and Korean Air hub for Asia-Pacific connections.",
    ],
    SIN: [
      "No visa required for stays under 90 days for most nationalities.",
      "SG Arrival Card must be completed electronically before arrival.",
      "Drug penalties are extremely severe — zero tolerance policy.",
    ],
    BKK: [
      "Visa on arrival for 30 days for most nationalities.",
      "Confirm arrival terminal: Suvarnabhumi (BKK) vs Don Mueang (DMK).",
      "Travel insurance is recommended but not mandatory.",
    ],
    KUL: [
      "eNTRI / eVisa available — check eligibility before travel.",
      "Confirm terminal: KLIA (main) vs KLIA2 (budget airlines).",
      "Kuala Lumpur has great food variety; halal options everywhere.",
    ],
    HKG: [
      "Most nationalities can enter visa-free for 14–90 days.",
      "MTR Airport Express connects city terminals in 24 minutes.",
      "High speed rail connects Kowloon to mainland China cities.",
    ],
    SYD: [
      "ETA required for visa-waiver nationalities (US, UK, EU) — apply online.",
      "Strict biosecurity — all food and plant items must be declared.",
      "Sydney trains connect T1/T2/T3 to Central Station (13 min).",
    ],
    MEL: [
      "ETA required for visa-waiver nationalities — apply before travel.",
      "SkyBus serves Melbourne CBD from all terminals.",
    ],
    JNB: [
      "Most nationalities receive a 30-day visa on arrival.",
      "Use registered airport taxis or Uber; avoid unlicensed taxi touts.",
      "Johannesburg has elevated petty crime rates — stay alert in public.",
    ],
    NBO: [
      "eVisa available for most nationalities online.",
      "Yellow fever vaccination required from endemic countries.",
      "Safari bookings peak Dec–Feb and Jul–Oct — book ahead.",
    ],
  };
  return notesMap[iata] ?? [
    "Check visa requirements for your nationality before travelling.",
    "Ensure travel insurance covers medical evacuation.",
    "Register with your country's embassy or consulate upon arrival.",
  ];
}

// ─────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────

/**
 * Returns a full DestinationInsight object for the given IATA code.
 * Falls back to sensible defaults for unknown airports.
 */
export function getDestinationInsight(iata: string): DestinationInsight {
  const code = iata.toUpperCase();
  const airport = airportDatabase[code];
  const countryCode = airport?.countryCode ?? "UNKNOWN";
  const profile = countryProfiles[countryCode];

  const safetyScore = profile?.safetyScore ?? 50;
  const disruptionIndex = getDisruptionIndex(code);
  const advisoryLevel = getAdvisoryLevel(safetyScore, disruptionIndex);

  return {
    iata: code,
    city: airport?.city ?? code,
    country: profile?.country ?? "Unknown",
    flag: profile?.flag ?? "🏳️",
    timezone: airport?.timezone ?? "UTC",
    weather: getSimulatedWeather(code),
    safetyScore,
    disruptionIndex,
    advisoryLevel,
    advisoryNotes: getAdvisoryNotes(code),
    emergencyContacts: profile?.emergencyContacts ?? [
      { service: "Emergency", number: "112", notes: "International emergency number" },
    ],
    transportation: transportByCity[code] ?? [
      { type: "Taxi", name: "Airport Taxi", description: "Metered taxis available outside arrivals", estimatedCost: "Varies" },
    ],
    culturalTips: profile?.culturalTips ?? [
      "Research local customs before your visit.",
      "Learn a few basic phrases in the local language.",
    ],
    topAlternatives: airport?.topAlternatives ?? [],
  };
}

/**
 * Returns insights for multiple destinations at once.
 */
export function getMultipleDestinationInsights(
  iataCodes: string[],
): DestinationInsight[] {
  return iataCodes.map(getDestinationInsight);
}

/**
 * Returns all known IATA codes in the database.
 */
export function getAvailableDestinations(): string[] {
  return Object.keys(airportDatabase);
}

/**
 * Searches destinations by partial city name or IATA code.
 */
export function searchDestinations(query: string): DestinationInsight[] {
  const q = query.toLowerCase();
  const matches = Object.values(airportDatabase).filter(
    (a) =>
      a.iata.toLowerCase().includes(q) ||
      a.city.toLowerCase().includes(q),
  );
  return matches.map((a) => getDestinationInsight(a.iata));
}

// ─── Destination Confidence Module ──────────────────────────────────────────

import type { DestinationConfidence } from "@/types";

/** Transport reliability scores by country (0–100, higher = more reliable). */
const transportReliability: Record<string, number> = {
  IN: 52,
  GB: 78,
  US: 72,
  AE: 85,
  JP: 95,
  DE: 88,
  SG: 92,
  TH: 58,
};

/**
 * Returns a confidence-oriented destination profile with safety score,
 * advisory level, emergency contact numbers, and transport reliability.
 *
 * @param iata  Airport IATA code (e.g. "DEL")
 */
export function getDestinationConfidence(iata: string): DestinationConfidence {
  const code = iata.toUpperCase();
  const airport = airportDatabase[code];
  const countryCode = airport?.countryCode ?? "US";
  const profile = countryProfiles[countryCode];

  const safetyScore = profile?.safetyScore ?? 50;

  const advisoryLevel: DestinationConfidence["advisoryLevel"] =
    safetyScore >= 75 ? "Low" : safetyScore >= 50 ? "Medium" : "High";

  const emergencyContacts = (profile?.emergencyContacts ?? []).map(
    (c) => `${c.service}: ${c.number}`,
  );

  const reliability = transportReliability[countryCode] ?? 60;

  return {
    safetyScore,
    advisoryLevel,
    emergencyContacts,
    transportReliability: reliability,
  };
}
