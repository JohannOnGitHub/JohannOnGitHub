// The user's home: where distances and travel options start from. Set from the profile.
import { distanceKm } from './resorts'

export type Home = { name: string; lat: number; lon: number; country: string } // country: ISO 3166 alpha-2
export const DEFAULT_HOME: Home = { name: 'Stockholm', lat: 59.33, lon: 18.07, country: 'SE' }

let home: Home = DEFAULT_HOME
export const getHome = () => home
export function setHome(h: Home | null) {
  home = h && isFinite(h.lat) && isFinite(h.lon) ? h : DEFAULT_HOME
}

export type Airport = { code: string; name: string; lat: number; lon: number; country: string }
/** Main European airports, enough to find the one nearest a skier's home. */
export const AIRPORTS: Airport[] = ([
  ['ARN', 'Stockholm Arlanda', 59.65, 17.92, 'SE'], ['GOT', 'Gothenburg Landvetter', 57.66, 12.28, 'SE'], ['MMX', 'Malmö', 55.54, 13.37, 'SE'],
  ['UME', 'Umeå', 63.79, 20.28, 'SE'], ['LLA', 'Luleå', 65.54, 22.12, 'SE'], ['OSD', 'Åre Östersund', 63.19, 14.5, 'SE'], ['KRN', 'Kiruna', 67.82, 20.34, 'SE'],
  ['CPH', 'Copenhagen', 55.62, 12.65, 'DK'], ['BLL', 'Billund', 55.74, 9.15, 'DK'], ['AAL', 'Aalborg', 57.09, 9.85, 'DK'],
  ['OSL', 'Oslo Gardermoen', 60.19, 11.1, 'NO'], ['BGO', 'Bergen', 60.29, 5.22, 'NO'], ['TRD', 'Trondheim', 63.46, 10.92, 'NO'], ['SVG', 'Stavanger', 58.88, 5.64, 'NO'], ['TOS', 'Tromsø', 69.68, 18.92, 'NO'],
  ['HEL', 'Helsinki', 60.32, 24.96, 'FI'], ['TMP', 'Tampere', 61.41, 23.6, 'FI'], ['OUL', 'Oulu', 64.93, 25.35, 'FI'], ['RVN', 'Rovaniemi', 66.56, 25.83, 'FI'],
  ['TLL', 'Tallinn', 59.41, 24.83, 'EE'], ['RIX', 'Riga', 56.92, 23.97, 'LV'], ['VNO', 'Vilnius', 54.63, 25.29, 'LT'], ['KEF', 'Reykjavík Keflavík', 63.99, -22.61, 'IS'],
  ['LHR', 'London Heathrow', 51.47, -0.45, 'GB'], ['LGW', 'London Gatwick', 51.15, -0.19, 'GB'], ['MAN', 'Manchester', 53.35, -2.27, 'GB'], ['BHX', 'Birmingham', 52.45, -1.75, 'GB'],
  ['BRS', 'Bristol', 51.38, -2.72, 'GB'], ['EDI', 'Edinburgh', 55.95, -3.36, 'GB'], ['GLA', 'Glasgow', 55.87, -4.43, 'GB'], ['DUB', 'Dublin', 53.42, -6.27, 'IE'],
  ['AMS', 'Amsterdam', 52.31, 4.76, 'NL'], ['EIN', 'Eindhoven', 51.45, 5.37, 'NL'], ['BRU', 'Brussels', 50.9, 4.48, 'BE'], ['LUX', 'Luxembourg', 49.63, 6.21, 'LU'],
  ['CDG', 'Paris Charles de Gaulle', 49.01, 2.55, 'FR'], ['ORY', 'Paris Orly', 48.72, 2.38, 'FR'], ['LYS', 'Lyon Saint-Exupéry', 45.73, 5.08, 'FR'], ['GNB', 'Grenoble Alpes Isère', 45.36, 5.33, 'FR'],
  ['NCE', 'Nice', 43.66, 7.22, 'FR'], ['MRS', 'Marseille Provence', 43.44, 5.22, 'FR'], ['TLS', 'Toulouse', 43.63, 1.37, 'FR'], ['BOD', 'Bordeaux', 44.83, -0.72, 'FR'],
  ['NTE', 'Nantes', 47.15, -1.61, 'FR'], ['SXB', 'Strasbourg', 48.54, 7.63, 'FR'], ['CMF', 'Chambéry', 45.64, 5.88, 'FR'],
  ['GVA', 'Geneva', 46.24, 6.11, 'CH'], ['ZRH', 'Zürich', 47.46, 8.55, 'CH'], ['BSL', 'Basel-Mulhouse', 47.59, 7.53, 'CH'],
  ['FRA', 'Frankfurt', 50.04, 8.56, 'DE'], ['MUC', 'Munich', 48.35, 11.79, 'DE'], ['BER', 'Berlin', 52.37, 13.5, 'DE'], ['HAM', 'Hamburg', 53.63, 9.99, 'DE'],
  ['DUS', 'Düsseldorf', 51.29, 6.77, 'DE'], ['CGN', 'Cologne Bonn', 50.87, 7.14, 'DE'], ['STR', 'Stuttgart', 48.69, 9.22, 'DE'], ['NUE', 'Nuremberg', 49.5, 11.08, 'DE'],
  ['INN', 'Innsbruck', 47.26, 11.34, 'AT'], ['SZG', 'Salzburg', 47.79, 13.0, 'AT'], ['VIE', 'Vienna', 48.11, 16.57, 'AT'], ['GRZ', 'Graz', 46.99, 15.44, 'AT'],
  ['MXP', 'Milan Malpensa', 45.63, 8.72, 'IT'], ['LIN', 'Milan Linate', 45.45, 9.28, 'IT'], ['BGY', 'Bergamo', 45.67, 9.7, 'IT'], ['TRN', 'Turin', 45.2, 7.65, 'IT'],
  ['VCE', 'Venice', 45.51, 12.35, 'IT'], ['VRN', 'Verona', 45.4, 10.89, 'IT'], ['BLQ', 'Bologna', 44.53, 11.29, 'IT'], ['FCO', 'Rome Fiumicino', 41.8, 12.25, 'IT'],
  ['MAD', 'Madrid', 40.49, -3.57, 'ES'], ['BCN', 'Barcelona', 41.3, 2.08, 'ES'], ['LIS', 'Lisbon', 38.77, -9.13, 'PT'],
  ['PRG', 'Prague', 50.1, 14.26, 'CZ'], ['WAW', 'Warsaw', 52.17, 20.97, 'PL'], ['KRK', 'Kraków', 50.08, 19.78, 'PL'], ['GDN', 'Gdańsk', 54.38, 18.47, 'PL'],
  ['BUD', 'Budapest', 47.44, 19.26, 'HU'], ['LJU', 'Ljubljana', 46.22, 14.46, 'SI'], ['ZAG', 'Zagreb', 45.74, 16.07, 'HR'],
] as [string, string, number, number, string][]).map(([code, name, lat, lon, country]) => ({ code, name, lat, lon, country }))

export function nearestAirport(lat: number, lon: number): Airport {
  return AIRPORTS.reduce((best, a) => (distanceKm(lat, lon, a.lat, a.lon) < distanceKm(lat, lon, best.lat, best.lon) ? a : best))
}
export const homeAirport = () => nearestAirport(home.lat, home.lon)
export const fromHomeKm = (lat: number, lon: number) => (isFinite(lat) ? distanceKm(home.lat, home.lon, lat, lon) : Infinity)

export type Place = { name: string; admin: string; country: string; countryName: string; lat: number; lon: number }
/** Look up a city with Open-Meteo's free geocoder (no key, CORS enabled). */
export async function findPlaces(q: string): Promise<Place[]> {
  if (q.trim().length < 2) return []
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=6&language=en&format=json`)
  if (!r.ok) throw new Error('City search is not available right now')
  const j = (await r.json()) as { results?: { name: string; admin1?: string; country_code: string; country: string; latitude: number; longitude: number }[] }
  return (j.results ?? []).map((x) => ({ name: x.name, admin: x.admin1 ?? '', country: x.country_code, countryName: x.country, lat: x.latitude, lon: x.longitude }))
}
