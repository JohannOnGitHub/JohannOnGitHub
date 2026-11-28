// Recognising the same resort under different spellings: "Les 2 Alps" = "Les Deux Alpes",
// "Alpe huez" = "Alpe d'Huez", "St Anton" = "Sankt Anton am Arlberg", "Courcheval" = "Courchevel".
import { RESORTS, type Resort } from '../data/resorts'

const NUMBERS: Record<string, string> = { un: '1', une: '1', one: '1', deux: '2', two: '2', zwei: '2', due: '2', trois: '3', three: '3', drei: '3', tre: '3', quatre: '4', four: '4', vier: '4', sept: '7', seven: '7', sieben: '7', sette: '7' }
const SAME: Record<string, string> = {
  alpes: 'alp', alps: 'alp', alpe: 'alp', alpen: 'alp', alpi: 'alp', saint: 'st', sankt: 'st', san: 'st', santa: 'st', sainte: 'st', ste: 'st',
  mont: 'mt', monte: 'mt', mount: 'mt', mountain: 'mt', valley: 'val', vallee: 'val', valle: 'val',
}
// Words that say nothing about which resort it is.
const FILLER = new Set(['les', 'le', 'la', 'l', 'd', 'de', 'du', 'des', 'di', 'del', 'della', 'dello', 'the', 'of', 'am', 'im', 'an', 'in', 'i', 'och', 'and', 'et', 'und', 'e',
  'ski', 'skis', 'skiing', 'resort', 'resorts', 'station', 'area', 'skiarea', 'skigebiet', 'domaine', 'skidomaine', 'skistation', 'stazione', 'sciistica', 'skianlegg', 'skisenter', 'skicenter', 'skidanlaggning', 'alpin', 'alpine', 'arena', 'center', 'centre'])
// Short or common words that can't identify a resort alone.
const WEAK = new Set(['val', 'mt', 'st', 'alp', 'port', 'pra', 'col', 'piz', 'les', 'bad', 'big', 'fjallet', 'backen', 'berget', 'village', 'ville', 'resort', 'glacier', 'gletscher', 'ghiacciaio', 'sommerski'])

export function tokens(name: string): string[] {
  const s = name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss')
  return s
    .replace(/['’`´]/g, ' ')
    .split(/[^a-z0-9]+/)
    .map((w) => NUMBERS[w] ?? SAME[w] ?? w)
    .filter((w) => w && !FILLER.has(w))
}
export const key = (name: string) => tokens(name).join(' ')

function lev(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 3
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}

/** How sure we are that two names are the same resort, 0–1. */
export function sameness(a: string, b: string): number {
  const ta = tokens(a), tb = tokens(b)
  if (!ta.length || !tb.length) return 0
  const ka = ta.join(''), kb = tb.join('')
  if (ka === kb) return 1
  if (ka.length >= 6 && lev(ka, kb) <= (ka.length >= 10 ? 2 : 1)) return 0.9 // typo
  const A = new Set(ta), B = new Set(tb)
  const shared = [...A].filter((w) => B.has(w) || [...B].some((v) => w.length >= 6 && lev(w, v) <= 1))
  const strong = shared.filter((w) => w.length >= 4 && !WEAK.has(w))
  if (!strong.length) return 0
  // Every word of the shorter name is in the longer one: "Vars" ~ "Vars Les Claux", "Kiruna Luossabacken" ~ "Luossabacken".
  const small = A.size <= B.size ? A : B
  if (shared.length >= small.size) return 0.85
  return shared.length / Math.max(A.size, B.size) >= 0.6 ? 0.7 : 0
}

/** The resort a name refers to, if we already know it (built-in or one of yours). */
export function matchResort(name: string, except?: string, list: Resort[] = RESORTS): Resort | undefined {
  let best: Resort | undefined, score = 0
  for (const r of list) {
    if (r.id === except) continue
    const s = Math.max(sameness(name, r.name), r.area ? sameness(name, r.area) * 0.95 : 0)
    // Prefer built-in resorts over ones people added
    const adj = s - (r.custom ? 0.01 : 0)
    if (s >= 0.85 && adj > score) { best = r; score = adj }
  }
  return best
}
