// Valley of Achievements: a catalogue of things to do on each of four trails. `level` is how hard it
// is (1 easy to 5 extreme) and decides its points. Some log themselves from the ski log (auto).
// Ids are saved in people's data: never rename one, only change how hard it is.
import { resortById } from './resorts'
import type { Level, Profile, SkiDay, Trail, Valley } from '../lib/types'

export const LEVELS: Level[] = [1, 2, 3, 4, 5]
export const LEVEL_NAMES: Record<Level, string> = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced', 4: 'Expert', 5: 'Legend' }
export const DIFFICULTY: Record<Level, string> = { 1: 'Easy', 2: 'Moderate', 3: 'Hard', 4: 'Expert', 5: 'Extreme' }
export const points = (l?: Level) => (l ? l * 10 : 0)
/** Points to complete a level: five things of that level's difficulty. */
export const levelNeeds = (l: Level) => l * 50

export type Ach = { id: string; trail: Trail; level?: Level; title: string; how: string; auto?: (s: LogStats) => { done: boolean; progress?: string } }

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
  // Piste: easy
  { id: 'p-day1', trail: 'piste', level: 1, title: 'First day on snow', how: 'Log your first ski day.', auto: (s) => count(s.days, 1) },
  { id: 'p-stop', trail: 'piste', level: 1, title: 'Hockey stop', how: 'Stop fast with your skis sideways, on both sides.' },
  { id: 'p-blue', trail: 'piste', level: 1, title: 'Blue run, no stops', how: 'Ski a whole blue run with linked turns, without stopping.' },
  { id: 'p-first-last', trail: 'piste', level: 1, title: 'First lift to last lift', how: 'Ride the first lift up and the last lift of the day.' },
  { id: 'p-days5', trail: 'piste', level: 1, title: '5 ski days', how: 'Log 5 ski days.', auto: (s) => count(s.days, 5) },
  { id: 'p-drag', trail: 'piste', level: 1, title: 'T-bar or drag lift', how: 'Ride a T-bar or drag lift to the top without falling off.' },
  { id: 'p-night', trail: 'piste', level: 1, title: 'Night skiing', how: 'Ski a floodlit piste after dark.' },
  // Piste: moderate
  { id: 'p-first-tracks', trail: 'piste', level: 2, title: 'First tracks', how: 'Be first down a freshly groomed piste when the lifts open.' },
  { id: 'p-red', trail: 'piste', level: 2, title: 'Red run, no stops', how: 'Ski a whole red run in control, without stopping.' },
  { id: 'p-longest', trail: 'piste', level: 2, title: 'Top to bottom', how: 'Ski a resort’s longest run from the top lift to the valley in one go.' },
  { id: 'p-season10', trail: 'piste', level: 2, title: '10 days in a season', how: 'Log 10 ski days in one season.', auto: (s) => count(s.season, 10) },
  { id: 'p-resorts5', trail: 'piste', level: 2, title: '5 resorts', how: 'Ski at 5 different resorts.', auto: (s) => count(s.places, 5) },
  { id: 'p-short', trail: 'piste', level: 2, title: 'Short turns', how: 'Link quick, rhythmic short turns down a whole piste.' },
  { id: 'p-flat', trail: 'piste', level: 2, title: 'Flat light', how: 'Ski a full run in flat light or fog, in control.' },
  // Piste: hard
  { id: 'p-carve', trail: 'piste', level: 3, title: 'Pure carving', how: 'Leave two clean, thin lines in the snow through a whole run, no skidding.' },
  { id: 'p-black', trail: 'piste', level: 3, title: 'Black run, in control', how: 'Ski the steepest marked run in a resort, rhythm and turns all the way down.' },
  { id: 'p-70', trail: 'piste', level: 3, title: '70 km/h', how: 'Hit 70 km/h on a tracker app, on a safe, empty piste.', auto: (s) => ({ done: s.top >= 70, progress: s.top ? `${Math.round(s.top)} km/h` : undefined }) },
  { id: 'p-oneski', trail: 'piste', level: 3, title: 'One-ski run', how: 'Ski a gentle run on one ski, then again on the other.' },
  { id: 'p-countries', trail: 'piste', level: 3, title: 'Three countries', how: 'Ski in three different countries.', auto: (s) => count(s.countries, 3) },
  { id: 'p-steepcarve', trail: 'piste', level: 3, title: 'Carve a red', how: 'Carve a whole red run without skidding.' },
  { id: 'p-gate', trail: 'piste', level: 3, title: 'Timed gate run', how: 'Finish a timed slalom or giant slalom course.' },
  // Piste: expert
  { id: 'p-moguls', trail: 'piste', level: 4, title: 'Mogul field', how: 'Ski a full mogul run without stopping.' },
  { id: 'p-ice', trail: 'piste', level: 4, title: 'Hold an edge on ice', how: 'Link clean turns down a hard, icy piste without the skis washing out.' },
  { id: 'p-speed', trail: 'piste', level: 4, title: '100 km/h', how: 'Hit 100 km/h on a tracker app, on a safe, empty piste.', auto: (s) => ({ done: s.top >= 100, progress: s.top ? `${Math.round(s.top)} km/h` : undefined }) },
  { id: 'p-season', trail: 'piste', level: 4, title: '25 days in a season', how: 'Log 25 ski days in one season.', auto: (s) => count(s.season, 25) },
  { id: 'p-resorts', trail: 'piste', level: 4, title: '10 resorts', how: 'Ski at 10 different resorts.', auto: (s) => count(s.places, 10) },
  { id: 'p-blackmogul', trail: 'piste', level: 4, title: 'Steep moguls', how: 'Ski a black mogul run without stopping.' },
  { id: 'p-race', trail: 'piste', level: 4, title: 'Enter a race', how: 'Finish a ski race with a start number on.' },
  // Piste: extreme
  { id: 'p-season50', trail: 'piste', level: 5, title: '50 days in a season', how: 'Log 50 ski days in one season.', auto: (s) => count(s.season, 50) },
  { id: 'p-resorts25', trail: 'piste', level: 5, title: '25 resorts', how: 'Ski at 25 different resorts.', auto: (s) => count(s.places, 25) },
  { id: 'p-countries6', trail: 'piste', level: 5, title: 'Six countries', how: 'Ski in six different countries.', auto: (s) => count(s.countries, 6) },
  { id: 'p-vert10000', trail: 'piste', level: 5, title: '10 000 m day', how: 'Ski 10 000 vertical metres in one day, using the lifts.' },
  { id: 'p-worldcup', trail: 'piste', level: 5, title: 'World Cup piste', how: 'Ski a World Cup downhill course from start to finish.' },
  { id: 'p-120', trail: 'piste', level: 5, title: '120 km/h', how: 'Hit 120 km/h on a closed or timed speed course.' },
  { id: 'p-season100', trail: 'piste', level: 5, title: '100 days in a season', how: 'Log 100 ski days in one season.', auto: (s) => count(s.season, 100) },
  // Freeride: easy
  { id: 'f-day1', trail: 'freeride', level: 1, title: 'First freeride day', how: 'Log your first day of freeride.', auto: (s) => count(s.freeride, 1) },
  { id: 'f-side', trail: 'freeride', level: 1, title: 'Beside the piste', how: 'Ski the soft snow just beside a marked run, and link your turns.' },
  { id: 'f-powder', trail: 'freeride', level: 1, title: 'First powder day', how: 'A day of fresh, untracked snow.', auto: (s) => count(s.powder, 1) },
  { id: 'f-kit', trail: 'freeride', level: 1, title: 'Transceiver, shovel, probe', how: 'Get your own avalanche kit and carry it every time you leave the piste.' },
  { id: 'f-bulletin', trail: 'freeride', level: 1, title: 'Read the bulletin', how: 'Read the avalanche bulletin before you go, and explain it to your group.' },
  { id: 'f-slush', trail: 'freeride', level: 1, title: 'Spring corn', how: 'Ski soft spring corn snow off the side of the piste.' },
  // Freeride: moderate
  { id: 'f-trees', trail: 'freeride', level: 2, title: 'Tree run', how: 'Ski a full line through the trees.' },
  { id: 'f-faceshot', trail: 'freeride', level: 2, title: 'Face shot', how: 'Powder so deep it sprays over your face.' },
  { id: 'f-course', trail: 'freeride', level: 2, title: 'Avalanche course', how: 'Take an avalanche safety course and practise beacon searches.' },
  { id: 'f-search', trail: 'freeride', level: 2, title: 'Find the beacon', how: 'Find a buried transceiver in under 5 minutes in practice.' },
  { id: 'f-guide', trail: 'freeride', level: 2, title: 'Day with a guide', how: 'Ski off-piste for a day with a mountain guide.' },
  { id: 'f-crud', trail: 'freeride', level: 2, title: 'Crud and chop', how: 'Ski a full run of cut-up snow without losing your rhythm.' },
  { id: 'f-drop1', trail: 'freeride', level: 2, title: 'Small drop', how: 'Drop 1 m off a rock, lip or wind drift and ride away.' },
  // Freeride: hard
  { id: 'f-hike', trail: 'freeride', level: 3, title: 'Hike for it', how: 'Carry your skis up to a line the lifts don’t reach.' },
  { id: 'f-couloir', trail: 'freeride', level: 3, title: 'Couloir', how: 'Ski a narrow couloir between rock walls.' },
  { id: 'f-cliff', trail: 'freeride', level: 3, title: 'First cliff drop', how: 'Drop a cliff of 2 m or more and ride away clean.' },
  { id: 'f-days', trail: 'freeride', level: 3, title: '10 freeride days', how: 'Log 10 days of freeride.', auto: (s) => count(s.freeride, 10) },
  { id: 'f-powder10', trail: 'freeride', level: 3, title: '10 powder days', how: 'Log 10 days with powder.', auto: (s) => count(s.powder, 10) },
  { id: 'f-pillow', trail: 'freeride', level: 3, title: 'Pillow line', how: 'Bounce down a line of snow-covered rocks.' },
  { id: 'f-trees2', trail: 'freeride', level: 3, title: 'Steep trees', how: 'Ski a steep, tight tree run without stopping.' },
  // Freeride: expert
  { id: 'f-steep', trail: 'freeride', level: 4, title: 'Steep face', how: 'Link turns down a slope of 45° or more, in safe conditions.' },
  { id: 'f-natural3', trail: 'freeride', level: 4, title: 'Natural 360', how: 'Spin a 360 off a natural feature and ride away.' },
  { id: 'f-cliff5', trail: 'freeride', level: 4, title: '5 m cliff', how: 'Stomp a 5 m drop.' },
  { id: 'f-bigline', trail: 'freeride', level: 4, title: 'Big line', how: 'Ski a big-mountain face of 500 m or more, top to bottom.' },
  { id: 'f-days30', trail: 'freeride', level: 4, title: '30 freeride days', how: 'Log 30 days of freeride.', auto: (s) => count(s.freeride, 30) },
  { id: 'f-steepcouloir', trail: 'freeride', level: 4, title: 'Steep couloir', how: 'Ski a couloir of 45° or more.' },
  { id: 'f-double', trail: 'freeride', level: 4, title: 'Double drop', how: 'Link two drops in one line.' },
  // Freeride: extreme
  { id: 'f-line1000', trail: 'freeride', level: 5, title: '1 000 m line', how: 'Ski 1 000 m of off-piste descent in one run.' },
  { id: 'f-cliff8', trail: 'freeride', level: 5, title: '8 m cliff', how: 'Stomp an 8 m drop into a deep landing you have checked.' },
  { id: 'f-comp', trail: 'freeride', level: 5, title: 'Freeride contest', how: 'Ride in a freeride competition.' },
  { id: 'f-powder50', trail: 'freeride', level: 5, title: '50 powder days', how: 'Log 50 days with powder.', auto: (s) => count(s.powder, 50) },
  { id: 'f-days100', trail: 'freeride', level: 5, title: '100 freeride days', how: 'Log 100 days of freeride.', auto: (s) => count(s.freeride, 100) },
  { id: 'f-flip', trail: 'freeride', level: 5, title: 'Backcountry backflip', how: 'Land a backflip off a natural or hand-built jump.' },
  { id: 'f-firstdesc', trail: 'freeride', level: 5, title: '50° line', how: 'Ski a line of 50° or more, with the skills and partners for it.' },
  // Freestyle: easy
  { id: 's-park', trail: 'freestyle', level: 1, title: 'First park day', how: 'Spend a day in the terrain park.', auto: (s) => count(s.park, 1) },
  { id: 's-jump', trail: 'freestyle', level: 1, title: 'First jump', how: 'Hit a small park jump and land on both feet.' },
  { id: 's-box', trail: 'freestyle', level: 1, title: 'Box slide', how: 'Slide a box from start to end.' },
  { id: 's-switch', trail: 'freestyle', level: 1, title: 'Ski switch', how: 'Ski a whole run backwards (switch), turns included.' },
  { id: 's-180', trail: 'freestyle', level: 1, title: '180', how: 'Spin a 180 off a small jump and ride away switch.' },
  { id: 's-ollie', trail: 'freestyle', level: 1, title: 'Ollie or nollie', how: 'Pop off your tails or tips on flat snow.' },
  { id: 's-180butter', trail: 'freestyle', level: 1, title: 'Nose or tail press', how: 'Hold a press on your tips or tails while sliding.' },
  // Freestyle: moderate
  { id: 's-grab', trail: 'freestyle', level: 2, title: 'Hold a grab', how: 'Grab your skis on a jump and hold it, then land clean.' },
  { id: 's-butter', trail: 'freestyle', level: 2, title: 'Butter 180', how: 'Spin a 180 on the snow on your tips or tails.' },
  { id: 's-medium', trail: 'freestyle', level: 2, title: 'Medium kicker', how: 'Clear a medium jump and land in the landing.' },
  { id: 's-rail', trail: 'freestyle', level: 2, title: 'Rail', how: 'Slide a rail from start to end.' },
  { id: 's-park10', trail: 'freestyle', level: 2, title: '10 park days', how: 'Log 10 days in the park.', auto: (s) => count(s.park, 10) },
  { id: 's-sidehit', trail: 'freestyle', level: 2, title: 'Side hit', how: 'Jump a natural side hit and land clean.' },
  { id: 's-spread', trail: 'freestyle', level: 2, title: 'Shifty or spread eagle', how: 'Do a clean shifty or spread eagle off a jump.' },
  // Freestyle: hard
  { id: 's-360', trail: 'freestyle', level: 3, title: '360', how: 'Spin a full 360 off a jump and ride away.' },
  { id: 's-grab3', trail: 'freestyle', level: 3, title: '360 with a grab', how: 'Hold a grab through a 360.' },
  { id: 's-switchjump', trail: 'freestyle', level: 3, title: 'Switch takeoff', how: 'Take off a jump switch and land clean.' },
  { id: 's-butter3', trail: 'freestyle', level: 3, title: 'Butter 360', how: 'Butter into a 360 off a roller or knuckle.' },
  { id: 's-lap', trail: 'freestyle', level: 3, title: 'Clean park lap', how: 'Link three features in a row without a mistake.' },
  { id: 's-downrail', trail: 'freestyle', level: 3, title: 'Down rail', how: 'Slide a down rail from start to end.' },
  { id: 's-switchrail', trail: 'freestyle', level: 3, title: 'Switch on a box', how: 'Get on a box or rail switch and slide to the end.' },
  // Freestyle: expert
  { id: 's-540', trail: 'freestyle', level: 4, title: '540', how: 'Spin a 540 and land switch.' },
  { id: 's-backflip', trail: 'freestyle', level: 4, title: 'Backflip', how: 'Land a backflip, ideally learned on an airbag or trampoline first.' },
  { id: 's-270', trail: 'freestyle', level: 4, title: '270 on or off', how: 'Spin a 270 onto or off a rail or box.' },
  { id: 's-both', trail: 'freestyle', level: 4, title: 'Both ways', how: 'Land a 360 spinning left and one spinning right.' },
  { id: 's-bigline', trail: 'freestyle', level: 4, title: 'Big kicker line', how: 'Ride the large jump line from the first kicker to the last.' },
  { id: 's-frontflip', trail: 'freestyle', level: 4, title: 'Front flip', how: 'Land a front flip, ideally learned on an airbag first.' },
  { id: 's-gap', trail: 'freestyle', level: 4, title: 'Gap to rail', how: 'Jump a gap onto a rail and slide out.' },
  // Freestyle: extreme
  { id: 's-720', trail: 'freestyle', level: 5, title: '720', how: 'Spin a 720 and ride away.' },
  { id: 's-cork', trail: 'freestyle', level: 5, title: 'Cork', how: 'Land an off-axis spin, ideally learned on an airbag first.' },
  { id: 's-switch5', trail: 'freestyle', level: 5, title: 'Switch 540', how: 'Take off switch and spin a 540.' },
  { id: 's-comp', trail: 'freestyle', level: 5, title: 'Contest or jam', how: 'Ride in a park contest or jam session.' },
  { id: 's-park50', trail: 'freestyle', level: 5, title: '50 park days', how: 'Log 50 days in the park.', auto: (s) => count(s.park, 50) },
  { id: 's-900', trail: 'freestyle', level: 5, title: '900', how: 'Spin a 900 and ride away.' },
  { id: 's-doubleflip', trail: 'freestyle', level: 5, title: 'Double flip', how: 'Land a double flip, learned on an airbag and with a coach.' },
  { id: 's-pipe', trail: 'freestyle', level: 5, title: 'Halfpipe run', how: 'Link five hits above the lip in a halfpipe.' },
  // Touring: easy
  { id: 't-first', trail: 'touring', level: 1, title: 'First tour', how: 'Skin up and ski down under your own power.', auto: (s) => count(s.touring, 1) },
  { id: 't-300', trail: 'touring', level: 1, title: '300 m vertical', how: 'Climb 300 m on skins.' },
  { id: 't-kick', trail: 'touring', level: 1, title: 'Kick turns', how: 'Kick turn up a steep skin track without slipping back.' },
  { id: 't-check', trail: 'touring', level: 1, title: 'Transceiver check', how: 'Do a group transceiver check before setting off.' },
  { id: 't-plan', trail: 'touring', level: 1, title: 'Plan a tour', how: 'Plan a route with the map, the forecast and the avalanche bulletin.' },
  { id: 't-skins', trail: 'touring', level: 1, title: 'Skins on, skins off', how: 'Put on, take off and fold your skins without help.' },
  { id: 't-pisteup', trail: 'touring', level: 1, title: 'Skin up a resort', how: 'Tour up beside a piste where it’s allowed.' },
  // Touring: moderate
  { id: 't-500', trail: 'touring', level: 2, title: '500 m vertical', how: 'Climb 500 m in a day on skins.' },
  { id: 't-transition', trail: 'touring', level: 2, title: 'Fast transition', how: 'Skins off and ready to ski in under 3 minutes.' },
  { id: 't-dawn', trail: 'touring', level: 2, title: 'Dawn patrol', how: 'Tour up before sunrise and ski down at first light.' },
  { id: 't-skicrampons', trail: 'touring', level: 2, title: 'Ski crampons', how: 'Climb a hard, icy slope with ski crampons.' },
  { id: 't-days5', trail: 'touring', level: 2, title: '5 touring days', how: 'Log 5 days of touring.', auto: (s) => count(s.touring, 5) },
  { id: 't-track', trail: 'touring', level: 2, title: 'Break trail', how: 'Set your own skin track in fresh snow.' },
  { id: 't-lunch', trail: 'touring', level: 2, title: 'Full-day tour', how: 'Spend a whole day touring away from the lifts.' },
  // Touring: hard
  { id: 't-1000', trail: 'touring', level: 3, title: '1 000 m vertical', how: 'Climb 1 000 m in a day.' },
  { id: 't-summit', trail: 'touring', level: 3, title: 'Summit on skis', how: 'Reach a mountain summit on skis and ski from the top.' },
  { id: 't-night', trail: 'touring', level: 3, title: 'Night in a hut', how: 'Sleep in a mountain hut and tour from the door.' },
  { id: 't-lead', trail: 'touring', level: 3, title: 'Lead the way', how: 'Plan and lead a tour for your group.' },
  { id: 't-days', trail: 'touring', level: 3, title: '10 touring days', how: 'Log 10 days of touring.', auto: (s) => count(s.touring, 10) },
  { id: 't-ridge', trail: 'touring', level: 3, title: 'Ridge on skis or foot', how: 'Follow a mountain ridge on the way to the top.' },
  { id: 't-corn', trail: 'touring', level: 3, title: 'Corn harvest', how: 'Time a spring tour so you ski perfect corn.' },
  // Touring: expert
  { id: 't-hut', trail: 'touring', level: 4, title: 'Hut to hut', how: 'A multi-day tour sleeping in mountain huts.' },
  { id: 't-glacier', trail: 'touring', level: 4, title: 'Glacier tour', how: 'Tour on a glacier roped up, with a guide or after a crevasse rescue course.' },
  { id: 't-1500', trail: 'touring', level: 4, title: '1 500 m vertical', how: 'Climb 1 500 m in a day.' },
  { id: 't-axe', trail: 'touring', level: 4, title: 'Crampons and axe', how: 'Climb a snow slope or couloir with crampons and an ice axe, then ski it.' },
  { id: 't-days25', trail: 'touring', level: 4, title: '25 touring days', how: 'Log 25 days of touring.', auto: (s) => count(s.touring, 25) },
  { id: 't-couloir', trail: 'touring', level: 4, title: 'Climb and ski a couloir', how: 'Boot up a couloir and ski it back down.' },
  { id: 't-winterroom', trail: 'touring', level: 4, title: 'Winter room or tent', how: 'Tour for two days sleeping in an unstaffed hut or a tent.' },
  // Touring: extreme
  { id: 't-2000', trail: 'touring', level: 5, title: '2 000 m vertical', how: 'Climb 2 000 m in a day.' },
  { id: 't-4000', trail: 'touring', level: 5, title: '4 000 m peak', how: 'Reach a 4 000 m summit on a ski tour, with a guide or the glacier skills.' },
  { id: 't-haute', trail: 'touring', level: 5, title: 'Classic traverse', how: 'Ski a multi-day classic such as the Haute Route.' },
  { id: 't-countries', trail: 'touring', level: 5, title: 'Tours in three countries', how: 'Go ski touring in three different countries.' },
  { id: 't-days50', trail: 'touring', level: 5, title: '50 touring days', how: 'Log 50 days of touring.', auto: (s) => count(s.touring, 50) },
  { id: 't-3000', trail: 'touring', level: 5, title: '3 000 m day', how: 'Climb 3 000 m in a day.' },
  { id: 't-expedition', trail: 'touring', level: 5, title: 'Expedition', how: 'Ski tour for a week or more away from roads and staffed huts.' },
]

type Scored = { level?: Level; done: boolean }
/** Points that count towards one level: only things at least that hard. So easy things alone never
 * take you past level 1, while a hard one also counts towards the levels below it. */
export const levelPoints = (rows: Scored[], l: Level) =>
  rows.reduce((n, r) => n + (r.done && r.level && r.level >= l ? points(r.level) : 0), 0)
/** The level reached (0–5) on one trail; levels are completed in order. */
export function levelReached(rows: Scored[]): number {
  let n = 0
  for (const l of LEVELS) {
    if (levelPoints(rows, l) < levelNeeds(l)) break
    n = l
  }
  return n
}

/** Which ski days belong to a trail, by the kind of skiing logged. */
export const TRAIL_TYPE = { piste: 'piste', freeride: 'freeride', freestyle: 'park', touring: 'touring' } as const

export const EMPTY_VALLEY: Valley = { done: {}, custom: [], edits: {}, hidden: [] }
