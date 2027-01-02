// Shared types for Ski Base.

export type Discipline = 'park' | 'allmountain' | 'touring'
export type SkiType = 'piste' | 'freeride' | 'park' | 'touring'
export type SnowType = 'powder' | 'packed' | 'crud' | 'ice' | 'corn' | 'slush' | 'artificial'
export type Visibility = 'bluebird' | 'mixed' | 'flat' | 'storm'

/** have: owned and fine. missing: needed, not owned. upgrade: owned but should be replaced. na: not needed. unknown: not checked yet. */
export type Status = 'have' | 'missing' | 'ordered' | 'upgrade' | 'na' | 'unknown'

/** Every stored record carries an id, a change time and an optional tombstone, so two devices can merge. */
export type Rec = { id: string; updatedAt: number; deleted?: boolean }

/** Which list an item is on; 'care' is the tools and wax shown on the Care page. */
export type GearList = Discipline | 'shared' | 'care'
export type GearItem = Rec & {
  discipline: GearList
  slot: string // what it is: "Skis", "Avalanche transceiver"
  model: string // what you own or want: "Atomic Bent 110"
  status: Status
  essential: boolean
  note: string
  care?: CareEntry[] // what you did to it and when: waxing, edges, a tune…
}

export type CareKind = 'wax' | 'edges' | 'base' | 'tune' | 'bindings' | 'dry' | 'other'
export type CareEntry = { id: string; date: string; kind: CareKind; note: string }

export type CondId = 'cold' | 'normal' | 'spring' | 'storm' | 'uphill'
export type ClothingItem = Rec & {
  layer: 'base' | 'mid' | 'outer' | 'hands' | 'head' | 'feet' | 'extra'
  name: string
  model: string
  status: Status
  conditions: CondId[]
  note: string
}

export type SkiDay = Rec & {
  date: string // YYYY-MM-DD
  resortId: string | null
  place: string
  country?: string // ISO code, for places that aren't in the resort list
  types: SkiType[]
  snow: SnowType
  visibility: Visibility
  newSnow: number | null // cm in last 24 h
  temp: number | null // °C
  maxSpeed?: number | null // km/h, from a tracker app
  rating: number | null // 1–5
  highlight: string
  notes: string // private: never shared
  shareText?: string // what friends see when the day is shared
  photos?: { id: string; url: string; kind?: 'link' }[] // 'link': opens elsewhere (Google Photos…), takes no storage
  fromTrip?: string // logged automatically from this trip
}

export type DayKind = 'ski' | 'travel' | 'rest' | 'off'

export type Trip = Rec & {
  name: string
  resortId: string | null
  place: string
  start: string
  end: string
  types: SkiType[]
  travelChoice: string // chosen travel option id, or ''
  plan: string // free text: bookings, times, who
  checklist: Record<string, boolean>
  packExtra?: { id: string; name: string }[] // items you added to this trip's packing list
  packHidden?: string[] // packing items you removed from this trip
  dayTypes?: Record<string, DayKind> // per date; missing means a ski day
  source?: string // e.g. "Trips Calendar" when copied from there
  bookings?: string[] // booked items and costs from the source
  autoLogged?: string[] // ski days already put into the log automatically
}

/** A resort you added yourself (stored with your data, shown on the Resorts tab). */
export type CustomResort = Rec & {
  name: string
  country: string // ISO 3166 alpha-2
  region: string
  lat: number | null
  lon: number | null
  base: number | null // m
  top: number | null // m
  km: number | null
  tags: string[]
  web: string
  notes: string
}

export type Profile = Rec & {
  level: string
  styles: SkiType[]
  focus: string // what you like most, e.g. jumps
  home: string
  footLength: number | null // mm
  footWidth: number | null // mm
  favourites: string[] // resort ids
  notes: string
  name?: string // first name for greetings
  homeLat?: number | null
  homeLon?: number | null
  homeCountry?: string // ISO 3166 alpha-2
  onboarded?: boolean
  maxSpeed?: { kmh: number | null; place: string; date: string }
  bestTrick?: { name: string; place: string; date: string }
  achievements?: { id: string; title: string; date: string; note: string }[]
  valley?: Valley
  injuries?: Injury[]
  interests?: Interest[] // what they want Ski Base for (from the first questions); unset = everything
  company?: 'solo' | 'friends' | 'family'
  pinned?: string[] // extra main tabs they added themselves
  unpinned?: string[] // main tabs they removed themselves
  tourDone?: boolean
  communityOff?: boolean // left the community: don't add them back automatically
  seenUpdate?: number // the "Ski Base has been updated" welcome: 1 once shown
}

export type Interest = 'trips' | 'log' | 'valley' | 'feed' | 'gear' | 'care' | 'resorts'

export type Injury = {
  id: string
  date: string
  what: string // e.g. "Torn ACL"
  body: string // body part
  where: string // resort or place
  status: 'recovering' | 'healed' | 'ongoing'
  notes: string // cause, treatment, what to protect
}

export type State = {
  v: 1
  home: string
  profile: Profile[]
  resorts: CustomResort[]
  gear: GearItem[]
  clothing: ClothingItem[]
  days: SkiDay[]
  trips: Trip[]
}

/** Masteries (stored as "valley"): what you've done, your own achievements, edits and hidden ones. */
export type Trail = 'piste' | 'freeride' | 'freestyle' | 'touring' | 'care'
/** How hard an achievement is: 1 easy, 2 moderate, 3 hard, 4 expert, 5 extreme. */
export type Level = 1 | 2 | 3 | 4 | 5
export type ValleyDone = {
  date: string; place: string; note: string
  media?: { id: string; url: string; kind: 'photo' | 'video' | 'link' }[]
  value?: number // measured achievements: your best (km/h, metres, minutes…)
  past?: { date: string; value: number }[] // earlier results
}
export type Spot = 'flat' | 'small' | 'medium' | 'large' | 'xl' | 'nsmall' | 'nmedium' | 'nlarge'
/** A trick you landed: the move, its variations and where. */
export type Trick = { move: string; grab?: string; switch?: boolean; off?: boolean; spot?: Spot }
/** Parts of your skier you can change (items in data/wardrobe.ts). */
export type Slot = 'head' | 'eyes' | 'face' | 'hair' | 'jacket' | 'print' | 'pants' | 'skis' | 'extras' | 'friend' | 'aura'
export type Look = Partial<Record<Exclude<Slot, 'extras'>, string>> & { extras?: string[]; skin?: string; colors?: Record<string, string> }
export type Valley = {
  done: Record<string, ValleyDone>
  custom: { id: string; trail: Trail; title: string; how: string; level?: Level }[]
  edits: Record<string, { title: string; how: string }>
  hidden: string[]
  tricks?: (Trick & ValleyDone & { id: string })[]
  title?: string // the title you wear
  look?: Look // what your skier wears
}
