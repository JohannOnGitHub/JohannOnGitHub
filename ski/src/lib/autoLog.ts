// Ski days of past trips go into the ski log by themselves: one entry per ski day that
// isn't logged yet, with the trip's resort and kinds of skiing, and that day's temperature
// and new snow from the weather archive. Each date is logged once per trip, so a day you
// delete doesn't come back.
import { resortById } from '../data/resorts'
import { getState, live, newId, upsert } from './store'
import { tripDays } from './tripDays'
import type { SkiDay, Trip } from './types'

const today = () => new Date().toISOString().slice(0, 10)
let running = false

export async function autoLogTrips() {
  if (running) return
  running = true
  try {
    const now = today()
    for (const t of live(getState().trips)) {
      if (t.start >= now) continue
      const done = new Set(t.autoLogged ?? [])
      const logged = new Set(live(getState().days).map((d) => d.date))
      const due = tripDays(t).filter((d) => d.kind === 'ski' && d.date < now && !done.has(d.date))
      if (!due.length) continue
      const fresh = due.filter((d) => !logged.has(d.date)).map((d) => d.date)
      const weather = fresh.length ? await dailyWeather(t, fresh[0], fresh[fresh.length - 1]) : {}
      for (const date of fresh) {
        const w = weather[date]
        upsert('days', {
          id: newId('d'), updatedAt: 0, date, resortId: t.resortId, place: resortById(t.resortId)?.name ?? t.place,
          types: t.types.length ? t.types : ['piste'], snow: w && w.snow >= 5 ? 'powder' : 'packed', visibility: 'mixed',
          newSnow: w ? Math.round(w.snow) : null, temp: w ? Math.round(w.temp) : null, rating: null,
          highlight: '', notes: '', photos: [], fromTrip: t.id,
        } as SkiDay)
      }
      const cur = live(getState().trips).find((x) => x.id === t.id)
      if (cur) upsert('trips', { ...cur, autoLogged: [...new Set([...(cur.autoLogged ?? []), ...due.map((d) => d.date)])] } as Trip)
    }
  } finally {
    running = false
  }
}

/** Midday temperature (daily max) and snowfall at the resort, from Open-Meteo (free, no key). */
async function dailyWeather(t: Trip, from: string, to: string): Promise<Record<string, { temp: number; snow: number }>> {
  const r = resortById(t.resortId)
  if (!r?.lat || !r?.lon) return {}
  try {
    const q = `latitude=${r.lat}&longitude=${r.lon}&daily=temperature_2m_max,snowfall_sum&timezone=auto&start_date=${from}&end_date=${to}`
    const recent = (Date.now() - new Date(from).getTime()) / 864e5 < 80
    const res = await fetch(`https://${recent ? 'api' : 'archive-api'}.open-meteo.com/v1/${recent ? 'forecast' : 'archive'}?${q}`)
    if (!res.ok) return {}
    const j = await res.json() as { daily?: { time: string[]; temperature_2m_max: (number | null)[]; snowfall_sum: (number | null)[] } }
    const out: Record<string, { temp: number; snow: number }> = {}
    j.daily?.time.forEach((d, i) => {
      const temp = j.daily!.temperature_2m_max[i], snow = j.daily!.snowfall_sum[i]
      if (temp != null) out[d] = { temp, snow: snow ?? 0 }
    })
    return out
  } catch {
    return {}
  }
}
