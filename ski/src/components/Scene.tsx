// Drawn mountain scenes. Each place is a sky, a light and a few ridgelines described by
// their main peaks; the ridges are filled in with seeded detail so they look natural, and
// the upper part of each ridge gets a snowcap. All SVG, no photos.
import { memo, useId } from 'react'

export type Place = 'montblanc' | 'ecrins' | 'eyssina' | 'tarentaise' | 'are' | 'riksgransen'

type Layer = { peaks: [number, number][]; fill: string; snow?: string; snowline?: number; rough?: number }
type SceneDef = {
  label: string
  sky: [string, string, string]
  sun?: { x: number; y: number; r: number; color: string; glow: string }
  moon?: { x: number; y: number }
  aurora?: boolean
  stars?: boolean
  layers: Layer[]
  trees?: { color: string; y: number }
  lake?: string
  lights?: boolean
}

// Peak coordinates are in a 1000 × 400 box; y = 0 is the top.
const SCENES: Record<Place, SceneDef> = {
  montblanc: {
    label: 'Mont Blanc massif, dawn',
    sky: ['#2b4a7a', '#c98aa6', '#f6c6a8'],
    sun: { x: 820, y: 250, r: 26, color: '#ffe2c4', glow: '#ffb48a' },
    layers: [
      { peaks: [[0, 230], [90, 170], [160, 120], [205, 70], [235, 105], [262, 62], [290, 112], [330, 96], [420, 60], [520, 30], [610, 52], [700, 90], [780, 140], [880, 120], [1000, 170]], fill: '#7d8fb3', snow: '#fde3dc', snowline: 190, rough: 10 },
      { peaks: [[0, 300], [140, 240], [300, 270], [430, 220], [560, 260], [720, 230], [860, 270], [1000, 245]], fill: '#4a5f86', snow: '#f4d7d4', snowline: 260, rough: 8 },
      { peaks: [[0, 360], [200, 320], [420, 345], [640, 315], [860, 340], [1000, 325]], fill: '#22324f', rough: 6 },
    ],
  },
  ecrins: {
    label: 'Barre des Écrins, morning',
    sky: ['#3f7fc6', '#8fc3ea', '#d8ecf8'],
    sun: { x: 170, y: 90, r: 22, color: '#fffbe8', glow: '#fff3c0' },
    layers: [
      { peaks: [[0, 220], [110, 150], [180, 175], [260, 95], [300, 130], [350, 55], [395, 100], [430, 70], [470, 120], [560, 90], [640, 140], [720, 100], [800, 150], [900, 130], [1000, 180]], fill: '#7f93ad', snow: '#ffffff', snowline: 200, rough: 14 },
      { peaks: [[0, 290], [160, 230], [320, 265], [470, 215], [620, 255], [800, 220], [1000, 260]], fill: '#4f6a8a', snow: '#eef5fb', snowline: 250, rough: 9 },
      { peaks: [[0, 355], [250, 315], [500, 340], [760, 310], [1000, 335]], fill: '#2a3f58', rough: 5 },
    ],
  },
  eyssina: {
    label: "Pic d'Eyssina above Vars, golden hour",
    sky: ['#4a6fa5', '#f2b880', '#fbe3b8'],
    sun: { x: 860, y: 215, r: 30, color: '#fff1c9', glow: '#ffc276' },
    layers: [
      { peaks: [[0, 250], [150, 200], [280, 170], [380, 120], [450, 62], [520, 118], [600, 150], [700, 135], [820, 175], [1000, 205]], fill: '#8b7f99', snow: '#fff1dc', snowline: 175, rough: 7 },
      { peaks: [[0, 300], [180, 255], [360, 280], [540, 240], [720, 275], [1000, 250]], fill: '#5f5f7e', snow: '#f8e5d2', snowline: 270, rough: 7 },
      { peaks: [[0, 360], [300, 330], [600, 350], [1000, 330]], fill: '#2f3346', rough: 4 },
    ],
    trees: { color: '#1f2433', y: 345 },
  },
  tarentaise: {
    label: 'Tarentaise, bluebird day',
    sky: ['#1f5fae', '#5ea3e0', '#c7e3f7'],
    sun: { x: 760, y: 70, r: 24, color: '#ffffff', glow: '#fff6c8' },
    layers: [
      { peaks: [[0, 200], [120, 150], [230, 120], [330, 140], [420, 95], [520, 80], [600, 105], [690, 90], [790, 130], [900, 115], [1000, 150]], fill: '#a9bdd3', snow: '#ffffff', snowline: 230, rough: 6 },
      { peaks: [[0, 270], [150, 220], [300, 245], [460, 205], [620, 240], [780, 215], [1000, 245]], fill: '#7e9cbc', snow: '#f5f9fd', snowline: 290, rough: 6 },
      { peaks: [[0, 340], [220, 300], [450, 320], [700, 295], [1000, 320]], fill: '#355879', snow: '#e9f1f8', snowline: 330, rough: 5 },
    ],
  },
  are: {
    label: 'Åreskutan, blue hour',
    sky: ['#162a52', '#3b5a8f', '#e9a99a'],
    moon: { x: 790, y: 80 },
    stars: true,
    layers: [
      { peaks: [[0, 240], [160, 205], [300, 160], [420, 125], [520, 118], [620, 135], [760, 180], [900, 210], [1000, 225]], fill: '#5d7299', snow: '#e5ecf7', snowline: 200, rough: 5 },
      { peaks: [[0, 290], [250, 265], [500, 280], [750, 260], [1000, 285]], fill: '#2e4166', rough: 4 },
    ],
    lake: '#2a4673',
    lights: true,
    trees: { color: '#121e33', y: 300 },
  },
  riksgransen: {
    label: 'Riksgränsen, northern lights',
    sky: ['#040b1c', '#0e2547', '#22476e'],
    aurora: true,
    stars: true,
    layers: [
      { peaks: [[0, 260], [140, 215], [260, 230], [380, 190], [500, 205], [640, 175], [780, 210], [900, 195], [1000, 225]], fill: '#3c4f6b', snow: '#cfdcea', snowline: 250, rough: 6 },
      { peaks: [[0, 320], [200, 285], [420, 305], [650, 280], [880, 300], [1000, 290]], fill: '#1d2a40', snow: '#a9bcd0', snowline: 315, rough: 5 },
      { peaks: [[0, 370], [300, 345], [620, 360], [1000, 345]], fill: '#0c1424', rough: 3 },
    ],
  },
}

// Deterministic pseudo-random numbers so a scene always looks the same.
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Ridge points through the peaks, with midpoint-displacement detail between them. */
function ridgePoints(peaks: [number, number][], rough: number, seed: number): [number, number][] {
  const rand = rng(seed)
  let pts = peaks.map(([x, y]) => [x, y] as [number, number])
  let amp = rough
  for (let pass = 0; pass < 5; pass++) {
    const next: [number, number][] = [pts[0]]
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1]
      const [x2, y2] = pts[i]
      next.push([(x1 + x2) / 2, (y1 + y2) / 2 + (rand() - 0.5) * amp * 2], [x2, y2])
    }
    pts = next
    amp *= 0.55
  }
  return pts
}
const toPath = (pts: [number, number][]) => `M0,400 L${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')} L1000,400 Z`

/** Snow that follows the ridge: deepest on the summits, with a ragged lower edge. */
function snowPath(pts: [number, number][], snowline: number, seed: number): string {
  const rand = rng(seed)
  // Smooth waves (couloirs and rock bands) with a little grain, not per-point spikes.
  const p1 = rand() * 6.28
  const p2 = rand() * 6.28
  const lower = pts.map(([x, y]) => {
    const above = Math.max(0, snowline - y)
    const f = 0.68 + 0.14 * Math.sin(x / 41 + p1) + 0.07 * Math.sin(x / 13 + p2) + (rand() - 0.5) * 0.06
    return [x, y + above * f] as [number, number]
  })
  const top = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')
  const bottom = [...lower].reverse().map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')
  return `M${top} L${bottom} Z`
}

function Trees({ color, y, seed }: { color: string; y: number; seed: number }) {
  const rand = rng(seed)
  const trees: string[] = []
  for (let x = -10; x < 1010; x += 9 + rand() * 14) {
    const h = 18 + rand() * 26
    const base = y + rand() * 30
    trees.push(`M${x - h * 0.28},${base} L${x},${base - h} L${x + h * 0.28},${base} Z`)
  }
  return <path d={trees.join(' ')} fill={color} />
}

function StarsLayer({ seed }: { seed: number }) {
  const rand = rng(seed)
  const stars = Array.from({ length: 70 }, () => ({ x: rand() * 1000, y: rand() * 200, r: rand() * 1.4 + 0.3, o: rand() * 0.7 + 0.3 }))
  return <g>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />)}</g>
}

export const Scene = memo(function Scene({ place, className, snow = false, caption = true }: { place: Place; className?: string; snow?: boolean; caption?: boolean }) {
  const d = SCENES[place]
  const uid = place + useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <div className={`scene ${className ?? ''}`} role="img" aria-label={`Drawing: ${d.label}`}>
      <svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id={`sky${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={d.sky[0]} />
            <stop offset="0.6" stopColor={d.sky[1]} />
            <stop offset="1" stopColor={d.sky[2]} />
          </linearGradient>
          {d.sun && (
            <radialGradient id={`glow${uid}`}>
              <stop offset="0" stopColor={d.sun.glow} stopOpacity="0.9" />
              <stop offset="1" stopColor={d.sun.glow} stopOpacity="0" />
            </radialGradient>
          )}
          {d.aurora && (
            <linearGradient id={`aur${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7cffc4" stopOpacity="0" />
              <stop offset="0.5" stopColor="#5df2b0" stopOpacity="0.55" />
              <stop offset="1" stopColor="#3fb7ff" stopOpacity="0" />
            </linearGradient>
          )}
          {d.layers.map((_, i) => (
            <linearGradient key={i} id={`shade${uid}${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={d.sky[2]} stopOpacity="0.35" />
              <stop offset="0.6" stopColor={d.sky[2]} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        <rect width="1000" height="400" fill={`url(#sky${uid})`} />
        {d.stars && <StarsLayer seed={place.length * 97} />}
        {d.aurora && (
          <g className="aurora">
            <path d="M-50,60 C150,140 300,20 520,90 S850,40 1050,110 L1050,200 C850,130 650,190 480,150 S120,170 -50,140 Z" fill={`url(#aur${uid})`} />
            <path d="M-50,20 C200,90 380,0 600,50 S900,10 1050,60 L1050,120 C860,80 700,120 520,95 S180,110 -50,90 Z" fill={`url(#aur${uid})`} opacity="0.6" />
          </g>
        )}
        {d.sun && (
          <g>
            <circle cx={d.sun.x} cy={d.sun.y} r={d.sun.r * 4} fill={`url(#glow${uid})`} />
            <circle cx={d.sun.x} cy={d.sun.y} r={d.sun.r} fill={d.sun.color} />
          </g>
        )}
        {d.moon && (
          <g>
            <circle cx={d.moon.x} cy={d.moon.y} r="16" fill="#f4f1e4" />
            <circle cx={d.moon.x + 7} cy={d.moon.y - 4} r="14" fill={d.sky[0]} opacity="0.85" />
          </g>
        )}
        {d.layers.map((l, i) => {
          const pts = ridgePoints(l.peaks, l.rough ?? 8, (i + 1) * 131 + place.length * 17)
          const path = toPath(pts)
          return (
            <g key={i}>
              <path d={path} fill={l.fill} />
              <path d={path} fill={`url(#shade${uid}${i})`} />
              {l.snow && <path d={snowPath(pts, l.snowline ?? 200, i * 53 + 7)} fill={l.snow} />}
            </g>
          )
        })}
        {d.lake && <rect x="0" y="330" width="1000" height="70" fill={d.lake} opacity="0.9" />}
        {d.lights && (
          <g>{Array.from({ length: 14 }, (_, i) => <circle key={i} cx={300 + i * 26 + (i % 3) * 5} cy={324 - (i % 4) * 3} r="1.8" fill="#ffd58a" />)}</g>
        )}
        {d.trees && <Trees color={d.trees.color} y={d.trees.y} seed={place.length * 7} />}
      </svg>
      {snow && <div className="snowfall" aria-hidden="true" />}
      {caption && <span className="scene-caption">{d.label}</span>}
    </div>
  )
})

/** Which scene each section uses. */
export const SECTION_SCENE: Record<string, Place> = {
  home: 'montblanc', trips: 'tarentaise', log: 'eyssina', valley: 'montblanc', gear: 'ecrins', clothing: 'are', shop: 'eyssina', care: 'tarentaise', resorts: 'riksgransen', profile: 'ecrins', more: 'are', feed: 'riksgransen',
  'valley-piste': 'tarentaise', 'valley-freeride': 'ecrins', 'valley-freestyle': 'are', 'valley-touring': 'montblanc', 'valley-care': 'riksgransen',
}

/** Page header with a mountain scene behind the title. */
export function Hero({ place, eyebrow, title, children }: { place: Place; eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="hero">
      <Scene place={place} snow caption />
      <div className="hero-text">
        {eyebrow && <div className="hero-eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {children}
      </div>
    </header>
  )
}
