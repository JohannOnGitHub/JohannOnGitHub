// What to pack for a trip: which clothing conditions to plan for (from the forecast for the
// trip's days when there is one, otherwise from the resort and the season), and trip extras
// like a passport or the local currency.
import { getHome } from '../data/home'
import type { Resort } from '../data/resorts'
import type { Forecast } from './conditions'
import type { CondId, Trip } from './types'

export type PackPlan = { conds: Set<CondId>; reasons: string[]; fromForecast: boolean }

export function packConditions(trip: Trip, r: Resort | undefined, fc: Forecast | undefined): PackPlan {
  const conds = new Set<CondId>(['normal'])
  const reasons: string[] = []
  if (trip.types.includes('touring')) conds.add('uphill')
  const days = fc?.days.filter((d) => d.date >= trip.start && d.date <= trip.end) ?? []
  if (days.length) {
    // Dress for the skiing hours: daytime highs, not the coldest night at the summit.
    const dayLo = Math.min(...days.map((d) => d.tMaxTop))
    const dayHi = Math.max(...days.map((d) => d.tMaxBase))
    const nightLo = Math.min(...days.map((d) => d.tMinTop))
    const snow = days.reduce((a, d) => a + d.snowTop, 0)
    const wind = Math.max(...days.map((d) => d.gustTop))
    const rain = days.reduce((a, d) => a + d.rainBase, 0)
    const windChill = days.some((d) => d.tMaxTop <= -6 && d.gustTop >= 50)
    if (dayLo <= -10 || windChill) conds.add('cold')
    if (dayHi >= 4) conds.add('spring')
    if (snow >= 10 || wind >= 60 || rain >= 3) conds.add('storm')
    reasons.push(`${Math.round(dayLo)} to ${Math.round(dayHi)} °C during the day`)
    if (nightLo <= dayLo - 4) reasons.push(`down to ${Math.round(nightLo)} °C at night`)
    if (snow >= 1) reasons.push(`${Math.round(snow)} cm new snow`)
    if (wind >= 60) reasons.push('strong wind')
    else if (windChill) reasons.push('cold wind')
    if (rain >= 3) reasons.push('rain at the base')
    return { conds, reasons, fromForecast: true }
  }
  // No forecast yet: go by the season, how far north and how high the resort is.
  const m = Number(trip.start.slice(5, 7))
  const north = !!r && r.lat >= 59
  const high = !!r && r.top >= 2800
  const winter = m === 12 || m <= 2
  if ((winter && (north || high)) || (north && m === 3)) { conds.add('cold'); reasons.push(north ? 'midwinter up north' : 'midwinter up high') }
  else if (winter) reasons.push('midwinter')
  if (m >= 3 && m <= 6) { conds.add('spring'); reasons.push('spring sun') }
  if (m >= 7 && m <= 10) { conds.add('spring'); reasons.push('summer glacier skiing') }
  conds.add('storm') // a shell and warm gloves are always worth having
  return { conds, reasons, fromForecast: false }
}

const EURO = new Set(['AT', 'BE', 'HR', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES', 'AD', 'MC', 'SM', 'ME', 'XK'])
const CURRENCY: Record<string, string> = { SE: 'Swedish kronor', NO: 'Norwegian kroner', DK: 'Danish kroner', CH: 'Swiss francs', LI: 'Swiss francs', PL: 'Polish złoty', CZ: 'Czech koruna', GB: 'pounds', IS: 'Icelandic krónur', BG: 'Bulgarian lev', RO: 'Romanian lei', HU: 'forint', US: 'US dollars', CA: 'Canadian dollars', JP: 'yen' }
const currencyOf = (c: string) => (EURO.has(c) ? 'euros' : CURRENCY[c] ?? '')
// European Health Insurance Card: EU, EEA and Switzerland
const EHIC = new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'CH'])

export type AutoItem = { id: string; name: string; why: string }

/** Extras for this trip, worked out from where it is and when. */
export function tripExtras(trip: Trip, r: Resort | undefined, plan: PackPlan): AutoItem[] {
  const home = getHome().country
  const out: AutoItem[] = [
    { id: 'auto-pass', name: 'Lift pass or booking confirmation', why: 'Often cheaper booked online before you go.' },
    { id: 'auto-charger', name: 'Phone charger and power bank', why: 'Cold drains batteries fast.' },
  ]
  if (r && r.country !== home) {
    out.push({ id: 'auto-id', name: 'Passport or ID card', why: `Travelling to another country.` })
    if (EHIC.has(r.country) && EHIC.has(home)) out.push({ id: 'auto-ehic', name: 'European Health Insurance Card', why: 'Covers emergency care within Europe.' })
    const cur = currencyOf(r.country)
    if (cur && cur !== currencyOf(home)) out.push({ id: 'auto-cash', name: `Some ${cur}`, why: 'For places that don’t take cards.' })
  }
  out.push({ id: 'auto-insurance', name: 'Travel insurance that covers skiing', why: trip.types.some((t) => t === 'freeride' || t === 'touring') ? 'Check it covers off-piste and rescue.' : 'Check it covers rescue on the slopes.' })
  if (r?.tags.includes('glacier') || r && r.top >= 3000) out.push({ id: 'auto-glacier', name: 'Category 4 sunglasses', why: 'Strong light on glaciers and up high.' })
  if (plan.conds.has('spring') || (r && r.top >= 2500)) out.push({ id: 'auto-sun', name: 'Sunscreen and lip balm', why: 'Snow reflects the sun; stronger up high.' })
  if (plan.conds.has('cold')) out.push({ id: 'auto-warmers', name: 'Hand and toe warmers', why: 'For the coldest days.' })
  return out
}
