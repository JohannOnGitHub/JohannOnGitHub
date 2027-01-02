// Tailoring: the first questions decide which sections are up front. Everything stays
// reachable from the More tab, where sections can be added to or removed from the tab bar.
import type { Interest, Profile, SkiType } from './types'

export const INTERESTS: Record<Interest, { title: string; text: string; ico: string }> = {
  trips: { title: 'Plan trips', text: 'Resorts, dates, the way there, forecast and packing list', ico: '✈' },
  log: { title: 'Log my ski days', text: 'Where, snow, highlights, photos; count your season', ico: '✎' },
  valley: { title: 'Level up my skills', text: 'Level up in piste, freeride, park and touring; unlock titles and gear for your skier', ico: '🏔' },
  feed: { title: 'Follow other skiers', text: 'A feed of days, skills, photos and videos; share yours and comment', ico: '💬' },
  gear: { title: 'Sort out gear and clothing', text: 'What you own, what’s missing, a shopping list with test picks', ico: '⛷' },
  care: { title: 'Look after my gear', text: 'Waxing, edges, boots and more, with a care log', ico: '🛠' },
  resorts: { title: 'Find resorts and snow', text: 'A hundred resorts, snow depth, distance from home', ico: '▲' },
}

/** Main tabs (besides Home) and the interests that switch each one on. */
export const MAIN_TABS = [
  { id: 'trips', label: 'Trips', ico: '✈', needs: ['trips'] as Interest[], text: 'Plan trips: dates, travel, forecast, packing' },
  { id: 'log', label: 'Log', ico: '✎', needs: ['log'] as Interest[], text: 'Your ski days, seasons and records' },
  { id: 'valley', label: 'Skills', ico: '★', needs: ['valley'] as Interest[], text: 'Level up your skiing, one step at a time' },
  { id: 'feed', label: 'Feed', ico: '❝', needs: ['feed'] as Interest[], text: 'What other skiers share, and your posts' },
  { id: 'kit', label: 'Kit', ico: '⛷', needs: ['gear', 'care'] as Interest[], text: 'Gear, clothing, shopping list and care guides' },
  { id: 'resorts', label: 'Resorts', ico: '▲', needs: ['resorts'] as Interest[], text: 'Resorts, snow depth and distance from home' },
]

export const tailored = (p?: Profile) => !!p?.interests
export const wants = (p: Profile | undefined, i: Interest) => !p?.interests || p.interests.includes(i)

/** The main tabs to show: chosen through the answers, plus added, minus removed. */
export const MAX_TABS = 5 // besides Home and More, so the bar still fits on a phone
export function visibleTabs(p?: Profile) {
  const on = MAIN_TABS.filter((t) => {
    if (p?.unpinned?.includes(t.id)) return false
    if (p?.pinned?.includes(t.id)) return true
    return t.needs.some((i) => wants(p, i))
  })
  // Too many: the ones you added yourself first, then in the usual order; the rest stay under More.
  if (on.length <= MAX_TABS) return on
  const keep = new Set([...on.filter((t) => p?.pinned?.includes(t.id)), ...on].slice(0, MAX_TABS).map((t) => t.id))
  return on.filter((t) => keep.has(t.id))
}

/** Gear list to open first, from the main kind of skiing. */
export const firstDiscipline = (styles: SkiType[] = []) => (styles[0] === 'park' ? 'park' : styles[0] === 'touring' ? 'touring' : 'allmountain') as 'park' | 'touring' | 'allmountain'
