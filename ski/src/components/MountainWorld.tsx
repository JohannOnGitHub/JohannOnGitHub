// Your mountain and your skier (drawn here, no images). Each mastery level adds a piece to the
// mountain; the next piece shows faintly. The skier picks up gear as the levels rise.
import type { ReactNode } from 'react'
import type { Trail } from '../lib/types'

export type Levels = Record<Trail, number>
export const JACKETS: { id: string; color: string; from: number; name: string }[] = [
  { id: 'red', color: '#e2483d', from: 0, name: 'Red' }, { id: 'blue', color: '#2a7fd4', from: 0, name: 'Blue' }, { id: 'green', color: '#2f9d62', from: 0, name: 'Green' },
  { id: 'orange', color: '#f0872a', from: 4, name: 'Orange' }, { id: 'purple', color: '#8a4fd1', from: 7, name: 'Purple' }, { id: 'pink', color: '#ef5da8', from: 10, name: 'Pink' },
  { id: 'mint', color: '#3ecfb2', from: 14, name: 'Mint' }, { id: 'black', color: '#1d2733', from: 18, name: 'Black' }, { id: 'gold', color: '#f2b705', from: 25, name: 'Gold' },
]
const tree = (x: number, y: number, s = 1) => <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 -20 L7 -7 H4 L9 2 H-9 L-4 -7 H-7 Z" fill="#1f6b52" /><path d="M0 -20 L4 -12 L0 -10 L-4 -12 Z" fill="#fff" /><rect x="-1.5" y="2" width="3" height="4" fill="#6b4a2e" /></g>
const flag = (x: number, y: number, c: string, s = 1) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 0 V-22" stroke="#3a4a5c" strokeWidth="2" /><path d="M0 -22 L15 -17 L0 -11 Z" fill={c} /></g>

/** What each level adds, in order. */
export const PIECES: Record<Trail, { name: string; art: ReactNode }[]> = {
  piste: [
    { name: 'a groomed run', art: <path d="M198 92 C190 130 226 150 208 190 C200 212 210 226 222 240 H262 C240 220 232 206 240 188 C254 150 214 130 212 92 Z" fill="#fff" stroke="#bcd6ee" strokeWidth="1.5" /> },
    { name: 'slalom gates', art: <g strokeWidth="3" strokeLinecap="round">{[[214, 128, 1], [222, 148, 0], [216, 168, 1], [212, 188, 0], [220, 208, 1]].map(([x, y, r]) => <path key={y} d={`M${x} ${y} v-10`} stroke={r ? '#e2483d' : '#2a7fd4'} />)}</g> },
    { name: 'a chairlift', art: <g><path d="M268 236 L226 86" stroke="#3a4a5c" strokeWidth="1.5" /><path d="M262 244 V214 M246 190 V160" stroke="#3a4a5c" strokeWidth="3" />{[[259, 205], [248, 165], [237, 126]].map(([x, y]) => <g key={y}><path d={`M${x} ${y} v8`} stroke="#3a4a5c" /><rect x={x - 5} y={y + 8} width="10" height="6" rx="2" fill="#2a7fd4" /></g>)}</g> },
    { name: 'a snow groomer', art: <g transform="translate(232 226)"><rect x="-14" y="-6" width="28" height="8" rx="4" fill="#26313d" /><path d="M-9 -6 V-16 H5 L9 -6 Z" fill="#e2483d" /><path d="M-5 -13 H3 L5 -8 H-5 Z" fill="#cfe8fb" /><path d="M14 -6 L20 2" stroke="#8796a5" strokeWidth="3" /></g> },
    { name: 'a golden finish arch', art: <g transform="translate(246 244)"><path d="M-22 4 V-24 H22 V4" fill="none" stroke="#f2b705" strokeWidth="5" /><rect x="-22" y="-30" width="44" height="11" rx="2" fill="#f2b705" /><path d="M-18 -27 h6 v5 h-6 z M-6 -27 h6 v5 h-6 z M6 -27 h6 v5 h-6 z" fill="#26313d" /></g> },
  ],
  freeride: [
    { name: 'a forest', art: <g>{[[54, 206, 1], [72, 214, 1.15], [38, 216, 0.9], [92, 206, 0.9], [110, 216, 1]].map(([x, y, s]) => tree(x, y, s))}</g> },
    { name: 'powder tracks', art: <path d="M92 84 q12 8 0 16 t0 16 t0 16 t0 16 t0 16 t0 16" fill="none" stroke="#8fb9de" strokeWidth="3" strokeLinecap="round" /> },
    { name: 'a couloir', art: <path d="M70 92 L80 128 L66 172 L78 172 L90 128 L80 88 Z" fill="#fff" stroke="#51677d" strokeWidth="3" strokeLinejoin="round" /> },
    { name: 'a cliff drop', art: <g><path d="M108 148 h26 l-3 22 h-9 l-3 -7 h-9 z" fill="#51677d" /><path d="M112 146 q14 -12 30 30" fill="none" stroke="#e0662f" strokeWidth="2.5" strokeDasharray="4 4" /></g> },
    { name: 'a golden summit flag', art: <g>{flag(86, 72, '#f2b705', 1.2)}<path d="M62 80 q-14 -12 -26 -4 q10 2 10 10 z" fill="#fff" opacity="0.9" /></g> },
  ],
  freestyle: [
    { name: 'a small kicker', art: <path d="M286 262 q18 -2 24 -14 v14 z" fill="#fff" stroke="#8a4fd1" strokeWidth="2.5" strokeLinejoin="round" /> },
    { name: 'a rail', art: <path d="M322 258 v-10 M352 258 v-10 M316 248 H358" stroke="#8a4fd1" strokeWidth="4" strokeLinecap="round" /> },
    { name: 'a big jump', art: <g><path d="M276 288 q34 -2 46 -28 v28 z" fill="#fff" stroke="#8a4fd1" strokeWidth="2.5" strokeLinejoin="round" /><path d="M350 288 q8 -18 40 0 z" fill="#fff" stroke="#8a4fd1" strokeWidth="2.5" strokeLinejoin="round" /></g> },
    { name: 'a rider in the air', art: <g><path d="M322 256 q24 -40 52 24" fill="none" stroke="#8a4fd1" strokeWidth="2" strokeDasharray="4 4" /><g transform="translate(345 224) rotate(-28)"><path d="M-14 9 H12 M-12 12 H14" stroke="#26313d" strokeWidth="2.5" strokeLinecap="round" /><path d="M-4 8 L2 0 L-3 -8 L6 -9" stroke="#ef5da8" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx="-5" cy="-14" r="4.5" fill="#26313d" /></g></g> },
    { name: 'golden park lights', art: <g>{[[284, 236], [384, 236]].map(([x, y]) => <g key={x}><path d={`M${x} ${y + 30} V${y}`} stroke="#3a4a5c" strokeWidth="2.5" /><circle cx={x} cy={y} r="13" fill="#f2b705" opacity="0.35" /><circle cx={x} cy={y} r="5.5" fill="#f2b705" /></g>)}</g> },
  ],
  touring: [
    { name: 'a skin track', art: <path d="M352 214 L318 196 L350 180 L322 164 L344 148" fill="none" stroke="#2f9d62" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" /> },
    { name: 'a mountain hut', art: <g transform="translate(352 186)"><rect x="-12" y="-10" width="24" height="14" fill="#8a5a34" /><path d="M-16 -9 L0 -22 L16 -9 Z" fill="#fff" stroke="#5f3d22" strokeWidth="2" /><rect x="-3" y="-5" width="6" height="9" fill="#40270f" /></g> },
    { name: 'a warm stove in the hut', art: <g><rect x="357" y="179" width="5" height="5" fill="#ffd66b" /><rect x="342" y="179" width="5" height="5" fill="#ffd66b" /><path d="M360 164 q-5 -7 1 -12 t0 -13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.85" /></g> },
    { name: 'flags along the ridge', art: <g><path d="M296 124 Q312 120 326 90" fill="none" stroke="#3a4a5c" />{[[299, 124, '#e2483d'], [306, 121, '#f0c02a'], [313, 115, '#2f9d62'], [319, 106, '#2a7fd4']].map(([x, y, c]) => <rect key={x} x={x as number} y={y as number} width="5" height="6" fill={c as string} />)}</g> },
    { name: 'a golden summit cross', art: <path d="M330 82 V58 M322 66 H338" stroke="#f2b705" strokeWidth="5" strokeLinecap="round" /> },
  ],
  care: [
    { name: 'a tuning bench', art: <g><path d="M24 282 H78 M32 282 V298 M70 282 V298" stroke="#8a5a34" strokeWidth="4" strokeLinecap="round" /><path d="M20 276 H80 q5 0 7 -5" stroke="#e2483d" strokeWidth="4" fill="none" strokeLinecap="round" /></g> },
    { name: 'a workshop', art: <g transform="translate(50 262)"><rect x="-28" y="-20" width="44" height="26" fill="#a8741a" /><path d="M-34 -18 L-6 -38 L22 -18 Z" fill="#fff" stroke="#6e4a0d" strokeWidth="2.5" strokeLinejoin="round" /><rect x="-12" y="-11" width="12" height="17" fill="#4a3107" /></g> },
    { name: 'a ski rack', art: <g strokeLinecap="round"><path d="M80 262 H112" stroke="#6e4a0d" strokeWidth="3.5" />{[[86, '#2a7fd4'], [94, '#ef5da8'], [102, '#3ecfb2']].map(([x, c]) => <path key={x} d={`M${x} 274 V244 q0 -5 3 -6`} stroke={c as string} strokeWidth="4" fill="none" />)}</g> },
    { name: 'a workshop sign', art: <g transform="translate(80 236)"><path d="M0 14 V-4" stroke="#6e4a0d" strokeWidth="3" /><rect x="-13" y="-18" width="26" height="15" rx="3" fill="#26313d" /><path d="M-7 -7 L6 -14 M3 -16 l5 1 l-1 5" stroke="#ffd66b" strokeWidth="2.5" fill="none" strokeLinecap="round" /></g> },
    { name: 'golden workshop windows', art: <g><circle cx="30" cy="252" r="16" fill="#f2b705" opacity="0.3" /><rect x="25" y="247" width="10" height="9" fill="#f2b705" /><rect x="52" y="247" width="10" height="9" fill="#f2b705" /></g> },
  ],
}

/** The skier: gear appears with the levels. */
export function Skier({ levels, jacket }: { levels: Levels; jacket?: string }) {
  const sum = Object.values(levels).reduce((a, b) => a + b, 0)
  const c = JACKETS.find((j) => j.id === jacket && sum >= j.from)?.color ?? JACKETS[0].color
  const helmet = levels.freestyle >= 1 || sum >= 4
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="0" cy="2" rx="30" ry="5" fill="#0e2742" opacity="0.18" />
      <path d="M-27 0 H20 q7 0 9 -6 M-21 4 H26 q7 0 9 -6" stroke={sum >= 20 ? '#f2b705' : '#26313d'} strokeWidth="3.5" fill="none" />
      {levels.freeride >= 1 && <rect x="-17" y="-50" width="13" height="23" rx="5" fill="#e0662f" />}
      {levels.touring >= 3 && <path d="M-17 -56 L-8 -30 M-22 -53 L-11 -58" stroke="#8796a5" strokeWidth="3" />}
      <path d="M-3 -28 L-7 -14 L-5 -1 M6 -28 L10 -14 L7 1" stroke="#31465c" strokeWidth="9" fill="none" />
      <path d="M-5 -4 V0 M8 -3 V1" stroke="#f0c02a" strokeWidth="9" />
      <path d="M-9 -51 Q1 -57 11 -51 L12 -27 H-10 Z" fill={c} stroke={c} strokeWidth="3" />
      {levels.touring >= 1 && <path d="M-8 -48 L11 -32" stroke="#2f9d62" strokeWidth="3.5" />}
      {levels.piste >= 1 && <g><rect x="-5" y="-46" width="13" height="12" rx="2" fill="#fff" /><text x="1.5" y="-36.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#16314f">{levels.piste}</text></g>}
      {levels.care >= 1 && <g><path d="M-10 -28 H12" stroke="#6e4a0d" strokeWidth="4" /><rect x="5" y="-29" width="7" height="8" rx="2" fill="#a8741a" /></g>}
      <path d="M-9 -47 L-20 -35 L-15 -26 M11 -47 L23 -37 L21 -27" stroke={c} strokeWidth="7.5" fill="none" />
      <path d="M-15 -25 L-26 3 M21 -26 L30 3" stroke="#8796a5" strokeWidth="2.5" />
      <circle cx="1" cy="-66" r="11" fill="#f3c7a2" />
      {helmet
        ? <path d="M-12 -65 a13 13 0 0 1 26 0 l-2 3 H-9 z" fill={levels.freestyle >= 3 ? '#8a4fd1' : '#26313d'} />
        : <g><path d="M-10 -67 a11 11 0 0 1 22 0 z" fill="#2a7fd4" /><circle cx="1" cy="-80" r="4" fill="#fff" /></g>}
      {sum >= 2 ? <g><rect x="-6" y="-69" width="18" height="8" rx="4" fill="#ffb02e" stroke="#fff" strokeWidth="1.5" /><path d="M-2 -67 l4 0" stroke="#fff" strokeWidth="1.5" /></g> : <g fill="#26313d"><circle cx="4" cy="-65" r="1.4" /><circle cx="9" cy="-65" r="1.4" /></g>}
      <path d="M3 -59 q3 2.5 6 0" stroke="#8c4a32" strokeWidth="1.8" fill="none" />
      {sum >= 25 && <path d="M-9 -79 L-7 -89 L-2 -83 L1 -92 L4 -83 L9 -89 L11 -79 Z" fill="#f2b705" stroke="#c48f00" strokeWidth="1.2" />}
    </g>
  )
}

export function MountainWorld({ levels, jacket, onSkier, label }: { levels: Levels; jacket?: string; onSkier?: () => void; label: string }) {
  const trails = ['touring', 'freeride', 'piste', 'care', 'freestyle'] as Trail[]
  return (
    <svg className="world" viewBox="0 0 400 310" role="img" aria-label={label}>
      <defs>
        <linearGradient id="w-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f8fe0" /><stop offset="1" stopColor="#cfe9fb" /></linearGradient>
        <linearGradient id="w-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6d8fb3" /><stop offset="1" stopColor="#a9c5de" /></linearGradient>
      </defs>
      <rect width="400" height="310" fill="url(#w-sky)" />
      <circle cx="56" cy="40" r="17" fill="#ffe28a" />
      <g fill="#fff" opacity="0.85"><path d="M118 42 h44 a9 9 0 0 0 -8 -12 a13 13 0 0 0 -24 -2 a8 8 0 0 0 -12 14z" /><path d="M282 34 h34 a7 7 0 0 0 -6 -9 a10 10 0 0 0 -19 -1 a6 6 0 0 0 -9 10z" /></g>
      <path d="M0 230 L84 70 L150 190 L206 40 L268 170 L330 80 L400 196 V310 H0 Z" fill="url(#w-rock)" />
      <path d="M84 70 L112 121 L98 114 L88 128 L74 112 L56 124 Z M206 40 L236 103 L222 96 L208 112 L194 94 L177 118 Z M330 80 L360 130 L346 124 L332 138 L318 122 L302 130 Z" fill="#fff" />
      <path d="M0 214 Q90 176 200 206 T400 200 V310 H0 Z" fill="#eaf4fc" />
      <path d="M0 262 Q110 226 220 250 T400 250 V310 H0 Z" fill="#fff" />
      {trails.map((t) => (
        <g key={t}>
          {PIECES[t].slice(0, levels[t]).map((x) => <g key={x.name} className="piece">{x.art}</g>)}
          {levels[t] < 5 && <g opacity="0.2">{PIECES[t][levels[t]].art}</g>}
        </g>
      ))}
      <g transform="translate(176 296) scale(1.05)" onClick={onSkier} style={{ cursor: onSkier ? 'pointer' : undefined }}><rect x="-36" y="-98" width="76" height="106" fill="transparent" /><Skier levels={levels} jacket={jacket} /></g>
    </svg>
  )
}
