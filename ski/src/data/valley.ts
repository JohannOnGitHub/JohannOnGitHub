// Valley of Achievements: ten milestones on each of four trails. Some tick themselves from
// the ski log (auto); the rest you mark yourself.
import { resortById } from './resorts'
import type { Profile, SkiDay, Trail, Valley } from '../lib/types'

export type Ach = { id: string; trail: Trail; title: string; how: string; auto?: (s: LogStats) => { done: boolean; progress?: string } }

export const TRAILS: Record<Trail, { name: string; color: string; blurb: string }> = {
  piste: { name: 'Piste', color: '#2a7fd4', blurb: 'Groomers, speed and technique.' },
  freeride: { name: 'Freeride', color: '#e0662f', blurb: 'Powder, steeps, trees and drops.' },
  freestyle: { name: 'Freestyle', color: '#8a4fd1', blurb: 'Park, jumps, rails and tricks.' },
  touring: { name: 'Touring', color: '#2f9d62', blurb: 'Earn your turns, climb your peaks.' },
}

export type LogStats = { days: number; season: number; places: number; countries: number; powder: number; park: number; freeride: number; touring: number; top: number }

const seasonOf = (d: string) => { const y = Number(d.slice(0, 4)); return Number(d.slice(5, 7)) >= 7 ? y : y - 1 }

export function logStats(days: SkiDay[], p?: Profile): LogStats {
  const bySeason = new Map<number, number>()
  for (const d of days) bySeason.set(seasonOf(d.date), (bySeason.get(seasonOf(d.date)) ?? 0) + 1)
  const n = (f: (d: SkiDay) => boolean) => days.filter(f).length
  return {
    days: days.length,
    season: Math.max(0, ...bySeason.values()),
    places: new Set(days.map((d) => d.resortId ?? d.place).filter(Boolean)).size,
    countries: new Set(days.map((d) => resortById(d.resortId)?.country ?? d.country).filter(Boolean)).size,
    powder: n((d) => d.snow === 'powder'),
    park: n((d) => d.types.includes('park')),
    freeride: n((d) => d.types.includes('freeride')),
    touring: n((d) => d.types.includes('touring')),
    top: Math.max(0, p?.maxSpeed?.kmh ?? 0, ...days.map((d) => d.maxSpeed ?? 0)),
  }
}

const count = (v: number, goal: number) => ({ done: v >= goal, progress: `${Math.min(v, goal)}/${goal}` })

export const ACHIEVEMENTS: Ach[] = [
  // Piste
  { id: 'p-first-tracks', trail: 'piste', title: 'First tracks', how: 'Be first down a freshly groomed piste when the lifts open.' },
  { id: 'p-carve', trail: 'piste', title: 'Pure carving', how: 'Leave two clean, thin lines in the snow through a whole run, no skidding.' },
  { id: 'p-black', trail: 'piste', title: 'Black run, in control', how: 'Ski the steepest marked run in a resort, rhythm and turns all the way down.' },
  { id: 'p-moguls', trail: 'piste', title: 'Mogul field', how: 'Ski a full mogul run without stopping.' },
  { id: 'p-longest', trail: 'piste', title: 'Top to bottom', how: 'Ski a resort’s longest run from the top lift to the valley in one go.' },
  { id: 'p-first-last', trail: 'piste', title: 'First lift to last lift', how: 'Ride the first lift up and the last lift of the day.' },
  { id: 'p-speed', trail: 'piste', title: '100 km/h', how: 'Hit 100 km/h on a tracker app, on a safe, empty piste.', auto: (s) => ({ done: s.top >= 100, progress: s.top ? `${Math.round(s.top)} km/h` : undefined }) },
  { id: 'p-season', trail: 'piste', title: '25 days in a season', how: 'Log 25 ski days in one season.', auto: (s) => count(s.season, 25) },
  { id: 'p-resorts', trail: 'piste', title: '10 resorts', how: 'Ski at 10 different resorts.', auto: (s) => count(s.places, 10) },
  { id: 'p-countries', trail: 'piste', title: 'Three countries', how: 'Ski in three different countries.', auto: (s) => count(s.countries, 3) },
  // Freeride
  { id: 'f-powder', trail: 'freeride', title: 'First powder day', how: 'A day of fresh, untracked snow.', auto: (s) => count(s.powder, 1) },
  { id: 'f-faceshot', trail: 'freeride', title: 'Face shot', how: 'Powder so deep it sprays over your face.' },
  { id: 'f-trees', trail: 'freeride', title: 'Tree run', how: 'Ski a full line through the trees.' },
  { id: 'f-course', trail: 'freeride', title: 'Avalanche course', how: 'Take an avalanche safety course and practise beacon searches.' },
  { id: 'f-cliff', trail: 'freeride', title: 'First cliff drop', how: 'Drop a cliff of 2 m or more and ride away clean.' },
  { id: 'f-couloir', trail: 'freeride', title: 'Couloir', how: 'Ski a narrow couloir between rock walls.' },
  { id: 'f-days', trail: 'freeride', title: '10 freeride days', how: 'Log 10 days of freeride.', auto: (s) => count(s.freeride, 10) },
  { id: 'f-powder10', trail: 'freeride', title: '10 powder days', how: 'Log 10 days with powder.', auto: (s) => count(s.powder, 10) },
  { id: 'f-cliff5', trail: 'freeride', title: '5 m cliff', how: 'Stomp a 5 m drop.' },
  { id: 'f-bigline', trail: 'freeride', title: 'Big line', how: 'Ski a big-mountain face of 500 m or more, top to bottom.' },
  // Freestyle
  { id: 's-park', trail: 'freestyle', title: 'First park day', how: 'Spend a day in the terrain park.', auto: (s) => count(s.park, 1) },
  { id: 's-grab', trail: 'freestyle', title: 'Hold a grab', how: 'Grab your skis on a jump and hold it, then land clean.' },
  { id: 's-switch', trail: 'freestyle', title: 'Ski switch', how: 'Ski a whole run backwards (switch), turns included.' },
  { id: 's-box', trail: 'freestyle', title: 'Box slide', how: 'Slide a box from start to end.' },
  { id: 's-butter', trail: 'freestyle', title: 'Butter 180', how: 'Spin a 180 on the snow on your tips or tails.' },
  { id: 's-360', trail: 'freestyle', title: '360', how: 'Spin a full 360 off a jump and ride away.' },
  { id: 's-rail', trail: 'freestyle', title: 'Rail', how: 'Slide a rail from start to end.' },
  { id: 's-backflip', trail: 'freestyle', title: 'Backflip', how: 'Land a backflip, ideally learned on an airbag or trampoline first.' },
  { id: 's-540', trail: 'freestyle', title: '540', how: 'Spin a 540 and land switch.' },
  { id: 's-bigline', trail: 'freestyle', title: 'Big kicker line', how: 'Ride the large jump line from the first kicker to the last.' },
  // Touring
  { id: 't-first', trail: 'touring', title: 'First tour', how: 'Skin up and ski down under your own power.', auto: (s) => count(s.touring, 1) },
  { id: 't-kick', trail: 'touring', title: 'Kick turns', how: 'Kick turn up a steep skin track without slipping back.' },
  { id: 't-500', trail: 'touring', title: '500 m vertical', how: 'Climb 500 m in a day on skins.' },
  { id: 't-transition', trail: 'touring', title: 'Fast transition', how: 'Skins off and ready to ski in under 3 minutes.' },
  { id: 't-dawn', trail: 'touring', title: 'Dawn patrol', how: 'Tour up before sunrise and ski down at first light.' },
  { id: 't-1000', trail: 'touring', title: '1 000 m vertical', how: 'Climb 1 000 m in a day.' },
  { id: 't-summit', trail: 'touring', title: 'Summit on skis', how: 'Reach a mountain summit on skis and ski from the top.' },
  { id: 't-days', trail: 'touring', title: '10 touring days', how: 'Log 10 days of touring.', auto: (s) => count(s.touring, 10) },
  { id: 't-hut', trail: 'touring', title: 'Hut to hut', how: 'A multi-day tour sleeping in mountain huts.' },
  { id: 't-glacier', trail: 'touring', title: 'Glacier tour', how: 'Tour on a glacier roped up, with a guide or after a crevasse rescue course.' },
]

export const EMPTY_VALLEY: Valley = { done: {}, custom: [], edits: {}, hidden: [] }
