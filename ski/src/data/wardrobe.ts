// Your skier's wardrobe. Every mastery level (title) unlocks something, and some achievements unlock
// rarer pieces. Anything you haven't chosen yourself follows your levels (see wear).
import type { Look, Slot, Trail } from '../lib/types'
import { LINES } from './lines'
import { stepState, TITLES, TRAILS, type Row } from './valley'

type Need = { trail: Trail; level: number } | { sum: number } | { line: string; text: string } | { any: string[]; text: string }
export type Item = { id: string; slot: Slot; name: string; need?: Need }
export const SLOTS: { id: Slot; name: string; color?: ColorSlot; many?: boolean }[] = [
  { id: 'head', name: 'Head', color: 'head' }, { id: 'eyes', name: 'Eyes' }, { id: 'face', name: 'Face' }, { id: 'hair', name: 'Hair' },
  { id: 'jacket', name: 'Jacket', color: 'jacket' }, { id: 'print', name: 'Print', color: 'accent' }, { id: 'pants', name: 'Trousers', color: 'pants' },
  { id: 'skis', name: 'Skis', color: 'skis' }, { id: 'extras', name: 'Gear', color: 'gloves', many: true }, { id: 'friend', name: 'Friend' }, { id: 'aura', name: 'Effect' },
]
export type ColorSlot = 'head' | 'jacket' | 'accent' | 'pants' | 'skis' | 'gloves'
export const COLOR_NAMES: Record<ColorSlot, string> = { head: 'Headwear colour', jacket: 'Jacket colour', accent: 'Second colour', pants: 'Trouser colour', skis: 'Ski colour', gloves: 'Glove and boot colour' }

const at = (trail: Trail, level: number): Need => ({ trail, level })
const item = (slot: Slot, id: string, name: string, need?: Need): Item => ({ slot, id, name, need })
export const ITEMS: Item[] = [
  item('head', 'beanie', 'Beanie'), item('head', 'headband', 'Headband'), item('head', 'cap', 'Cap'),
  item('head', 'helmet', 'Park helmet', at('freestyle', 1)), item('head', 'trapper', 'Trapper hat', at('touring', 1)), item('head', 'race', 'Race helmet', at('piste', 3)),
  item('head', 'lamp', 'Headlamp beanie', at('touring', 3)), item('head', 'fullface', 'Full-face helmet', at('freeride', 4)), item('head', 'mohawk', 'Mohawk helmet', at('freestyle', 4)),
  item('eyes', 'shades', 'Sunglasses'), item('eyes', 'none', 'Bare eyes'), item('eyes', 'goggles', 'Goggles', { sum: 2 }), item('eyes', 'mirror', 'Mirror lens', at('piste', 2)),
  item('eyes', 'frameless', 'Big frameless', at('freestyle', 2)), item('eyes', 'glacier', 'Glacier glasses', at('touring', 2)), item('eyes', 'visor', 'Neon visor', at('freestyle', 3)),
  item('face', 'none', 'Clean'), item('face', 'gaiter', 'Neck warmer'), item('face', 'beard', 'Beard'), item('face', 'bandana', 'Bandana', { sum: 3 }),
  item('face', 'moustache', 'Moustache', at('care', 2)), item('face', 'ice', 'Frozen beard', at('freeride', 3)),
  item('hair', 'short', 'Short'), item('hair', 'long', 'Long'), item('hair', 'blond', 'Long blond'), item('hair', 'braids', 'Braids'), item('hair', 'red', 'Red braids'),
  item('jacket', 'shell', 'Shell'), item('jacket', 'puffer', 'Puffer', at('touring', 1)), item('jacket', 'flannel', 'Flannel shirt', at('care', 1)), item('jacket', 'anorak', 'Anorak', at('freestyle', 2)),
  item('jacket', 'pro', 'Pro shell', at('freeride', 2)), item('jacket', 'retro', 'Retro 80s', at('freestyle', 3)), item('jacket', 'suit', 'Race suit', at('piste', 3)), item('jacket', 'coat', 'Champion coat', at('piste', 5)),
  item('print', 'plain', 'Plain'), item('print', 'block', 'Two-tone', { sum: 1 }), item('print', 'camo', 'Camo', at('freeride', 3)), item('print', 'stripes', 'Race stripes', at('piste', 4)),
  item('print', 'plaid', 'Plaid', at('care', 4)), item('print', 'topo', 'Topo map', at('touring', 3)), item('print', 'splash', 'Paint splash', at('freestyle', 4)),
  item('print', 'stars', 'Night sky', { line: 'grabs', text: 'Collect every grab' }), item('print', 'aurora', 'Aurora', { sum: 15 }),
  item('pants', 'shell', 'Shell'), item('pants', 'wide', 'Park baggies', at('freestyle', 1)), item('pants', 'bibs', 'Freeride bibs', at('freeride', 1)), item('pants', 'slim', 'Race tights', at('piste', 2)), item('pants', 'cargo', 'Cargo', at('care', 2)),
  item('skis', 'classic', 'Classic'), item('skis', 'race', 'Race skis', at('piste', 1)), item('skis', 'twin', 'Twin tips', at('freestyle', 1)), item('skis', 'light', 'Touring skis', at('touring', 2)),
  item('skis', 'powder', 'Powder boards', at('freeride', 2)), item('skis', 'wood', 'Handmade wood', { any: ['c-build'], text: 'Build your own skis' }),
  item('extras', 'bib', 'Race bib', at('piste', 1)), item('extras', 'pack', 'Backpack', at('freeride', 1)), item('extras', 'pouch', 'Tool pouch', at('care', 1)), item('extras', 'phones', 'Headphones', at('freestyle', 2)),
  item('extras', 'rope', 'Rope', at('touring', 2)), item('extras', 'axe', 'Ice axe', at('touring', 3)), item('extras', 'apron', 'Workshop apron', at('care', 3)),
  item('extras', 'pins', 'Legendary run pins', { any: [], text: 'Ski a legendary run' }), item('extras', 'medal', 'Podium medal', { any: ['p-podium', 's-podium', 'f-podium'], text: 'Stand on a podium' }), item('extras', 'cape', 'Cape', { sum: 20 }),
  item('friend', 'none', 'Solo'), item('friend', 'dog', 'Avalanche dog', { line: 'snowpro', text: 'Finish Avalanche skills' }), item('friend', 'marmot', 'Marmot', { line: 'know', text: 'Finish Mountain sense' }), item('friend', 'chough', 'Alpine chough', at('touring', 4)),
  item('aura', 'none', 'None'), item('aura', 'lights', 'Park lights', at('freestyle', 5)), item('aura', 'powder', 'Powder cloud', at('freeride', 5)), item('aura', 'aurora', 'Northern lights', at('touring', 5)), item('aura', 'sparks', 'Edge sparks', at('care', 5)), item('aura', 'gold', 'Golden hour', { sum: 25 }),
]
/** Colours, by how many of the 25 levels you have. */
export const COLORS: { id: string; name: string; hex: string; sum: number }[] = [
  ['red', 'Red', '#c93a34', 0], ['blue', 'Blue', '#2767ad', 0], ['green', 'Forest', '#2f7d55', 0], ['grey', 'Graphite', '#43505e', 0], ['sand', 'Sand', '#c9ad85', 0],
  ['orange', 'Orange', '#e07b2c', 2], ['purple', 'Purple', '#6f4aa8', 4], ['teal', 'Teal', '#1f8a93', 6], ['pink', 'Pink', '#cf4f86', 8], ['white', 'White', '#eef2f5', 10], ['mint', 'Mint', '#7cc9b5', 12],
  ['lime', 'Lime', '#b4d334', 14], ['black', 'Black', '#202932', 16], ['wine', 'Burgundy', '#76263a', 18], ['copper', 'Copper', '#b4643a', 20], ['gold', 'Gold', '#e0ab35', 25],
].map(([id, name, hex, sum]) => ({ id: id as string, name: name as string, hex: hex as string, sum: sum as number }))
export const SKINS = ['#f2cdb0', '#dba380', '#c08357', '#96613c', '#6b4329', '#472c1c']

/** What's open to you, from your levels and what you've done. */
export type Closet = { levels: Record<Trail, number>; sum: number; runs: number; has: (i: Item) => boolean; color: (id?: string) => boolean }
export function closet(levels: Record<Trail, number>, rows: Row[]): Closet {
  const sum = Object.values(levels).reduce((a, b) => a + b, 0)
  const done = new Set(rows.filter((r) => r.isDone).map((r) => r.id))
  const runs = rows.filter((r) => r.isDone && (r.id.startsWith('p-run-') || r.id.startsWith('f-run-'))).length
  const has = (i: Item) => {
    const n = i.need
    if (!n) return true
    if ('sum' in n) return sum >= n.sum
    if ('trail' in n) return levels[n.trail] >= n.level
    if ('line' in n) return LINES.find((l) => l.id === n.line)!.steps.every((s) => stepState(s, rows).done)
    return i.id === 'pins' ? runs > 0 : n.any.some((id) => done.has(id))
  }
  return { levels, sum, runs, has, color: (id) => sum >= (COLORS.find((c) => c.id === id)?.sum ?? 99) }
}
export function needText(n: Need): string {
  if ('sum' in n) return `${n.sum} levels in total`
  if ('trail' in n) return `${TITLES[n.trail][n.level - 1]} (${TRAILS[n.trail].name} ${n.level})`
  return n.text
}

export type Worn = Record<Exclude<Slot, 'extras'>, string> & { extras: string[]; skin: string; colors: Record<ColorSlot, string>; number: number; runs: number }
/** The full outfit: your own choices where they're unlocked, otherwise what your levels give you. */
export function wear(look: Look | undefined, c: Closet): Worn {
  const open = (slot: Slot, id?: string) => !!id && ITEMS.some((i) => i.slot === slot && i.id === id && c.has(i))
  const auto = (slot: Slot, ids: string[]) => ids.find((id) => open(slot, id)) ?? ITEMS.find((i) => i.slot === slot)!.id
  const pick = (slot: Exclude<Slot, 'extras'>, ids: string[]) => (open(slot, look?.[slot]) ? look![slot]! : auto(slot, ids))
  const color = (s: ColorSlot, d: string) => { const id = look?.colors?.[s]; return id && c.color(id) ? id : d }
  return {
    head: pick('head', ['helmet']), eyes: pick('eyes', ['goggles']), face: pick('face', c.sum >= 2 ? ['gaiter'] : []), hair: pick('hair', []),
    jacket: pick('jacket', []), print: pick('print', []), pants: pick('pants', []), skis: pick('skis', []), friend: pick('friend', []), aura: pick('aura', []),
    extras: (look?.extras ?? ['bib', 'pack', 'rope', 'axe', 'pouch']).filter((id) => open('extras', id)),
    skin: look?.skin ?? SKINS[1], number: c.levels.piste, runs: c.runs,
    colors: { head: color('head', 'grey'), jacket: color('jacket', 'red'), accent: color('accent', 'sand'), pants: color('pants', 'grey'), skis: color('skis', 'red'), gloves: color('gloves', 'grey') },
  }
}
