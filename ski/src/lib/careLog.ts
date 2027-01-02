// Care log: what was done to each piece of gear, and what's due next, counted in ski days
// logged since (waxing every ~4 ski days, edges every ~8, a shop check every season).
import type { CareEntry, CareKind, GearItem, GearList, SkiDay } from './types'

export const CARE_KIND: Record<CareKind, string> = {
  wax: 'Waxed', edges: 'Edges sharpened', base: 'Base repaired', tune: 'Shop tune', bindings: 'Bindings checked', dry: 'Dried and stored', other: 'Other',
}
const TOOL = /\b(wax|waxing|edge|tuner|tuning|scraper|sickel|iron|brush|stone|file|p-?tex|trestles?|vise|rubber bands?|glue renewer|repair gun|trimming blade|boot dryer|down wash|technical wash|proofer)\b/i
/** The list an item belongs to. Care tools saved under "For every kind" (before Care had its own
 * list) are recognised by name, so nobody's data has to change. */
export const listOf = (g: Pick<GearItem, 'discipline' | 'slot'>): GearList => (g.discipline === 'shared' && TOOL.test(g.slot) ? 'care' : g.discipline)

/** Ski days after which each kind of care is due again. */
const EVERY: Partial<Record<CareKind, number>> = { wax: 4, edges: 8 }

const seasonStart = (d: string) => {
  const y = Number(d.slice(0, 4))
  return Number(d.slice(5, 7)) >= 7 ? `${y}-07-01` : `${y - 1}-07-01`
}

export const skiDaysSince = (date: string, days: SkiDay[]) => days.filter((d) => d.date > date).length
const isSkis = (g: GearItem) => /\bskis\b/i.test(g.slot) && !/bag|crampon|strap|rack/i.test(g.slot) && (g.status === 'have' || g.status === 'upgrade')

export function lastOf(care: CareEntry[] | undefined, kind: CareKind) {
  return [...(care ?? [])].filter((c) => c.kind === kind || (c.kind === 'tune' && (kind === 'wax' || kind === 'edges'))).sort((a, b) => b.date.localeCompare(a.date))[0]
}

/** One line per item with a care log (and per pair of skis you own). */
export function careDue(gear: GearItem[], days: SkiDay[], today = new Date().toISOString().slice(0, 10)) {
  const out: { id: string; name: string; text: string; due: boolean }[] = []
  for (const g of gear) {
    if (!g.care?.length && !isSkis(g)) continue
    const name = g.model ? `${g.slot} · ${g.model}` : g.slot
    if (!g.care?.length) {
      out.push({ id: g.id, name, text: 'No care logged yet. Log your next wax to start tracking.', due: false })
      continue
    }
    const bits: string[] = []
    let due = false
    for (const kind of ['wax', 'edges'] as CareKind[]) {
      const last = lastOf(g.care, kind)
      if (!last) continue
      const n = skiDaysSince(last.date, days)
      const every = EVERY[kind]!
      if (n >= every) due = true
      bits.push(`${CARE_KIND[kind].toLowerCase()} ${n === 0 ? 'no ski days ago' : `${n} ski ${n === 1 ? 'day' : 'days'} ago`}${n >= every ? ' (due)' : ''}`)
    }
    const shop = lastOf(g.care, 'bindings')
    if (isSkis(g) && (!shop || shop.date < seasonStart(today))) { bits.push('bindings not checked this season'); due = true }
    if (!bits.length) {
      const latest = [...g.care].sort((a, b) => b.date.localeCompare(a.date))[0]
      bits.push(`${CARE_KIND[latest.kind].toLowerCase()} ${latest.date}`)
    }
    out.push({ id: g.id, name, text: bits.join(' · ').replace(/^./, (c) => c.toUpperCase()), due })
  }
  return out.sort((a, b) => Number(b.due) - Number(a.due))
}
