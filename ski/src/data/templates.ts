// Starting checklists for gear and clothing. Statuses that are already known
// from your profile are filled in; everything else starts as "not checked".
import type { ClothingItem, CondId, GearItem, GearList, Profile, Status } from '../lib/types'

type G = [GearList, string, boolean, Status?, string?, string?]
// [discipline, slot, essential, status, model, note]
const GEAR: G[] = [
  // All mountain / freeride
  ['allmountain', 'Skis', true],
  ['allmountain', 'Bindings', true, 'unknown'],
  ['allmountain', 'Boots', true, 'unknown', '', 'Get them fitted by a bootfitter; your foot width decides the last.'],
  ['allmountain', 'Poles', true, 'unknown'],
  ['allmountain', 'Back protector', false, 'unknown'],
  ['allmountain', 'Avalanche transceiver', true, 'unknown', '', 'Needed for any off-piste'],
  ['allmountain', 'Probe', true, 'unknown'],
  ['allmountain', 'Shovel', true, 'unknown'],
  ['allmountain', 'Airbag backpack', false, 'unknown'],
  ['allmountain', 'Freeride backpack (25–30 L)', false, 'unknown'],
  // Park
  ['park', 'Park skis (twin tip, ~85–95 mm, softer flex)', true],
  ['park', 'Park bindings (high DIN, easy step-in)', true, 'unknown'],
  ['park', 'Park boots (flex ~100–120, more forgiving)', false, 'unknown'],
  ['park', 'Impact shorts', false, 'unknown'],
  ['park', 'Wrist guards / padded gloves', false, 'unknown'],
  // Touring
  ['touring', 'Touring skis (or a hybrid binding on your all-mountain skis)', true],
  ['touring', 'Touring bindings (pin or hybrid, e.g. Shift)', true, 'unknown'],
  ['touring', 'Touring boots (walk mode, pin inserts)', true, 'unknown'],
  ['touring', 'Climbing skins', true, 'unknown'],
  ['touring', 'Ski crampons', false, 'unknown'],
  ['touring', 'Adjustable / touring poles', false, 'unknown'],
  ['touring', 'Touring backpack (30–40 L)', true, 'unknown'],
  ['touring', 'Headlamp', true, 'unknown'],
  ['touring', 'First aid kit', true, 'unknown'],
  ['touring', 'Repair kit (skin wax, straps, multitool)', true, 'unknown'],
  ['touring', 'Emergency bivy / foil blanket', true, 'unknown'],
  ['touring', 'Map, compass or GPS app with offline maps', true, 'unknown'],
  ['touring', 'Crampons and ice axe (glacier tours)', false, 'unknown'],
  ['touring', 'Harness, crevasse rescue kit (glacier tours)', false, 'unknown'],
  // Shared
  ['shared', 'Helmet', true, 'unknown'],
  ['shared', 'Goggles', true, 'unknown'],
  ['shared', 'Low-light goggle lens', false, 'unknown'],
  ['shared', 'Ski bag (for flights)', false, 'unknown'],
  ['shared', 'Boot bag', false, 'unknown'],
  // Tools and wax, shown on the Care page. Names match the care guides (data/care.ts).
  ['care', 'Waxing iron', true],
  ['care', 'Glide wax (fluor-free)', true, 'unknown', '', 'For regular hot waxing.'],
  ['care', 'Storage wax', false, 'unknown', '', 'A thick layer before summer.'],
  ['care', 'Plastic scraper', true],
  ['care', 'Nylon brush', true, 'unknown', '', 'Brush out the wax after scraping.'],
  ['care', 'Brass brush', false, 'unknown', '', 'Optional: cleans the base before waxing.'],
  ['care', 'Side edge guide', false, 'unknown', '', 'Holds the file or stone at the right angle.'],
  ['care', 'Edge file', false, 'unknown', '', 'Only for dull or damaged edges.'],
  ['care', '2-in-1 diamond and ceramic stone', true, 'unknown', '', 'Regular edge touch-ups.'],
  ['care', 'Coarse or gummi stone', true, 'unknown', '', 'Burrs and rust.'],
  ['care', 'P-tex candles or sticks', false, 'unknown', '', 'Fills scratches in the base.'],
  ['care', 'Metal scraper', false, 'unknown', '', 'Only for scraping P-tex flat, never for wax.'],
  ['care', 'Two trestles or a ski vise', true, 'unknown', '', 'Holds the skis steady.'],
  ['care', 'Rubber band for the brakes', true, 'unknown', '', 'Keeps the ski brakes out of the way.'],
]

type C = [ClothingItem['layer'], string, CondId[]]
const CLOTHING: C[] = [
  ['base', 'Merino base layer top, heavy (250+ g)', ['cold', 'normal']],
  ['base', 'Merino base layer top, light (150 g)', ['spring', 'uphill', 'normal']],
  ['base', 'Base layer bottoms', ['cold', 'normal', 'storm']],
  ['mid', 'Fleece or grid fleece', ['cold', 'normal', 'storm', 'uphill']],
  ['mid', 'Insulated midlayer (down or synthetic)', ['cold', 'storm']],
  ['mid', 'Light vest', ['spring', 'uphill']],
  ['outer', 'Shell jacket (waterproof, e.g. Gore-Tex)', ['normal', 'storm', 'spring']],
  ['outer', 'Shell pants or bibs', ['normal', 'storm', 'spring']],
  ['outer', 'Insulated jacket', ['cold']],
  ['outer', 'Insulated pants', ['cold']],
  ['outer', 'Softshell jacket (breathable, for skinning)', ['uphill', 'spring']],
  ['outer', 'Belay / summit puffy (big, warm, over everything)', ['uphill', 'cold']],
  ['hands', 'Warm mittens', ['cold']],
  ['hands', 'Insulated gloves', ['normal', 'storm']],
  ['hands', 'Thin spring gloves', ['spring', 'uphill']],
  ['hands', 'Liner gloves', ['cold', 'uphill']],
  ['head', 'Balaclava', ['cold', 'storm']],
  ['head', 'Neck gaiter / buff', ['normal', 'spring', 'uphill', 'storm']],
  ['head', 'Thin beanie (fits under the helmet)', ['cold', 'uphill']],
  ['head', 'Cap and sunglasses', ['spring', 'uphill']],
  ['feet', 'Ski socks, thin', ['normal', 'spring', 'uphill']],
  ['feet', 'Ski socks, warm', ['cold']],
  ['extra', 'Hand and toe warmers', ['cold']],
  ['extra', 'Sunscreen and lip balm (SPF 50)', ['spring', 'uphill', 'normal']],
  ['extra', 'Spare goggle lens for flat light', ['storm']],
  ['extra', 'Après boots', ['cold', 'normal', 'spring', 'storm']],
]

export const CONDITIONS: Record<CondId, { name: string; hint: string }> = {
  cold: { name: 'Deep cold', hint: 'Below −15 °C, or strong wind chill. Common in midwinter up north and high up.' },
  normal: { name: 'Normal winter', hint: '−15 to −2 °C, dry.' },
  spring: { name: 'Spring and sun', hint: 'Above 0 °C, corn snow, strong sun.' },
  storm: { name: 'Storm and wet', hint: 'Snowing, raining or windy, flat light.' },
  uphill: { name: 'Touring uphill', hint: 'You sweat going up and freeze at the top.' },
}

let n = 0
const id = (p: string) => `${p}-${(++n).toString(36)}`

export function seedGear(): GearItem[] {
  return GEAR.map(([discipline, slot, essential, status = 'unknown', model = '', note = '']) => ({
    id: id('g'), updatedAt: 1, discipline, slot, essential, status, model, note,
  }))
}
export function seedClothing(): ClothingItem[] {
  return CLOTHING.map(([layer, name, conditions]) => ({
    id: id('c'), updatedAt: 1, layer, name, conditions, status: 'unknown', model: '', note: '',
  }))
}

export function seedProfile(): Profile {
  return {
    id: 'me', updatedAt: 1, level: 'Intermediate', styles: ['piste'], focus: '', home: '', footLength: null, footWidth: null,
    favourites: [], notes: '',
  }
}
