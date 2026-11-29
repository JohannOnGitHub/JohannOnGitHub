// Is a resort open today, and if not, when does it open? Planned dates for this season where
// we have them, otherwise the resort's usual season ("Late Nov – late Apr") applied to today.
import type { Resort } from '../data/resorts'

/** Planned season dates announced by the resort (they still depend on snow). */
export const PLANNED: Record<string, [string, string]> = {
  vars: ['2026-12-05', '2027-04-11'],
  alpedhuez: ['2026-12-05', '2027-04-25'],
}

const MONTHS: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 }
const DAY: Record<string, number> = { early: 5, mid: 15, late: 25 }

function point(text: string, end: boolean): { m: number; d: number } | null {
  const t = text.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/midsummer/, 'late jun')
  const m = /(early|mid|late)?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/.exec(t)
  if (!m) return null
  const month = MONTHS[m[2]]
  const d = m[1] ? DAY[m[1]] : end ? new Date(Date.UTC(2001, month + 1, 0)).getUTCDate() : 1
  return { m: month, d }
}

/** The usual season as two points in the year, or null when the text can't be read. */
export function parseSeason(season: string) {
  const [a, b] = season.split(/[–-]/)
  if (!a || !b) return null
  const s = point(a, false), e = point(b, true)
  return s && e ? { s, e } : null
}

const iso = (y: number, p: { m: number; d: number }) => new Date(Date.UTC(y, p.m, p.d)).toISOString().slice(0, 10)

export type SeasonStatus = { open: boolean; opens: string; closes: string; planned: boolean; label: string }

export function seasonStatus(r: Resort, today = new Date().toISOString().slice(0, 10)): SeasonStatus | null {
  const fmt = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  const planned = PLANNED[r.id]
  let ranges: [string, string][] = []
  if (planned) ranges = [planned]
  else {
    if (/^all year/i.test(r.season)) return { open: true, opens: '', closes: '', planned: false, label: 'Open all year (glacier)' }
    const p = parseSeason(r.season)
    if (!p) return null
    const y = Number(today.slice(0, 4))
    const wraps = p.e.m < p.s.m || (p.e.m === p.s.m && p.e.d < p.s.d)
    for (const sy of [y - 1, y, y + 1]) ranges.push([iso(sy, p.s), iso(wraps ? sy + 1 : sy, p.e)])
  }
  const now = ranges.find(([o, c]) => o <= today && today <= c)
  if (now) return { open: true, opens: now[0], closes: now[1], planned: !!planned, label: planned ? `Open · until ${fmt(now[1])} (planned)` : `Usually open now · until about ${fmt(now[1])}` }
  const next = ranges.filter(([o]) => o > today).sort()[0]
  if (!next) return null
  return { open: false, opens: next[0], closes: next[1], planned: !!planned, label: planned ? `Opens ${fmt(next[0])} (planned)` : `Usually opens about ${fmt(next[0])}` }
}

/** OpenSkiMap shows every lift and piste from OpenStreetMap, for any resort with a position. */
export const liftMapUrl = (r: Resort) => (isFinite(r.lat) && isFinite(r.lon) ? `https://openskimap.org/#13/${r.lat.toFixed(4)}/${r.lon.toFixed(4)}` : null)
export const webcamUrl = (r: Resort) => `https://www.google.com/search?q=${encodeURIComponent(`${r.name} webcam live`)}`

/** Today's lift report: no free feed covers European resorts, so this searches for the live page. */
export const liftStatusUrl = (r: Resort) => `https://www.google.com/search?q=${encodeURIComponent(`${r.name} lifts open today`)}`
