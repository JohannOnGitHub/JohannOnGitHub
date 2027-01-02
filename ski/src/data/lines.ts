// Mastery lines: the routes you climb in each mastery. A line is a ladder (reaching a step unlocks
// every step below it) or a collection (badges you gather in any order). Steps point at the
// catalogue in valley.ts, a result band, or a trick.
import type { Spot, Trail } from '../lib/types'

export type Step =
  | { kind: 'ach'; id: string }
  | { kind: 'band'; id: string; band: number } // 0–4: the result that earns easy … extreme
  | { kind: 'trick'; move: string; where?: 'butter' | 'natural' }
  | { kind: 'grab'; grab: string }
  | { kind: 'spot'; spot: Spot }
export type Line = { id: string; trail: Trail; name: string; icon: string; ladder: boolean; steps: Step[] }

const ach = (...ids: string[]): Step[] => ids.map((id) => ({ kind: 'ach', id }))
const bands = (id: string, from = 0): Step[] => [0, 1, 2, 3, 4].slice(from).map((band) => ({ kind: 'band', id, band }))
const tricks = (moves: string[], where?: 'butter' | 'natural'): Step[] => moves.map((move) => ({ kind: 'trick', move, where }))
const ladder = (trail: Trail, id: string, icon: string, name: string, steps: Step[]): Line => ({ id, trail, name, icon, ladder: true, steps })
const badges = (trail: Trail, id: string, icon: string, name: string, steps: Step[]): Line => ({ id, trail, name, icon, ladder: false, steps })

export const RUN_IDS = ['sarenne', 'tunnel', 'chavanette', 'bellevarde', 'grandcouloir', 'harakiri', 'streif', 'gamsleiten', 'langerzug', 'lauberhorn', 'blackwall', 'saslong', 'stelvio', 'granrisa', 'kandahar', 'vaggen'].map((x) => `p-run-${x}`)
export const FREERIDE_RUN_IDS = ['valleeblanche', 'vallons', 'charvet', 'pasdechevre', 'cosmiques', 'arbi', 'becdesrosses', 'laub', 'gemsstock', 'schindlerkar', 'valluga', 'wildseeloder'].map((x) => `f-run-${x}`)

/** In order of how you'd climb them; the first line of each mastery opens first. */
export const LINES: Line[] = [
  ladder('piste', 'carve', '〰️', 'Carving', ach('p-carve1', 'p-carveblue', 'p-carve', 'p-hip', 'p-carveblack')),
  ladder('piste', 'control', '⛷️', 'Steeps and bumps', ach('p-stop', 'p-blue', 'p-red', 'p-black', 'p-moguls', 'p-blackmogul')),
  badges('piste', 'runs', '🏔️', 'Legendary runs', ach(...RUN_IDS)),
  ladder('piste', 'gates', '🚩', 'Racing', ach('p-gate', 'p-race', 'p-podium', 'p-national')),
  ladder('piste', 'speed', '⚡', 'Top speed', bands('p-speed')),
  ladder('piste', 'laps', '📏', 'Big days', bands('p-vertical')),
  badges('piste', 'feel', '🎯', 'Technique', ach('p-drag', 'p-short', 'p-flat', 'p-oneski', 'p-ice', 'p-longest')),
  ladder('piste', 'clock', '⏱️', 'Gate times', bands('p-gates')),
  ladder('piste', 'season', '📅', 'Season', ach('p-season10', 'p-season', 'p-season50', 'p-season100')),
  badges('piste', 'explorer', '🧭', 'Explorer', ach('p-first-tracks', 'p-first-last', 'p-night', 'p-days5', 'p-resorts', 'p-resorts25', 'p-countries', 'p-countries6')),

  ladder('freeride', 'drops', '🪂', 'Drops', bands('f-drop')),
  ladder('freeride', 'steeps', '📐', 'Steep slopes', bands('f-slope')),
  badges('freeride', 'terrain', '🌲', 'Wild snow', ach('f-side', 'f-slush', 'f-crud', 'f-trees', 'f-faceshot', 'f-trees2', 'f-pillow')),
  badges('freeride', 'classics', '🏔️', 'Legendary runs', ach(...FREERIDE_RUN_IDS)),
  badges('freeride', 'lines', '🗻', 'Big mountain', ach('f-hike', 'f-couloir', 'f-steepcouloir', 'f-bigline', 'f-double', 'f-spine', 'f-nostop')),
  ladder('freeride', 'wildtricks', '🌀', 'Off-piste spins', tricks(['180', '360', '540', '720'], 'natural')),
  badges('freeride', 'snowpro', '🛟', 'Avalanche skills', ach('f-kit', 'f-bulletin', 'f-course', 'f-guide', 'f-firstaid', 'f-course2', 'f-pit', 'f-multi')),
  ladder('freeride', 'search', '📡', 'Transceiver search', bands('f-search')),
  ladder('freeride', 'long', '📏', 'Longest line', bands('f-line')),
  ladder('freeride', 'powder', '❄️', 'Powder days', ach('f-powder', 'f-powder10')),
  ladder('freeride', 'days', '📅', 'Freeride days', ach('f-days', 'f-days30', 'f-days100')),
  ladder('freeride', 'contest', '🏆', 'Contests', ach('f-comp', 'f-podium')),

  ladder('freestyle', 'spins', '🌀', 'Spins', tricks(['180', '360', '540', '720', '900', '1080'])),
  ladder('freestyle', 'size', '🚀', 'Go big', [{ kind: 'spot', spot: 'small' }, { kind: 'spot', spot: 'medium' }, { kind: 'spot', spot: 'large' }, { kind: 'spot', spot: 'xl' }]),
  badges('freestyle', 'grabs', '✊', 'Grabs', ['Safety', 'Mute', 'Japan', 'Tail', 'Nose', 'Blunt', 'Critical', 'Truck driver', 'Octo'].map((grab) => ({ kind: 'grab', grab }))),
  badges('freestyle', 'flips', '🤸', 'Flips', tricks(['backflip', 'frontflip', 'flat', 'misty', 'dback', 'dfront'])),
  ladder('freestyle', 'corks', '🌪️', 'Corks', tricks(['cork540', 'cork720', 'cork900', 'dcork'])),
  ladder('freestyle', 'rails', '🛹', 'Rails', ach('s-box', 's-rail', 's-downrail', 's-270off', 's-270on', 's-450')),
  ladder('freestyle', 'butters', '🧈', 'Butters', [...ach('s-ollie', 's-press'), ...tricks(['180', '360', '540'], 'butter')]),
  badges('freestyle', 'style', '😎', 'Park style', ach('s-switch', 's-lap', 's-both', 's-switchrail', 's-swap', 's-kink', 's-gap', 's-pipe', 's-bigline', 's-street')),
  ladder('freestyle', 'parkdays', '📅', 'Park days', ach('s-park', 's-park10', 's-park50')),
  ladder('freestyle', 'contests', '🏆', 'Contests', ach('s-comp', 's-podium')),

  ladder('touring', 'climb', '⛰️', 'Climbing', bands('t-climb')),
  ladder('touring', 'summits', '🚩', 'Highest summit', bands('t-high')),
  badges('touring', 'skills', '🥾', 'Touring skills', ach('t-skins', 't-pisteup', 't-kick', 't-track', 't-skicrampons', 't-dawn', 't-summit', 't-corn', 't-lead')),
  badges('touring', 'alpine', '🧗', 'High mountain', ach('t-glacier', 't-axe', 't-classic', 't-race', 't-expedition', 't-techdesc')),
  ladder('touring', 'nights', '🛖', 'Longest traverse', bands('t-nights')),
  badges('touring', 'know', '🧭', 'Mountain sense', ach('t-check', 't-plan', 't-nav', 't-crevasse', 't-night', 't-winterroom', 't-hut')),
  ladder('touring', 'pace', '💨', 'Climbing speed', bands('t-rate')),
  ladder('touring', 'switch', '⏱️', 'Fast transitions', bands('t-trans')),
  ladder('touring', 'tourdays', '📅', 'Touring days', ach('t-first', 't-days', 't-days25', 't-days50')),

  ladder('care', 'wax', '🕯️', 'Waxing', ach('c-clean', 'c-wax', 'c-waxtemp', 'c-race')),
  ladder('care', 'edges', '🔪', 'Edges', ach('c-rust', 'c-burr', 'c-side', 'c-base')),
  ladder('care', 'repair', '🩹', 'Base repairs', ach('c-inspect', 'c-ptex', 'c-core', 'c-edge')),
  ladder('care', 'bindings', '🔩', 'Bindings', ach('c-dinread', 'c-adjust', 'c-mount', 'c-remount')),
  badges('care', 'bench', '🧰', 'Workshop', ach('c-dry', 'c-storage', 'c-shell', 'c-skins', 'c-scraper', 'c-kitfix', 'c-delam', 'c-teach', 'c-flat', 'c-weld', 'c-build')),
  ladder('care', 'waxcount', '📅', 'Care log', ach('c-wax1', 'c-wax5', 'c-wax20', 'c-wax50')),
]
