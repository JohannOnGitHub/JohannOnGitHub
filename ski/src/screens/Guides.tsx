// Two illustrated guides: caring for your gear through the season (Gear page), and what to
// wear for each kind of day, layer by layer (Clothing page).
import { useState, type ReactNode } from 'react'
import * as A from '../components/GearArt'
import { Seg } from '../components/ui'
import { CONDITIONS } from '../data/templates'
import type { ClothingItem, CondId } from '../lib/types'

// ---------------------------------------------------------------------------------------
// Gear care

type Phase = 'before' | 'during' | 'after'
const PHASES: Record<Phase, string> = { before: 'Before the season', during: 'During the season', after: 'After the season' }
const PHASE_INTRO: Record<Phase, string> = {
  before: 'A couple of weeks before your first day, so the shop has time if something needs fixing.',
  during: 'Small habits after each day keep everything working and make it last for years.',
  after: 'Ten minutes in spring saves you a rusty, dried-out surprise in December.',
}

type Card = { art: ReactNode; title: string; steps: string[] }
const CARE: Record<Phase, Card[]> = {
  before: [
    { art: <A.EdgeTool />, title: 'Skis: tune', steps: ['Scrape off last spring’s storage wax and brush the base.', 'Run a finger along the edges: remove burrs with a diamond stone, or let a shop do a full tune if edges are rusty or the base is dry and white.', 'Fill deep base scratches (P-tex) before they reach the core.'] },
    { art: <A.Binding />, title: 'Bindings: release check', steps: ['Have a shop check the release value (DIN) for your weight, height, age, level and boot sole length.', 'Check the boot sole standard matches the binding (alpine, GripWalk, touring).', 'After changing boots, always have the bindings adjusted again.'] },
    { art: <A.Boot />, title: 'Boots: fit and soles', steps: ['Check buckles, power strap and the heel and toe pads. Worn soles stop bindings releasing properly; most pads can be replaced.', 'Try them on with your ski socks. Pressure points can be fixed by a boot fitter (heat moulding or a shell punch).'] },
    { art: <A.Beacon />, title: 'Avalanche kit: test', steps: ['Fresh alkaline batteries in the transceiver (lithium only if the maker allows it), and update its software.', 'Practise a search with a friend, assemble the probe and the shovel against the clock.', 'Airbag pack: test-fire or check the cartridge or battery as the maker says.'] },
    { art: <A.Skins />, title: 'Skins: glue', steps: ['Pull them apart: glue full of fluff, needles or dirt won’t hold. Clean it or renew the glue.', 'Check the tip and tail fixings and the trim against your skis.'] },
    { art: <A.Helmet />, title: 'Helmet and goggles', steps: ['Replace a helmet after any hard impact, or about every five years.', 'Check the goggle foam and strap; a scratched lens is worth replacing.'] },
  ],
  during: [
    { art: <A.WaxIron />, title: 'Wax often', steps: ['Hot wax every 3–5 ski days, or as soon as the base looks white and dry.', 'Match the wax to the snow temperature; scrape and brush when it has cooled.', 'Cold, dry snow wears wax off fastest.'] },
    { art: <A.EdgeTool />, title: 'Keep edges sharp', steps: ['Wipe skis dry after each day so edges don’t rust.', 'Touch up with a diamond stone after a few days, or after a rock: a quick pass on the side edge.'] },
    { art: <A.Dryer />, title: 'Dry boots and gloves', steps: ['Open the buckles and take the liners out every evening.', 'Dry at room temperature or on a boot dryer on low; never on a radiator or by a fire (it shrinks liners and glue).'] },
    { art: <A.Skins />, title: 'Skins after a tour', steps: ['Fold glue to glue, or onto the cheat sheet.', 'Let them dry at room temperature, away from heat, before packing them again.'] },
    { art: <A.Beacon />, title: 'Beacon every day', steps: ['Do a group check at the start of each touring or freeride day.', 'Wear it close to your body, under a layer; keep phones and radios 20 cm away while sending and 50 cm while searching.'] },
    { art: <A.Helmet />, title: 'Goggles', steps: ['Don’t wipe the inside of a wet lens: it ruins the anti-fog layer. Let it dry, then dab.', 'Keep a low-light lens in your pocket for flat light.'] },
  ],
  after: [
    { art: <A.WaxIron />, title: 'Storage wax', steps: ['Clean and dry the skis, then iron on a thick layer of soft wax and don’t scrape it.', 'It seals the base and the edges until autumn.'] },
    { art: <A.Storage />, title: 'Store skis well', steps: ['Somewhere cool and dry, not a damp garage or a hot loft.', 'Strap them loosely or not at all, so the camber keeps its shape.'] },
    { art: <A.Boot />, title: 'Boots', steps: ['Dry the liners fully, put them back and close the buckles lightly so the shells keep their shape.', 'Store at room temperature.'] },
    { art: <A.Beacon />, title: 'Avalanche kit', steps: ['Take the batteries out of the transceiver.', 'Dry the shovel and probe; airbag packs as the maker says.'] },
    { art: <A.Skins />, title: 'Skins', steps: ['Store with the cheat sheets on, in their bag, somewhere cool and dry.'] },
    { art: <A.Binding />, title: 'Bindings and the rest', steps: ['Leave binding settings as they are and have them checked again before next season.', 'Wash and reproof shell clothing (see the Clothing page) before it goes into the cupboard.'] },
  ],
}

export function GearCareGuide() {
  const [phase, setPhase] = useState<Phase>(() => {
    const m = new Date().getMonth()
    return m >= 4 && m <= 8 ? 'after' : m >= 9 && m <= 10 ? 'before' : 'during'
  })
  return (
    <section className="panel guide">
      <div className="guide-head">
        <div>
          <span className="label">Guide</span>
          <h2>Gear care through the season</h2>
        </div>
        <Seg label="When" value={phase} onChange={setPhase} options={PHASES} />
      </div>
      <p className="small muted">{PHASE_INTRO[phase]}</p>
      <div className="guide-cards">
        {CARE[phase].map((c) => (
          <article key={c.title} className="guide-card">
            <div className="guide-art">{c.art}</div>
            <div>
              <h3>{c.title}</h3>
              <ul>{c.steps.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------------------
// Waxing at home

const WAX_KIT: { what: string; note: string }[] = [
  { what: 'Glide wax for the snow you ski', note: 'Fluor-free. Go by the temperature range on the packet: a cold-snow wax for midwinter, a warmer one for spring.' },
  { what: 'Waxing iron', note: 'Or an old clothes iron with no steam holes, never used for clothes again.' },
  { what: 'Plastic scraper', note: '' },
  { what: 'Nylon brush', note: '' },
  { what: 'Two trestles and two towels', note: 'Or a ski vise. Waist height is kindest to your back.' },
  { what: 'A rubber band for the brakes', note: 'Some edge kits include an elastic brake band.' },
  { what: 'Kitchen paper or a rag', note: '' },
  { what: 'Cardboard for the floor', note: 'Plus an extension cord, fully unrolled, if there is no socket nearby.' },
]

type Step = { art: ReactNode; title: string; steps: string[] }
const WAX_STEPS: Step[] = [
  { art: <A.Trestles />, title: 'Set up', steps: ['Cardboard on the floor, a towel over each trestle, the trestles a bit less than a ski-length apart.', 'Hold the brakes up: press down the pedal under the binding heel so the arms lift, then loop the band over the binding and around both arms.', 'Lay the ski base-up with the binding hanging free between the trestles. It should lie flat and steady.', 'Wipe the base tip to tail with kitchen paper.'] },
  { art: <A.WaxIron />, title: 'Iron the wax in', steps: ['Heat the iron to the temperature on the wax packet (with a clothes iron: empty the water, steam off, start on the wool setting).', 'Put wax on the base, one of two ways. Drip: hold the iron tilted a few cm above the base, press the end of the wax bar against the plate and let it drip in two lines, one near each edge, tip to tail. Your fingers stay on the far end of the bar, away from the hot plate. Crayon (easiest, no hot iron near your hands): rub the cold wax bar over the whole base like a crayon until it has a thin, even layer. Be generous on wide skis.', 'Iron slowly from tip to tail, never stopping, 3–4 passes until all the base is covered in melted wax.', 'The top of the ski should feel warm, not hot. If the wax smokes, turn the iron down.'] },
  { art: <A.Storage />, title: 'Let it cool', steps: ['At least an hour, overnight if you can. The base soaks up the wax while it cools.'] },
  { art: <A.Scraper />, title: 'Scrape', steps: ['Hold the scraper in both hands, tilted slightly towards you, and pull it from tip to tail in long, firm strokes.', 'Keep going until hardly any flakes come off.', 'Use the corner of the scraper to clear wax off the edges and sidewalls.'] },
  { art: <A.Brush />, title: 'Brush and finish', steps: ['10–15 light strokes tip to tail with the nylon brush. It opens the base so it glides.', 'Wipe off the dust. The base should look smooth with a slight shine, not waxy.', 'Take off the band so the brakes work, and wipe the iron while it is still warm.'] },
]

export function WaxGuide() {
  return (
    <section className="panel guide" id="wax-guide">
      <div className="guide-head">
        <div>
          <span className="label">Guide</span>
          <h2>Wax your skis at home</h2>
        </div>
      </div>
      <p className="small muted">About 30 minutes of work a round, plus cooling. Skis that sat bare all summer get 2–3 rounds before the season; after that, every 3–5 ski days or when the base looks white and dry.</p>

      <details className="guide-more" open>
        <summary>What you need</summary>
        <ul className="wax-kit">
          {WAX_KIT.map((k) => (
            <li key={k.what}>
              <b>{k.what}</b>
              {k.note && <span className="small muted" style={{ display: 'block' }}>{k.note}</span>}
            </li>
          ))}
        </ul>
        <p className="note">Ski shops often sell a waxing kit with the wax, scraper and brush in one box.</p>
      </details>

      <ol className="guide-cards wax-steps">
        {WAX_STEPS.map((s, i) => (
          <li key={s.title} className="guide-card">
            <div className="guide-art">{s.art}</div>
            <div>
              <h3><span className="wax-n">{i + 1}</span>{s.title}</h3>
              <ul>{s.steps.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </li>
        ))}
      </ol>

      <p className="guide-tip">No time or iron? Most ski shops will machine-wax your skis quickly and cheaply. A rub-on or liquid wax works for a day or two, but doesn’t feed a dry base the way ironing does.</p>
      <details className="guide-more">
        <summary>Edges: a quick touch-up</summary>
        <ul className="small">
          <li>Only when the edges skid on hard snow, or after a rock. A 2-in-1 stone (diamond and ceramic) is all you need.</li>
          <li>Wet the stone, lay it flat on the <b>side edge</b> and make 5–10 light passes tip to tail with the diamond side, then a few with the ceramic side to polish.</li>
          <li>Leave filing to a shop unless the edges are really damaged: a file takes off a lot of steel.</li>
          <li>Park skis: dull the edges on the first 10–15 cm of tip and tail so they don’t catch on rails.</li>
        </ul>
      </details>
    </section>
  )
}

// ---------------------------------------------------------------------------------------
// Layering

type Layer = { art: ReactNode; name: string; why: string; kind: ClothingItem['layer'] }
type Outfit = { temp: string; tip: string; layers: Layer[]; extras: Layer[] }
const L = {
  baseHeavy: { art: <A.BaseTop heavy />, name: 'Heavy merino base top', why: 'Warm even when damp. No cotton.', kind: 'base' },
  baseLight: { art: <A.BaseTop />, name: 'Light base top', why: 'Moves sweat away from the skin.', kind: 'base' },
  bottoms: { art: <A.BaseBottoms />, name: 'Base bottoms', why: 'Merino or synthetic long johns.', kind: 'base' },
  fleece: { art: <A.Fleece />, name: 'Fleece midlayer', why: 'Warmth that still breathes.', kind: 'mid' },
  puffy: { art: <A.Puffy />, name: 'Insulated jacket', why: 'Down or synthetic: the warmth layer.', kind: 'mid' },
  shell: { art: <A.Shell />, name: 'Shell jacket', why: 'Blocks wind and snow; hood over the helmet.', kind: 'outer' },
  soft: { art: <A.Shell soft />, name: 'Softshell or wind jacket', why: 'Breathes on the way up.', kind: 'outer' },
  pants: { art: <A.Pants />, name: 'Shell pants or bibs', why: 'Waterproof, with vents.', kind: 'outer' },
  bibs: { art: <A.Pants bib />, name: 'Shell bibs', why: 'Keep snow out in deep powder and falls.', kind: 'outer' },
  mitts: { art: <A.Gloves mitts />, name: 'Mittens with liners', why: 'Fingers together stay warmer.', kind: 'hands' },
  gloves: { art: <A.Gloves />, name: 'Insulated gloves', why: 'Waterproof, warm enough to ride the lift.', kind: 'hands' },
  thin: { art: <A.Gloves thin />, name: 'Thin gloves', why: 'Spring days and the climb up.', kind: 'hands' },
  balaclava: { art: <A.Balaclava />, name: 'Balaclava', why: 'Covers the face from frostbite and wind.', kind: 'head' },
  gaiter: { art: <A.Balaclava />, name: 'Neck gaiter', why: 'Pull up on the lift, down on the run.', kind: 'head' },
  beanie: { art: <A.Beanie />, name: 'Beanie or cap', why: 'For the climb; helmet on for the descent.', kind: 'head' },
  gogDark: { art: <A.Goggles />, name: 'Goggles, dark lens', why: 'Category 3 for bright days.', kind: 'extra' },
  gogLow: { art: <A.Goggles lowLight />, name: 'Goggles, low-light lens', why: 'Yellow or rose lens to see the snow’s shape.', kind: 'extra' },
  sun: { art: <A.Sunglasses />, name: 'Sunglasses and sunscreen', why: 'Snow doubles the UV; lip balm too.', kind: 'extra' },
  socks: { art: <A.Socks />, name: 'One pair of ski socks', why: 'Thin to medium. Two pairs cut circulation.', kind: 'feet' },
  pack: { art: <A.Pack />, name: 'Puffy and shell in the pack', why: 'Put them on at the top, before you cool down.', kind: 'extra' },
} satisfies Record<string, Layer>

const OUTFITS: Record<CondId, Outfit> = {
  cold: {
    temp: 'Below −15 °C or strong wind chill',
    tip: 'Cover every bit of skin, keep the warm jacket on during lunch, and use hand warmers. Take a break inside before you get cold, not after.',
    layers: [L.baseHeavy, L.bottoms, L.fleece, L.puffy, L.shell, L.pants],
    extras: [L.mitts, L.balaclava, L.gogDark, L.socks],
  },
  normal: {
    temp: '−15 to −2 °C, dry',
    tip: 'Start a little warm on the lift and open the vents on the way down. A light fleece or vest can live in your pocket.',
    layers: [L.baseLight, L.bottoms, L.fleece, L.shell, L.pants],
    extras: [L.gloves, L.gaiter, L.gogDark, L.socks],
  },
  spring: {
    temp: 'Above 0 °C, sun and soft snow',
    tip: 'Dress for the cold morning and peel off layers by lunch. Open all vents; tie the shell to your pack when it gets hot.',
    layers: [L.baseLight, L.soft, L.pants],
    extras: [L.thin, L.sun, L.gogDark, L.socks],
  },
  storm: {
    temp: 'Snow, rain or wind, flat light',
    tip: 'Waterproof everything and close the hood over the helmet. Bring a dry pair of gloves for the afternoon.',
    layers: [L.baseLight, L.bottoms, L.fleece, L.puffy, L.shell, L.bibs],
    extras: [L.gloves, L.gaiter, L.gogLow, L.socks],
  },
  uphill: {
    temp: 'Touring: sweating up, cold at the top',
    tip: '“Be bold, start cold”: you warm up within ten minutes of climbing. Change into dry gloves and add the puffy and shell at the top.',
    layers: [L.baseLight, L.bottoms, L.soft, L.pants, L.pack],
    extras: [L.thin, L.beanie, L.sun, L.socks],
  },
}

export function LayeringGuide({ items, cond, onCond }: { items: ClothingItem[]; cond: CondId; onCond: (c: CondId) => void }) {
  const o = OUTFITS[cond]
  // Which of your own items are tagged for this condition, by kind of layer.
  const mine = (kind: ClothingItem['layer']) => items.filter((i) => i.layer === kind && i.conditions.includes(cond) && (i.status === 'have' || i.status === 'upgrade'))
  return (
    <section className="panel guide">
      <div className="guide-head">
        <div>
          <span className="label">Guide</span>
          <h2>How to layer</h2>
        </div>
        <Seg label="Conditions" value={cond} onChange={onCond} options={Object.fromEntries(Object.entries(CONDITIONS).map(([k, v]) => [k, v.name])) as Record<CondId, string>} />
      </div>
      <p className="guide-temp"><b>{CONDITIONS[cond].name}</b> · {o.temp}</p>

      <ol className="layers" aria-label="Layers from the skin out">
        {o.layers.map((l, i) => {
          const have = mine(l.kind)
          return (
            <li key={l.name} className="layer">
              <span className="layer-step" aria-label={`Layer ${i + 1}`}>{i + 1}</span>
              <div className="guide-art">{l.art}</div>
              <b>{l.name}</b>
              <span className="small muted">{l.why}</span>
              {have.length > 0 && <span className="layer-have">✓ {have.map((h) => h.model || h.name).slice(0, 2).join(', ')}</span>}
            </li>
          )
        })}
      </ol>

      <div className="label">And don’t forget</div>
      <div className="extras">
        {o.extras.map((l) => {
          const have = mine(l.kind)
          return (
            <div key={l.name} className="extra">
              <div className="guide-art small-art">{l.art}</div>
              <div>
                <b className="small">{l.name}</b>
                <span className="small muted" style={{ display: 'block' }}>{l.why}</span>
                {have.length > 0 && <span className="layer-have">✓ {have.map((h) => h.model || h.name).slice(0, 1).join('')}</span>}
              </div>
            </div>
          )
        })}
      </div>

      <p className="guide-tip">{o.tip}</p>
      <details className="guide-more">
        <summary>Caring for your ski clothes</summary>
        <ul className="small">
          <li><b>Shells:</b> wash a few times a season with a technical wash (no softener), then tumble dry on low to bring back the water repellency. Reproof with a spray or wash-in when water stops beading.</li>
          <li><b>Down:</b> wash rarely, with down wash, and tumble dry on low with two tennis balls until fully dry. Store loose, not compressed.</li>
          <li><b>Merino:</b> air it out between days; wash cool on a wool cycle and dry flat. No dryer.</li>
          <li><b>Gloves:</b> dry them inside out at room temperature, never on a radiator. Treat leather with glove wax.</li>
        </ul>
      </details>
      <p className="note">Layers go from the skin out. The colours show the layer: red next to the skin, orange and yellow for warmth, blue for the shell. A ✓ shows what you already have for these conditions.</p>
    </section>
  )
}
