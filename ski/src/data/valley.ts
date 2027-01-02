// Masteries: five of them (piste, freeride, freestyle, touring, gear care), each with five levels.
// Three kinds of achievement:
//   fixed     a set difficulty ("ski a couloir")
//   measured  your result decides the difficulty ("top speed", "La Sarenne in 25 min")
//   tricks    built from move + grab + switch + where; see trickScore
// Ids are saved in people's data: never rename one. The bands and times are our own estimates.
import { LINES, type Step } from './lines'
import { resortById } from './resorts'
import type { GearItem, Level, Profile, SkiDay, Spot, Trail, Trick, Valley, ValleyDone } from '../lib/types'

export const LEVELS: Level[] = [1, 2, 3, 4, 5]
export const LEVEL_NAMES: Record<Level, string> = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced', 4: 'Expert', 5: 'Legend' }
export const DIFFICULTY: Record<Level, string> = { 1: 'Easy', 2: 'Moderate', 3: 'Hard', 4: 'Expert', 5: 'Extreme' }

export const TRAILS: Record<Trail, { name: string; color: string; blurb: string }> = {
  piste: { name: 'Piste', color: '#2a7fd4', blurb: 'Carving, slalom, speed and legendary runs.' },
  freeride: { name: 'Freeride', color: '#e0662f', blurb: 'Powder, steeps, drops, legendary runs and avalanche skills.' },
  freestyle: { name: 'Freestyle', color: '#8a4fd1', blurb: 'Tricks, jumps, rails and butters.' },
  touring: { name: 'Touring', color: '#2f9d62', blurb: 'Climbs, summits, huts and mountain skills.' },
  care: { name: 'Gear care', color: '#a8741a', blurb: 'Wax, edges, repairs and bindings.' },
}
export const TRAIL_IDS = Object.keys(TRAILS) as Trail[]
/** Which ski days belong to a mastery, by the kind of skiing logged. */
export const TRAIL_TYPE = { piste: 'piste', freeride: 'freeride', freestyle: 'park', touring: 'touring', care: null } as const

/** Measured achievements: `bands` are the results where easy, moderate… extreme start. */
export type Measure = { label: string; unit: string; bands: number[]; lower?: boolean; min?: Level; legacy?: number; auto?: (s: LogStats) => number }
/** `auto` (here and above) only shows what your log says. Nothing is ever marked as done for you. */
/** `exp` marks experience (days, places, courses): it gives points but doesn't prove a level. */
export type Ach = { id: string; trail: Trail; level?: Level; title: string; how: string; exp?: boolean; old?: boolean; auto?: (s: LogStats) => string; measure?: Measure; trick?: Trick }

export type LogStats = { days: number; season: number; places: number; countries: number; powder: number; park: number; freeride: number; touring: number; top: number; waxed: number; care: number }

const seasonOf = (d: string) => { const y = Number(d.slice(0, 4)); return Number(d.slice(5, 7)) >= 7 ? y : y - 1 }

export function logStats(days: SkiDay[], p?: Profile, gear: GearItem[] = []): LogStats {
  const bySeason = new Map<number, number>()
  for (const d of days) bySeason.set(seasonOf(d.date), (bySeason.get(seasonOf(d.date)) ?? 0) + 1)
  const n = (f: (d: SkiDay) => boolean) => days.filter(f).length
  const care = gear.flatMap((g) => g.care ?? [])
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
    waxed: care.filter((c) => c.kind === 'wax').length,
    care: care.length,
  }
}

const count = (v: number, goal: number) => `${Math.min(v, goal)}/${goal}`

/** Legendary European runs: skiing one counts; add a time and your average speed decides the rest.
 * [id, name, resort, country, difficulty just to ski it, length in km if you can time it] */
const RUNS: [string, string, string, string, Level, number?][] = [
  ['sarenne', 'La Sarenne', 'Alpe d’Huez', 'France', 2, 16],
  ['tunnel', 'Le Tunnel', 'Alpe d’Huez', 'France', 4],
  ['chavanette', 'Swiss Wall (Chavanette)', 'Avoriaz', 'France and Switzerland', 4],
  ['bellevarde', 'Face de Bellevarde', 'Val d’Isère', 'France', 3, 3],
  ['grandcouloir', 'Grand Couloir', 'Courchevel', 'France', 4],
  ['harakiri', 'Harakiri', 'Mayrhofen', 'Austria', 4],
  ['streif', 'Streif', 'Kitzbühel', 'Austria', 4, 3.3],
  ['gamsleiten', 'Gamsleiten 2', 'Obertauern', 'Austria', 4],
  ['langerzug', 'Langer Zug', 'Lech', 'Austria', 4],
  ['lauberhorn', 'Lauberhorn', 'Wengen', 'Switzerland', 2, 4.5],
  ['blackwall', 'Black Wall', 'Glacier 3000', 'Switzerland', 5],
  ['saslong', 'Saslong', 'Val Gardena', 'Italy', 3, 3.5],
  ['stelvio', 'Stelvio', 'Bormio', 'Italy', 3],
  ['granrisa', 'Gran Risa', 'Alta Badia', 'Italy', 3],
  ['kandahar', 'Kandahar', 'Garmisch-Partenkirchen', 'Germany', 3],
  ['vaggen', 'Väggen', 'Hundfjället', 'Sweden', 3],
]
const RUN_KMH = [1, 20, 30, 42, 55] // average speed, stops included, where each difficulty starts
const runAch = ([id, name, resort, country, level, km]: (typeof RUNS)[number]): Ach => ({
  id: `p-run-${id}`, trail: 'piste', level, title: name,
  how: `${resort}, ${country}. Ski it top to bottom.${km ? ` ${km} km: add your time if you like, stops included. Time it only on a quiet piste.` : ''}`,
  measure: km ? { label: 'Time, if you timed it', unit: 'min', lower: true, min: level, bands: RUN_KMH.map((v) => Math.round((km / v) * 600) / 10) } : undefined,
})

/** Legendary European freeride runs: ski one top to bottom. No timing off-piste.
 * [id, name, resort, country, difficulty, what to know] */
const OFF = 'Off-piste: avalanche kit, the day’s bulletin, and a guide unless you know it well.'
const GLACIER = 'Glacier with crevasses: go with a mountain guide.'
const FREERIDE_RUNS: [string, string, string, string, Level, string][] = [
  ['valleeblanche', 'Vallée Blanche', 'Chamonix, from the Aiguille du Midi', 'France', 2, `About 20 km down the Mer de Glace. The ridge walk at the top is exposed. ${GLACIER}`],
  ['vallons', 'Vallons de la Meije', 'La Grave', 'France', 3, `2,000 m of unpatrolled high mountain from the top lift, no pistes. ${OFF}`],
  ['charvet', 'Tour du Charvet', 'Val d’Isère', 'France', 3, `A big off-piste classic off the Fornet side. ${OFF}`],
  ['pasdechevre', 'Pas de Chèvre', 'Chamonix, Grands Montets', 'France', 4, `Steep couloirs onto the Mer de Glace. ${GLACIER}`],
  ['cosmiques', 'Cosmiques Couloir', 'Chamonix, Aiguille du Midi', 'France', 5, `Around 45° with a rappel at the top. For expert ski mountaineers, or with a guide.`],
  ['arbi', 'Vallon d’Arbi', 'Verbier', 'Switzerland', 3, `Open bowls and trees down to La Tzoumaz. ${OFF}`],
  ['becdesrosses', 'Bec des Rosses', 'Verbier', 'Switzerland', 5, `The Xtreme Verbier contest face: cliffs, chutes and no room for a fall. ${OFF}`],
  ['laub', 'Laub', 'Engelberg', 'Switzerland', 3, `One huge open face, about 1,000 m straight down. ${OFF}`],
  ['gemsstock', 'Gemsstock', 'Andermatt', 'Switzerland', 4, `Steep, long north-facing lines off the top station. ${OFF}`],
  ['schindlerkar', 'Schindlerkar', 'St Anton', 'Austria', 3, `A marked ski route: not groomed or patrolled, often big moguls or powder.`],
  ['valluga', 'Valluga North', 'St Anton', 'Austria', 5, `Skis are only allowed up the top Valluga lift with a licensed guide. ${OFF}`],
  ['wildseeloder', 'Wildseeloder', 'Fieberbrunn', 'Austria', 4, `The Freeride World Tour face. ${OFF}`],
]
const freerideRunAch = ([id, name, resort, country, level, note]: (typeof FREERIDE_RUNS)[number]): Ach => ({
  id: `f-run-${id}`, trail: 'freeride', level, title: name, how: `${resort}, ${country}. Ski it top to bottom. ${note}`,
})

export const ACHIEVEMENTS: Ach[] = [
  ...RUNS.map(runAch),
  ...FREERIDE_RUNS.map(freerideRunAch),
  // Piste: measured
  { id: 'p-speed', trail: 'piste', exp: true, title: 'Top speed', how: 'Your highest speed on a tracker app. Only on an empty, open piste with a clear view.', measure: { label: 'Top speed', unit: 'km/h', bands: [30, 50, 70, 90, 110], legacy: 100, auto: (s) => s.top } },
  { id: 'p-vertical', trail: 'piste', exp: true, title: 'Most vertical in a day', how: 'Metres skied downhill in one day, using the lifts.', measure: { label: 'Vertical', unit: 'm', bands: [2000, 5000, 8000, 12000, 18000] } },
  { id: 'p-gates', trail: 'piste', title: 'Gates: gap to the best time', how: 'Ski a timed slalom or giant slalom course. How far behind the best time of the day were you, in percent?', measure: { label: 'Behind the best', unit: '%', bands: [100, 50, 30, 15, 6], lower: true } },
  { id: 'p-fis', trail: 'piste', title: 'FIS points', how: 'Your best FIS points in any discipline. Lower is better.', measure: { label: 'FIS points', unit: 'points', bands: [999, 300, 150, 70, 25], lower: true, min: 3 } },
  // Piste: technique
  { id: 'p-stop', trail: 'piste', level: 1, title: 'Hockey stop', how: 'Stop fast with your skis sideways, on both sides.' },
  { id: 'p-blue', trail: 'piste', level: 1, title: 'Blue run, no stops', how: 'Ski a whole blue run with linked turns, without stopping.' },
  { id: 'p-drag', trail: 'piste', level: 1, title: 'T-bar or drag lift', how: 'Ride a drag lift to the top without falling off.' },
  { id: 'p-carve1', trail: 'piste', level: 1, title: 'First carved turns', how: 'Roll the skis on edge and leave two thin lines for a few turns.' },
  { id: 'p-red', trail: 'piste', level: 2, title: 'Red run, no stops', how: 'Ski a whole red run in control, without stopping.' },
  { id: 'p-short', trail: 'piste', level: 2, title: 'Short turns', how: 'Link quick, rhythmic short turns down a whole piste.' },
  { id: 'p-carveblue', trail: 'piste', level: 2, title: 'Carve a blue', how: 'Carve a whole blue run without skidding.' },
  { id: 'p-flat', trail: 'piste', level: 2, title: 'Flat light', how: 'Ski a full run in flat light or fog, in control.' },
  { id: 'p-carve', trail: 'piste', level: 3, title: 'Pure carving', how: 'Carve a whole red run: two clean, thin lines, no skidding.' },
  { id: 'p-black', trail: 'piste', level: 3, title: 'Black run, in control', how: 'Ski the steepest marked run in a resort, rhythm and turns all the way down.' },
  { id: 'p-oneski', trail: 'piste', level: 3, title: 'One-ski run', how: 'Ski a gentle run on one ski, then again on the other.' },
  { id: 'p-moguls', trail: 'piste', level: 4, title: 'Mogul field', how: 'Ski a full mogul run without stopping.' },
  { id: 'p-hip', trail: 'piste', level: 4, title: 'Hip to snow', how: 'Carve so deep that your hip or inside hand brushes the snow.' },
  { id: 'p-ice', trail: 'piste', level: 4, title: 'Hold an edge on ice', how: 'Link clean turns down a hard, icy piste without the skis washing out.' },
  { id: 'p-carveblack', trail: 'piste', level: 5, title: 'Carve a black', how: 'Carve a steep black run top to bottom without skidding.' },
  { id: 'p-blackmogul', trail: 'piste', level: 5, title: 'Steep moguls, fall line', how: 'Ski a black mogul run straight down the fall line without stopping.' },
  // Piste: racing
  { id: 'p-gate', trail: 'piste', level: 2, title: 'First gates', how: 'Ski a slalom or giant slalom course to the finish.' },
  { id: 'p-race', trail: 'piste', level: 3, title: 'Enter a race', how: 'Finish a ski race with a start number on.' },
  { id: 'p-podium', trail: 'piste', level: 4, title: 'On the podium', how: 'Finish in the top three of an open race in your age group.' },
  { id: 'p-national', trail: 'piste', level: 5, title: 'National level', how: 'Race at a national championship.' },
  // Piste: days and places
  { id: 'p-first-tracks', trail: 'piste', level: 1, title: 'First tracks', how: 'Be first down a freshly groomed piste when the lifts open.', exp: true },
  { id: 'p-first-last', trail: 'piste', level: 1, title: 'First lift to last lift', how: 'Ride the first lift up and the last lift of the day.', exp: true },
  { id: 'p-night', trail: 'piste', level: 1, title: 'Night skiing', how: 'Ski a floodlit piste after dark.', exp: true },
  { id: 'p-longest', trail: 'piste', level: 2, title: 'Top to bottom', how: 'Ski a resort’s longest run from the top lift to the valley in one go.' },
  { id: 'p-days5', trail: 'piste', level: 1, title: '5 ski days', how: 'Log 5 ski days.', exp: true, auto: (s) => count(s.days, 5) },
  { id: 'p-season10', trail: 'piste', level: 2, title: '10 days in a season', how: 'Log 10 ski days in one season.', exp: true, auto: (s) => count(s.season, 10) },
  { id: 'p-season', trail: 'piste', level: 3, title: '25 days in a season', how: 'Log 25 ski days in one season.', exp: true, auto: (s) => count(s.season, 25) },
  { id: 'p-season50', trail: 'piste', level: 4, title: '50 days in a season', how: 'Log 50 ski days in one season.', exp: true, auto: (s) => count(s.season, 50) },
  { id: 'p-season100', trail: 'piste', level: 5, title: '100 days in a season', how: 'Log 100 ski days in one season.', exp: true, auto: (s) => count(s.season, 100) },
  { id: 'p-resorts', trail: 'piste', level: 3, title: '10 resorts', how: 'Ski at 10 different resorts.', exp: true, auto: (s) => count(s.places, 10) },
  { id: 'p-resorts25', trail: 'piste', level: 4, title: '25 resorts', how: 'Ski at 25 different resorts.', exp: true, auto: (s) => count(s.places, 25) },
  { id: 'p-countries', trail: 'piste', level: 2, title: 'Three countries', how: 'Ski in three different countries.', exp: true, auto: (s) => count(s.countries, 3) },
  { id: 'p-countries6', trail: 'piste', level: 3, title: 'Six countries', how: 'Ski in six different countries.', exp: true, auto: (s) => count(s.countries, 6) },
  // Freeride: measured
  { id: 'f-drop', trail: 'freeride', title: 'Biggest drop', how: 'The highest drop you landed and skied away from. Check the landing first.', measure: { label: 'Height', unit: 'm', bands: [0.5, 1.5, 3, 6, 10] } },
  { id: 'f-slope', trail: 'freeride', title: 'Steepest slope', how: 'The steepest slope you linked turns down, in safe conditions.', measure: { label: 'Steepness', unit: '°', bands: [25, 30, 38, 45, 50] } },
  { id: 'f-line', trail: 'freeride', title: 'Longest off-piste line', how: 'Vertical metres of off-piste skiing in one run.', measure: { label: 'Vertical', unit: 'm', bands: [100, 300, 600, 1000, 1500] } },
  { id: 'f-search', trail: 'freeride', title: 'Transceiver search', how: 'Your best time to find one buried transceiver in practice, from the start signal.', measure: { label: 'Time', unit: 'min', bands: [10, 6, 4, 2.5, 1.5], lower: true } },
  // Freeride: skiing
  { id: 'f-side', trail: 'freeride', level: 1, title: 'Beside the piste', how: 'Ski the soft snow just beside a marked run, and link your turns.' },
  { id: 'f-slush', trail: 'freeride', level: 1, title: 'Spring corn', how: 'Ski soft spring corn snow off the side of the piste.' },
  { id: 'f-crud', trail: 'freeride', level: 2, title: 'Crud and chop', how: 'Ski a full run of cut-up snow without losing your rhythm.' },
  { id: 'f-trees', trail: 'freeride', level: 2, title: 'Tree run', how: 'Ski a full line through the trees.' },
  { id: 'f-faceshot', trail: 'freeride', level: 2, title: 'Face shot', how: 'Powder so deep it sprays over your face.' },
  { id: 'f-hike', trail: 'freeride', level: 3, title: 'Hike for it', how: 'Carry your skis up to a line the lifts don’t reach.' },
  { id: 'f-couloir', trail: 'freeride', level: 3, title: 'Couloir', how: 'Ski a narrow couloir between rock walls.' },
  { id: 'f-trees2', trail: 'freeride', level: 3, title: 'Steep trees', how: 'Ski a steep, tight tree run without stopping.' },
  { id: 'f-pillow', trail: 'freeride', level: 3, title: 'Pillow line', how: 'Bounce down a line of snow-covered rocks.' },
  { id: 'f-steepcouloir', trail: 'freeride', level: 4, title: 'Steep couloir', how: 'Ski a couloir of 45° or more.' },
  { id: 'f-bigline', trail: 'freeride', level: 4, title: 'Big line', how: 'Ski a big-mountain face of 500 m or more, top to bottom.' },
  { id: 'f-double', trail: 'freeride', level: 4, title: 'Double drop', how: 'Link two drops in one line.' },
  { id: 'f-spine', trail: 'freeride', level: 5, title: 'Spine line', how: 'Ski a spine from top to bottom, managing your own sluff.' },
  { id: 'f-nostop', trail: 'freeride', level: 5, title: 'Big face, no stops', how: 'Ski a steep 500 m face fast and fluid, with drops and without stopping.' },
  { id: 'f-cliff', trail: 'freeride', level: 2, title: 'First cliff drop', how: 'Drop a cliff of 2 m or more and ride away clean.', old: true },
  { id: 'f-cliff5', trail: 'freeride', level: 3, title: '5 m cliff', how: 'Stomp a 5 m drop.', old: true },
  // Freeride: snow and safety knowledge
  { id: 'f-kit', trail: 'freeride', level: 1, title: 'Transceiver, shovel, probe', how: 'Own an avalanche kit, and carry it every time you leave the piste.', exp: true },
  { id: 'f-bulletin', trail: 'freeride', level: 1, title: 'Read the bulletin', how: 'Read the avalanche bulletin before you go, and explain it to your group.', exp: true },
  { id: 'f-guide', trail: 'freeride', level: 2, title: 'Day with a guide', how: 'Ski off-piste for a day with a mountain guide.', exp: true },
  { id: 'f-course', trail: 'freeride', level: 2, title: 'Avalanche course', how: 'Take an avalanche safety course and practise searches.', exp: true },
  { id: 'f-firstaid', trail: 'freeride', level: 2, title: 'Mountain first aid', how: 'Take a first aid course for the mountains.', exp: true },
  { id: 'f-course2', trail: 'freeride', level: 3, title: 'Advanced avalanche course', how: 'Take a multi-day course: terrain choice, snowpack and rescue.', exp: true },
  { id: 'f-pit', trail: 'freeride', level: 3, title: 'Snow pit', how: 'Dig a snow pit, do a stability test and explain what you see.', exp: true },
  { id: 'f-multi', trail: 'freeride', level: 4, title: 'Multiple burial', how: 'Find two or more buried transceivers in a practice, and lead the rescue.', exp: true },
  // Freeride: days and contests
  { id: 'f-powder', trail: 'freeride', level: 1, title: 'First powder day', how: 'A day of fresh, untracked snow.', exp: true, auto: (s) => count(s.powder, 1) },
  { id: 'f-days', trail: 'freeride', level: 2, title: '10 freeride days', how: 'Log 10 days of freeride.', exp: true, auto: (s) => count(s.freeride, 10) },
  { id: 'f-powder10', trail: 'freeride', level: 3, title: '10 powder days', how: 'Log 10 days with powder.', exp: true, auto: (s) => count(s.powder, 10) },
  { id: 'f-days30', trail: 'freeride', level: 4, title: '30 freeride days', how: 'Log 30 days of freeride.', exp: true, auto: (s) => count(s.freeride, 30) },
  { id: 'f-days100', trail: 'freeride', level: 5, title: '100 freeride days', how: 'Log 100 days of freeride.', exp: true, auto: (s) => count(s.freeride, 100) },
  { id: 'f-comp', trail: 'freeride', level: 4, title: 'Freeride contest', how: 'Compete in a freeride contest and finish your run.' },
  { id: 'f-podium', trail: 'freeride', level: 5, title: 'Freeride podium', how: 'Finish in the top three of a freeride contest.' },
  // Freestyle: basics, rails and butters (jump tricks are built in the trick log)
  { id: 's-ollie', trail: 'freestyle', level: 1, title: 'Ollie or nollie', how: 'Pop off your tails or tips on flat snow.' },
  { id: 's-press', trail: 'freestyle', level: 1, title: 'Nose or tail press', how: 'Hold a press on your tips or tails while sliding.' },
  { id: 's-box', trail: 'freestyle', level: 1, title: 'Box slide', how: 'Slide a box from start to end.' },
  { id: 's-switch', trail: 'freestyle', level: 2, title: 'Ski switch', how: 'Ski a whole run backwards (switch), turns included.' },
  { id: 's-rail', trail: 'freestyle', level: 2, title: 'Rail', how: 'Slide a rail from start to end.' },
  { id: 's-switchrail', trail: 'freestyle', level: 3, title: 'Switch on a rail', how: 'Get on a rail switch and slide to the end.' },
  { id: 's-downrail', trail: 'freestyle', level: 3, title: 'Down rail', how: 'Slide a down rail from start to end.' },
  { id: 's-kink', trail: 'freestyle', level: 4, title: 'Kinked rail', how: 'Slide a rail with a kink from start to end.' },
  { id: 's-270on', trail: 'freestyle', level: 4, title: '270 on', how: 'Spin 270 onto a rail and slide out.' },
  { id: 's-270off', trail: 'freestyle', level: 3, title: '270 off', how: 'Slide a rail and spin 270 off it.' },
  { id: 's-swap', trail: 'freestyle', level: 4, title: 'Front swap', how: 'Spin 180 on the rail and keep sliding.' },
  { id: 's-gap', trail: 'freestyle', level: 4, title: 'Gap to rail', how: 'Jump a gap onto a rail and slide out.' },
  { id: 's-450', trail: 'freestyle', level: 5, title: '450 on or off', how: 'Spin 450 onto or off a rail.' },
  { id: 's-street', trail: 'freestyle', level: 5, title: 'Urban rail', how: 'Slide a street rail, with permission and spotters.' },
  // Freestyle: lines and contests
  { id: 's-lap', trail: 'freestyle', level: 2, title: 'Clean park lap', how: 'Link three features in a row without a mistake.' },
  { id: 's-both', trail: 'freestyle', level: 3, title: 'Both ways', how: 'Land the same spin to the left and to the right.' },
  { id: 's-bigline', trail: 'freestyle', level: 4, title: 'Big kicker line', how: 'Ride the large jump line from the first kicker to the last.' },
  { id: 's-pipe', trail: 'freestyle', level: 4, title: 'Halfpipe run', how: 'Link five hits above the lip in a halfpipe.' },
  { id: 's-airbag', trail: 'freestyle', level: 1, title: 'Airbag or trampoline session', how: 'Learn new tricks the safe way first.', exp: true },
  { id: 's-park', trail: 'freestyle', level: 1, title: 'First park day', how: 'Spend a day in the terrain park.', exp: true, auto: (s) => count(s.park, 1) },
  { id: 's-park10', trail: 'freestyle', level: 2, title: '10 park days', how: 'Log 10 days in the park.', exp: true, auto: (s) => count(s.park, 10) },
  { id: 's-park50', trail: 'freestyle', level: 4, title: '50 park days', how: 'Log 50 days in the park.', exp: true, auto: (s) => count(s.park, 50) },
  { id: 's-comp', trail: 'freestyle', level: 3, title: 'Contest or jam', how: 'Ride in a park contest or jam session.' },
  { id: 's-podium', trail: 'freestyle', level: 5, title: 'Freestyle podium', how: 'Finish in the top three of an open slopestyle or big air contest.' },
  // Freestyle: single-tick tricks from before the trick log, shown only if you had ticked them
  { id: 's-grab', trail: 'freestyle', level: 1, title: 'Hold a grab', how: 'Grab your skis on a jump and hold it, then land clean.', old: true, trick: { move: 'straight', grab: 'Other' } },
  { id: 's-butter', trail: 'freestyle', level: 2, title: 'Butter 180', how: 'Spin a 180 on the snow on your tips or tails.', old: true, trick: { move: '180', spot: 'flat' } },
  { id: 's-360', trail: 'freestyle', level: 2, title: '360', how: 'Spin a full 360 off a jump and ride away.', old: true, trick: { move: '360' } },
  { id: 's-backflip', trail: 'freestyle', level: 3, title: 'Backflip', how: 'Land a backflip, ideally learned on an airbag or trampoline first.', old: true, trick: { move: 'backflip' } },
  { id: 's-540', trail: 'freestyle', level: 3, title: '540', how: 'Spin a 540 and land switch.', old: true, trick: { move: '540' } },
  // Touring: measured
  { id: 't-climb', trail: 'touring', title: 'Most climbing in a day', how: 'Vertical metres climbed on skins in one day.', measure: { label: 'Climbed', unit: 'm', bands: [200, 500, 1000, 1800, 2800] } },
  { id: 't-rate', trail: 'touring', title: 'Climbing speed', how: 'Your average over a climb of at least 300 m, in vertical metres per hour.', measure: { label: 'Speed', unit: 'm/h', bands: [200, 300, 450, 700, 1000] } },
  { id: 't-trans', trail: 'touring', title: 'Transition time', how: 'From the last step uphill to ready to ski: skins off, boots and bindings locked.', measure: { label: 'Time', unit: 'min', bands: [15, 8, 5, 3, 1.5], lower: true } },
  { id: 't-high', trail: 'touring', exp: true, title: 'Highest summit', how: 'The highest top you reached on a ski tour.', measure: { label: 'Altitude', unit: 'm', bands: [800, 1800, 3000, 4000, 5000] } },
  { id: 't-nights', trail: 'touring', exp: true, title: 'Longest traverse', how: 'Nights in a row on one ski tour.', measure: { label: 'Nights', unit: 'nights', bands: [1, 2, 4, 6, 10] } },
  // Touring: skills
  { id: 't-skins', trail: 'touring', level: 1, title: 'Skins on, skins off', how: 'Put on, take off and fold your skins without help.' },
  { id: 't-pisteup', trail: 'touring', level: 1, title: 'Skin up a resort', how: 'Tour up beside a piste where it’s allowed.' },
  { id: 't-kick', trail: 'touring', level: 2, title: 'Kick turns', how: 'Kick turn up a steep skin track without slipping back.' },
  { id: 't-track', trail: 'touring', level: 2, title: 'Break trail', how: 'Set your own skin track in fresh snow.' },
  { id: 't-skicrampons', trail: 'touring', level: 2, title: 'Ski crampons', how: 'Climb a hard, icy slope with ski crampons.' },
  { id: 't-dawn', trail: 'touring', level: 2, title: 'Dawn patrol', how: 'Tour up before sunrise and ski down at first light.' },
  { id: 't-summit', trail: 'touring', level: 3, title: 'Summit on skis', how: 'Reach a mountain summit on skis and ski from the top.' },
  { id: 't-corn', trail: 'touring', level: 3, title: 'Corn harvest', how: 'Time a spring tour so you ski perfect corn.' },
  { id: 't-lead', trail: 'touring', level: 3, title: 'Lead the way', how: 'Plan and lead a tour for your group.' },
  { id: 't-glacier', trail: 'touring', level: 4, title: 'Glacier tour', how: 'Tour on a glacier roped up, with a guide or after a crevasse rescue course.' },
  { id: 't-axe', trail: 'touring', level: 4, title: 'Climb and ski a couloir', how: 'Climb a couloir with crampons and an ice axe, then ski it.' },
  { id: 't-classic', trail: 'touring', level: 4, title: 'Haute Route', how: 'Ski the Haute Route from Chamonix to Zermatt, or a traverse like it.' },
  { id: 't-race', trail: 'touring', level: 4, title: 'Ski mountaineering race', how: 'Finish a ski mountaineering race.' },
  { id: 't-expedition', trail: 'touring', level: 5, title: 'Expedition', how: 'Ski tour for a week or more away from roads and staffed huts.' },
  { id: 't-techdesc', trail: 'touring', level: 5, title: 'Abseil in', how: 'Ski a line that needs an abseil, with the rope skills for it.' },
  // Touring: knowledge, days and nights
  { id: 't-check', trail: 'touring', level: 1, title: 'Transceiver check', how: 'Do a group transceiver check before setting off.', exp: true },
  { id: 't-plan', trail: 'touring', level: 2, title: 'Plan a tour', how: 'Plan a route with the map, the forecast and the avalanche bulletin.', exp: true },
  { id: 't-nav', trail: 'touring', level: 3, title: 'Navigate in a whiteout', how: 'Find your way with map, compass or GPS in no visibility.' },
  { id: 't-crevasse', trail: 'touring', level: 3, title: 'Crevasse rescue course', how: 'Learn to rescue someone from a crevasse.', exp: true },
  { id: 't-night', trail: 'touring', level: 2, title: 'Night in a hut', how: 'Sleep in a mountain hut and tour from the door.', exp: true },
  { id: 't-winterroom', trail: 'touring', level: 3, title: 'Winter room or tent', how: 'Tour for two days sleeping in an unstaffed hut or a tent.', exp: true },
  { id: 't-hut', trail: 'touring', level: 3, title: 'Hut to hut', how: 'A multi-day tour sleeping in mountain huts.' },
  { id: 't-first', trail: 'touring', level: 1, title: 'First tour', how: 'Skin up and ski down under your own power.', exp: true, auto: (s) => count(s.touring, 1) },
  { id: 't-days', trail: 'touring', level: 3, title: '10 touring days', how: 'Log 10 days of touring.', exp: true, auto: (s) => count(s.touring, 10) },
  { id: 't-days25', trail: 'touring', level: 4, title: '25 touring days', how: 'Log 25 days of touring.', exp: true, auto: (s) => count(s.touring, 25) },
  { id: 't-days50', trail: 'touring', level: 5, title: '50 touring days', how: 'Log 50 days of touring.', exp: true, auto: (s) => count(s.touring, 50) },
  { id: 't-500', trail: 'touring', level: 2, title: '500 m vertical', how: 'Climb 500 m in a day on skins.', old: true },
  { id: 't-1000', trail: 'touring', level: 3, title: '1 000 m vertical', how: 'Climb 1 000 m in a day.', old: true },
  { id: 't-transition', trail: 'touring', level: 4, title: 'Fast transition', how: 'Skins off and ready to ski in under 3 minutes.', old: true },
  // Gear care
  { id: 'c-dry', trail: 'care', level: 1, title: 'Dry and store', how: 'Wipe skis and edges dry after skiing, and dry your boots and liners overnight.' },
  { id: 'c-rust', trail: 'care', level: 1, title: 'Rust off', how: 'Remove rust from the edges with a gummy stone.' },
  { id: 'c-inspect', trail: 'care', level: 1, title: 'Full check', how: 'Check bases, edges, sidewalls and bindings, and know what needs a shop.' },
  { id: 'c-clean', trail: 'care', level: 1, title: 'Clean bases', how: 'Brush and clean the bases before waxing.' },
  { id: 'c-burr', trail: 'care', level: 2, title: 'Burrs off', how: 'Smooth burrs after a rock hit with a diamond stone.' },
  { id: 'c-wax', trail: 'care', level: 2, title: 'Hot wax', how: 'Iron in wax, let it cool, scrape and brush.' },
  { id: 'c-waxtemp', trail: 'care', level: 2, title: 'Right wax for the day', how: 'Choose the wax by snow temperature, and feel the difference.' },
  { id: 'c-storage', trail: 'care', level: 2, title: 'Storage wax', how: 'Prepare skis for summer with a thick coat left on bases and edges.' },
  { id: 'c-shell', trail: 'care', level: 2, title: 'Wash and reproof a shell', how: 'Wash a shell jacket and get water to bead on it again.' },
  { id: 'c-skins', trail: 'care', level: 2, title: 'Look after skins', how: 'Dry, trim and store climbing skins, and clean or renew the glue.' },
  { id: 'c-side', trail: 'care', level: 3, title: 'Sharpen side edges', how: 'Sharpen to a set angle with a guide, and check it with a marker.' },
  { id: 'c-ptex', trail: 'care', level: 3, title: 'Fill a base scratch', how: 'Repair a gouge with P-Tex and scrape it flat.' },
  { id: 'c-scraper', trail: 'care', level: 3, title: 'Sharpen your scraper', how: 'Get a plexi scraper square and sharp again.' },
  { id: 'c-dinread', trail: 'care', level: 3, title: 'Understand your bindings', how: 'Explain release value, forward pressure and sole type, then have a shop check yours.' },
  { id: 'c-core', trail: 'care', level: 4, title: 'Repair a core shot', how: 'Dry, seal and fill a core shot so it lasts.' },
  { id: 'c-base', trail: 'care', level: 4, title: 'Set the base bevel', how: 'Set a base edge angle with a guide, evenly along the ski.' },
  { id: 'c-delam', trail: 'care', level: 4, title: 'Fix a delamination', how: 'Glue and clamp a lifting topsheet or sidewall.' },
  { id: 'c-adjust', trail: 'care', level: 4, title: 'Adjust bindings', how: 'Set sole length, toe height and forward pressure, then pass a shop release test.' },
  { id: 'c-mount', trail: 'care', level: 5, title: 'Mount bindings', how: 'Mount bindings with the right jig, drill and glue, then pass a shop release test.' },
  { id: 'c-remount', trail: 'care', level: 5, title: 'Remove, plug and remount', how: 'Take bindings off, plug the holes and mount again, then pass a shop release test.' },
  { id: 'c-edge', trail: 'care', level: 5, title: 'Replace an edge section', how: 'Cut out and replace a broken piece of edge.' },
  { id: 'c-race', trail: 'care', level: 5, title: 'Race prep', how: 'Prepare skis for a race: angles, polish, layered wax and structure.' },
  { id: 'c-flat', trail: 'care', level: 5, title: 'Flatten a base by hand', how: 'Check the base with a true bar, then bring it flat by hand, tip to tail.' },
  { id: 'c-weld', trail: 'care', level: 5, title: 'Patch a base', how: 'Cut out a damaged piece of base, fit and glue a new one, and finish it flush.' },
  { id: 'c-build', trail: 'care', level: 5, title: 'Build your own skis', how: 'Press a pair of skis, in a workshop course or your own garage, and ski them.' },
  { id: 'c-kitfix', trail: 'care', level: 3, title: 'Field repair', how: 'Fix broken gear on the mountain with the kit in your backpack.' },
  { id: 'c-teach', trail: 'care', level: 4, title: 'Run the workshop', how: 'Tune a whole group’s skis, or teach someone to do it.' },
  { id: 'c-wax1', trail: 'care', level: 1, title: 'First care entry', how: 'Log care on one of your items.', exp: true, auto: (s) => count(s.care, 1) },
  { id: 'c-wax5', trail: 'care', level: 2, title: 'Waxed 5 times', how: 'Log 5 waxes in your care log.', exp: true, auto: (s) => count(s.waxed, 5) },
  { id: 'c-wax20', trail: 'care', level: 3, title: 'Waxed 20 times', how: 'Log 20 waxes in your care log.', exp: true, auto: (s) => count(s.waxed, 20) },
  { id: 'c-wax50', trail: 'care', level: 4, title: 'Waxed 50 times', how: 'Log 50 waxes in your care log.', exp: true, auto: (s) => count(s.waxed, 50) },
]

/* ---------- Tricks ---------- */
/** Base score of each move on a medium park jump. */
export const MOVES: { id: string; name: string; base: number; flip?: boolean }[] = [
  { id: 'straight', name: 'Straight air', base: 0.5 }, { id: '180', name: '180', base: 1 }, { id: '360', name: '360', base: 2 },
  { id: '540', name: '540', base: 3 }, { id: '720', name: '720', base: 4 }, { id: '900', name: '900', base: 4.5 }, { id: '1080', name: '1080 or more', base: 5 },
  { id: 'backflip', name: 'Backflip', base: 3, flip: true }, { id: 'frontflip', name: 'Front flip', base: 3.5, flip: true }, { id: 'flat', name: 'Flatspin or rodeo 540', base: 3.5, flip: true },
  { id: 'misty', name: 'Misty 540', base: 3.5, flip: true }, { id: 'cork540', name: 'Cork 540', base: 3.5, flip: true }, { id: 'cork720', name: 'Cork 720', base: 4.5, flip: true },
  { id: 'cork900', name: 'Cork 900 or more', base: 5, flip: true }, { id: 'dcork', name: 'Double cork', base: 5.5, flip: true },
  { id: 'dback', name: 'Double backflip', base: 5.5, flip: true }, { id: 'dfront', name: 'Double front flip', base: 6, flip: true },
]
export const GRABS = ['Safety', 'Mute', 'Japan', 'Tail', 'Nose', 'Blunt', 'Critical', 'Truck driver', 'Octo', 'Other']
/** Where: bigger and riskier adds, soft and small takes away. `natural` also counts for freeride. */
export const SPOTS: Record<Spot, { name: string; add: number; natural?: boolean }> = {
  small: { name: 'Park: small jump', add: -0.5 }, medium: { name: 'Park: medium jump', add: 0 }, large: { name: 'Park: large jump', add: 0.5 }, xl: { name: 'Park: big air', add: 1 },
  nsmall: { name: 'Off-piste: small jump, soft landing', add: -0.5, natural: true }, nmedium: { name: 'Off-piste: medium jump or side hit', add: 0, natural: true }, nlarge: { name: 'Off-piste: cliff or big booter', add: 1, natural: true },
  flat: { name: 'Buttered on the snow', add: -0.5 },
}
export function trickScore(t: Trick): { level: Level; pts: number } {
  const base = MOVES.find((m) => m.id === t.move)?.base ?? 1
  const x = Math.min(7, Math.max(1, base + (t.grab ? 0.5 : 0) + (t.switch ? 0.5 : 0) + (t.off ? 0.5 : 0) + SPOTS[t.spot ?? 'medium'].add))
  return { level: Math.min(5, Math.round(x)) as Level, pts: Math.round(x * 10) }
}
export const trickName = (t: Trick) => {
  const m = MOVES.find((x) => x.id === t.move)?.name ?? t.move
  const grab = t.grab && t.grab !== 'Other' ? t.grab.toLowerCase() : t.grab ? 'with a grab' : ''
  const words = [t.switch && 'switch', t.spot === 'flat' && 'butter', t.switch || t.spot === 'flat' ? m.charAt(0).toLowerCase() + m.slice(1) : m, grab].filter(Boolean).join(' ')
  return words.charAt(0).toUpperCase() + words.slice(1) + (t.off ? ', weak side' : '')
}

/* ---------- Scoring ---------- */
/** The difficulty a result earns: the hardest band it reaches, never below the measure's `min`. */
export function measured(m: Measure, value: number): Level | null {
  let l = 0
  m.bands.forEach((b, i) => { if (m.lower ? value <= b : value >= b) l = i + 1 })
  l = Math.max(l, m.min ?? 0)
  return l ? (l as Level) : null
}
export const points = (l?: Level) => (l ? l * 10 : 0)
/** Points that complete a level: about five things of that difficulty. Level 5 counts only extreme
 * things, so each mastery needs at least five of them in the catalogue (have more, for choice). */
export const levelNeeds = (l: Level) => l * 50

export type Row = Ach & { trails: Trail[]; custom?: boolean; edited?: boolean; logged?: boolean; progress?: string; done?: ValleyDone; isDone: boolean; implied?: boolean; value?: number; pts: number }
export type Scored = Pick<Row, 'level' | 'pts' | 'exp' | 'custom' | 'isDone' | 'trick'>

/** Everything in the catalogue, your own achievements and your tricks, with what you've done. */
export function rowsFor(v: Valley, stats: LogStats): Row[] {
  const base: Row[] = [...ACHIEVEMENTS, ...v.custom].map((a: Ach) => {
    const e = v.edits[a.id], done = v.done[a.id]
    const row: Row = {
      ...a, trails: [a.trail], title: e?.title || a.title, how: e?.how ?? a.how, edited: !!e, custom: v.custom.some((c) => c.id === a.id),
      progress: a.auto?.(stats), done, isDone: !!done, pts: points(a.level),
    }
    if (a.measure) {
      const log = a.measure.auto?.(stats)
      if (log) row.progress = `${log} ${a.measure.unit}`
      row.value = done?.value ?? (done ? a.measure.legacy : undefined)
      const l = row.value != null ? measured(a.measure, row.value) : null
      if (row.isDone) { row.level = l ?? a.level ?? 1; row.pts = points(row.level) }
    }
    if (a.trick) Object.assign(row, trickScore(a.trick))
    return row
  })
  const tricks: Row[] = (v.tricks ?? []).map((t) => ({
    id: t.id, trail: 'freestyle', trails: SPOTS[t.spot ?? 'medium'].natural ? ['freestyle', 'freeride'] : ['freestyle'],
    title: trickName(t), how: SPOTS[t.spot ?? 'medium'].name, trick: t, logged: true, done: t, isDone: true, ...trickScore(t),
  }))
  const rows = [...base.filter((r) => !r.old || r.done), ...tricks]
  // Ladders: the highest step you've done unlocks every step below it.
  for (const line of LINES) {
    if (!line.ladder) continue
    const top = line.steps.reduce((n, s, i) => (stepState(s, rows).done ? i : n), -1)
    line.steps.slice(0, Math.max(top, 0)).forEach((s) => {
      if (stepState(s, rows).done) return
      if (s.kind === 'ach') { const row = rows.find((r) => r.id === s.id); if (row) { row.isDone = true; row.implied = true } }
      if (s.kind === 'trick') {
        const t: Trick = { move: s.move, spot: s.where === 'butter' ? 'flat' : s.where === 'natural' ? 'nmedium' : 'medium' }
        rows.push({ id: `imp-${line.id}-${s.move}`, trail: line.trail, trails: [line.trail], title: trickName(t), how: '', trick: t, isDone: true, implied: true, ...trickScore(t) })
      }
    })
  }
  return rows
}

const SPOT_ORDER: Spot[] = ['small', 'medium', 'large', 'xl']
/** Whether a step is done, and the catalogue row behind it. */
export function stepState(s: Step, rows: Row[]): { done: boolean; implied: boolean; row?: Row; mine: Row[] } {
  if (s.kind === 'ach' || s.kind === 'band') {
    const row = rows.find((r) => r.id === s.id)
    const done = !!row?.isDone && (s.kind === 'ach' || (row.level ?? 0) > s.band)
    return { done, implied: !!row?.implied, row, mine: done && row ? [row] : [] }
  }
  const mine = rows.filter((r) => {
    const t = r.trick
    if (!t || !r.isDone) return false
    const spot = t.spot ?? 'medium'
    if (s.kind === 'grab') return t.grab === s.grab
    if (s.kind === 'spot') return !r.implied && SPOT_ORDER.indexOf(spot) >= SPOT_ORDER.indexOf(s.spot)
    return t.move === s.move && (s.where === 'butter' ? spot === 'flat' : s.where === 'natural' ? !!SPOTS[spot].natural : spot !== 'flat')
  })
  return { done: mine.length > 0, implied: mine.length > 0 && mine.every((r) => r.implied), mine, row: mine.find((r) => !r.implied) ?? mine[0] }
}

const sig = (t: Trick) => [t.move, t.grab, !!t.switch, !!t.off, t.spot ?? 'medium'].join('|')
/** Points each row really gives. The same move again gives half for a new variation (another grab,
 * switch, a bigger jump) and nothing for an exact repeat. */
export function counted(rows: Scored[]): { level?: Level; pts: number; proof: boolean }[] {
  const moves = new Set<string>(), sigs = new Set<string>()
  return rows.filter((r) => r.isDone && r.level).sort((a, b) => b.pts - a.pts).map((r) => {
    let pts = r.pts
    if (r.trick) {
      const move = `${r.trick.move}${r.trick.spot === 'flat' ? '-flat' : ''}`, s = sig(r.trick)
      pts = sigs.has(s) ? 0 : moves.has(move) ? Math.round(pts / 2) : pts
      moves.add(move); sigs.add(s)
    }
    return { level: r.level, pts, proof: !r.exp && !r.custom }
  })
}
/** Where you stand in one mastery. A level is reached with enough points from things at least that
 * hard, or at once by doing one skill a step harder: land a 540 Japan and you're level 3. */
export function standing(rows: Scored[]) {
  const c = counted(rows)
  const at = (l: Level) => c.reduce((n, r) => n + ((r.level ?? 0) >= l ? r.pts : 0), 0)
  let level = 0
  for (const l of LEVELS) if (at(l) >= levelNeeds(l) || c.some((r) => r.proof && (r.level ?? 0) > l)) level = l
  const next = level < 5 ? ((level + 1) as Level) : null
  const need = next ? levelNeeds(next) : 0
  return { level, next, need, got: next ? Math.min(at(next), need) : 0, total: c.reduce((n, r) => n + r.pts, 0), name: level ? LEVEL_NAMES[level as Level] : 'Not started' }
}
export const onTrail = (rows: Row[], t: Trail) => rows.filter((r) => r.trails.includes(t))

/** Titles you earn, one per level in each mastery. */
export const TITLES: Record<Trail, [string, string, string, string, string]> = {
  piste: ['Green Runner', 'Piste Cruiser', 'Edge Hunter', 'Ice Carver', 'Downhill Legend'],
  freeride: ['Powder Pup', 'Tree Dodger', 'Line Hunter', 'Steep Seeker', 'Big Mountain Legend'],
  freestyle: ['Park Rookie', 'Jib Kid', 'Airtime Addict', 'Trick Machine', 'Park Legend'],
  touring: ['Skin Starter', 'Hut Hopper', 'Summit Seeker', 'Ridge Runner', 'Alpine Legend'],
  care: ['Wax Apprentice', 'Edge Keeper', 'Bench Tech', 'Ski Doctor', 'Workshop Legend'],
}
/** The whole skier's rank, from the sum of the five levels. */
export const RANKS: [number, string][] = [[0, 'Newcomer'], [1, 'Snow Explorer'], [5, 'Mountain Regular'], [10, 'Ridge Rider'], [15, 'Peak Hunter'], [20, 'Mountain Master'], [25, 'Living Legend']]
export const rankOf = (sum: number) => [...RANKS].reverse().find(([n]) => sum >= n)![1]

/** One line about the whole skier: specialist or all-rounder. */
export function skierType(levels: Record<Trail, number>): string {
  const ids = TRAIL_IDS.filter((t) => t !== 'care').sort((a, b) => levels[b] - levels[a])
  const [top, second] = ids, low = ids[ids.length - 1]
  if (!levels[top]) return 'Log your first achievement to see what kind of skier you are.'
  if (levels[top] - levels[second] >= 2) return `${TRAILS[top].name} specialist`
  if (levels[low] >= 2 && levels[top] - levels[low] <= 1) return 'All-rounder'
  return `Strongest in ${ids.filter((t) => levels[t] === levels[top]).map((t) => TRAILS[t].name.toLowerCase()).join(' and ')}`
}

export const EMPTY_VALLEY: Valley = { done: {}, custom: [], edits: {}, hidden: [], tricks: [] }
