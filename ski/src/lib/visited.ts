// Where you've skied: every resort or place in your log, plus the resorts of trips that are
// over, grouped by country.
import { resortById } from '../data/resorts'
import { getHome } from '../data/home'
import { tripDays } from './tripDays'
import type { SkiDay, Trip } from './types'

/** Countries with skiing, for the "other place" picker. */
export const SKI_COUNTRIES = ['SE', 'NO', 'FI', 'FR', 'CH', 'AT', 'IT', 'DE', 'ES', 'AD', 'SI', 'PL', 'CZ', 'SK', 'BG', 'RO', 'GB', 'IS', 'GE', 'TR', 'US', 'CA', 'JP', 'CL', 'AR', 'NZ', 'AU']
const names = typeof Intl !== 'undefined' && 'DisplayNames' in Intl ? new Intl.DisplayNames(['en'], { type: 'region' }) : null
export const countryName = (c: string) => names?.of(c) ?? c
export const flagOf = (c: string) => (/^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map((ch) => 0x1f1a5 + ch.charCodeAt(0))) : '')

export type Visit = { key: string; name: string; country: string; days: number; resortId: string | null }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

export function visited(days: SkiDay[], trips: Trip[], today = new Date().toISOString().slice(0, 10)) {
  const map = new Map<string, Visit>()
  const seen = new Set<string>() // resort+date already counted, so a logged trip day isn't counted twice
  const add = (resortId: string | null, place: string, country: string | undefined, date: string) => {
    const r = resortById(resortId)
    const key = r ? r.id : `p:${norm(place)}`
    if (!r && !norm(place)) return
    if (seen.has(`${key}|${date}`)) return
    seen.add(`${key}|${date}`)
    const v = map.get(key) ?? { key, name: r?.name ?? place.trim(), country: r?.country ?? country ?? '', days: 0, resortId: r?.id ?? null }
    if (!v.country && country) v.country = country
    v.days++
    map.set(key, v)
  }
  for (const d of days) add(d.resortId, d.place, d.country, d.date)
  for (const t of trips) {
    if (t.end >= today || !t.resortId) continue
    for (const d of tripDays(t)) if (d.kind === 'ski') add(t.resortId, t.place, undefined, d.date)
  }
  const resorts = [...map.values()].sort((a, b) => b.days - a.days || a.name.localeCompare(b.name))
  const byCountry = new Map<string, Visit[]>()
  for (const v of resorts) {
    const c = v.country || '?'
    byCountry.set(c, [...(byCountry.get(c) ?? []), v])
  }
  const countries = [...byCountry.entries()].filter(([c]) => c !== '?').map(([code, list]) => ({ code, resorts: list })).sort((a, b) => b.resorts.length - a.resorts.length)
  return { resorts, countries, unknown: byCountry.get('?') ?? [] }
}

export const defaultCountry = () => getHome().country || 'SE'
