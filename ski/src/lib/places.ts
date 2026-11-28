// Places you ski that aren't in the resort list become your own resorts. A typed name is
// matched against the resorts we know ("Les 2 Alps" is Les Deux Alpes), else looked up in
// OpenStreetMap's ski areas (Photon, free, made for search-as-you-type) for the official name
// and position. Duplicates you added under other spellings are merged.
import { getHome } from '../data/home'
import { RESORTS, type Resort } from '../data/resorts'
import { matchResort, sameness } from './canonical'
import { getState, live, newId, remove, upsert } from './store'
import type { CustomResort, Profile, SkiDay, Trip } from './types'

export type SkiArea = { name: string; lat: number; lon: number; country: string; region: string; town: string; official: boolean }

type PhotonFeature = { geometry: { coordinates: [number, number] }; properties: { name?: string; countrycode?: string; state?: string; county?: string; city?: string; osm_key?: string; osm_value?: string } }
async function photon(q: string, skiOnly: boolean): Promise<SkiArea[]> {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8${skiOnly ? '&osm_tag=landuse:winter_sports' : ''}`
  const r = await fetch(url)
  if (!r.ok) throw new Error('Map search is not available right now')
  const j = (await r.json()) as { features?: PhotonFeature[] }
  return (j.features ?? [])
    .filter((f) => f.properties.name && f.properties.countrycode)
    .map((f) => ({
      name: f.properties.name!, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], country: f.properties.countrycode!.toUpperCase(),
      region: f.properties.county ?? f.properties.state ?? '', town: f.properties.city && f.properties.city !== f.properties.name ? f.properties.city : '', official: skiOnly,
    }))
}

const cache = new Map<string, Promise<SkiArea[]>>()
/** Ski areas in OpenStreetMap matching what you typed, best first, one per name. */
export function findSkiAreas(q: string): Promise<SkiArea[]> {
  const k = q.trim().toLowerCase()
  let p = cache.get(k)
  if (!p) {
    p = photon(q, true)
      .then((list) => {
        const seen = new Set<string>()
        return list.filter((a) => {
          const id = `${a.name.toLowerCase()}|${a.country}`
          if (seen.has(id)) return false
          seen.add(id)
          return true
        })
      })
      .catch(() => [])
    cache.set(k, p)
  }
  return p
}

/** Best guess for where a name is: an OSM ski area that matches the name, else any place with it. */
async function bestArea(name: string): Promise<SkiArea | null> {
  const ski = (await findSkiAreas(name)).find((a) => sameness(name, a.name) >= 0.85)
  if (ski) return ski
  const any = await photon(name, false).catch(() => [] as SkiArea[])
  const home = getHome().country
  // Without a ski-area match, only trust a place in your home country or one that clearly has the name.
  return any.find((a) => sameness(name, a.name) >= 0.85 && a.country === home) ?? any.find((a) => sameness(name, a.name) >= 0.85) ?? null
}

/**
 * The resort for a name: one we already know under any spelling, else a new resort of yours.
 * Give `area` when the person picked an OpenStreetMap ski area: its official name is used.
 */
export function resortFor(typed: string, area?: SkiArea | null): { id: string; name: string; isNew: boolean } {
  const name = area?.name ?? typed.trim()
  const known = matchResort(name) ?? (area ? matchResort(typed) : undefined)
  if (known) return { id: known.id, name: known.name, isNew: false }
  const id = newId('custom')
  const rec: CustomResort = {
    id, updatedAt: 0, name, country: area?.country ?? getHome().country ?? 'SE', region: area ? [area.town, area.region].filter(Boolean).join(', ') : '',
    lat: area?.lat ?? null, lon: area?.lon ?? null, base: null, top: null, km: null, tags: [], web: '', notes: '',
  }
  upsert('resorts', rec)
  return { id, name, isNew: true }
}

/** Points every day, trip and home resort from one resort to another, and removes the old one. */
function mergeInto(from: string, to: Resort) {
  const s = getState()
  for (const d of live(s.days)) if (d.resortId === from) upsert('days', { ...d, resortId: to.id, place: to.name } as SkiDay)
  for (const t of live(s.trips)) if (t.resortId === from) upsert('trips', { ...t, resortId: to.id, place: to.name } as Trip)
  for (const p of live(s.profile)) if (p.favourites.includes(from)) upsert('profile', { ...p, favourites: [...new Set(p.favourites.map((x) => (x === from ? to.id : x)))] } as Profile)
  remove('resorts', from)
}

const looked = new Set<string>()
let running = false
/**
 * Keeps your places tidy; safe to run often:
 * - days logged at an "other place" get a resort,
 * - resorts you added that are already known under another spelling are merged into it,
 * - resorts you added get their official name and position from OpenStreetMap when there is one.
 */
export async function tidyPlaces() {
  if (running) return
  running = true
  try {
    for (const d of live(getState().days)) {
      if (d.resortId || !d.place.trim()) continue
      const r = resortFor(d.place)
      upsert('days', { ...d, resortId: r.id, place: r.name } as SkiDay)
    }
    const mine = () => live(getState().resorts)
    // Merge duplicates: into a built-in resort, or into the oldest of your resorts with that name.
    for (const c of mine()) {
      const builtIn = RESORTS.filter((r) => !r.custom)
      const other = matchResort(c.name, c.id, builtIn) ?? matchResort(c.name, c.id, RESORTS.filter((r) => r.custom && r.id < c.id))
      if (other) mergeInto(c.id, other)
    }
    // Official names and positions, once per resort per visit.
    for (const c of mine()) {
      if (c.lat != null || looked.has(c.id)) continue
      looked.add(c.id)
      const a = await bestArea(c.name)
      if (!a) continue
      const now = mine().find((x) => x.id === c.id)
      if (!now || now.lat != null) continue
      const name = a.official ? a.name : now.name
      upsert('resorts', { ...now, name, lat: a.lat, lon: a.lon, country: a.country, region: now.region || [a.town, a.region].filter(Boolean).join(', ') })
      if (name !== now.name) {
        for (const d of live(getState().days)) if (d.resortId === c.id) upsert('days', { ...d, place: name } as SkiDay)
        const dup = matchResort(name, c.id, RESORTS.filter((r) => !r.custom || r.id < c.id))
        if (dup) mergeInto(c.id, dup)
      }
    }
  } finally {
    running = false
  }
}
