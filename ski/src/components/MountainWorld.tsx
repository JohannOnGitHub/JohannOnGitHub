// Your mountain and your skier (drawn here, no images). Each mastery level adds a piece to the
// mountain; the next piece shows faintly. The skier picks up gear as the levels rise. The style is a
// flat poster: light from the left, one shade per surface, no outlines.
import type { ReactNode } from 'react'
import type { Trail } from '../lib/types'

export type Levels = Record<Trail, number>
export const JACKETS: { id: string; color: string; from: number; name: string }[] = [
  { id: 'red', color: '#c93a34', from: 0, name: 'Red' }, { id: 'blue', color: '#2767ad', from: 0, name: 'Blue' }, { id: 'green', color: '#2f7d55', from: 0, name: 'Green' },
  { id: 'orange', color: '#e07b2c', from: 4, name: 'Orange' }, { id: 'purple', color: '#6f4aa8', from: 7, name: 'Purple' }, { id: 'pink', color: '#cf4f86', from: 10, name: 'Pink' },
  { id: 'mint', color: '#4fae9f', from: 14, name: 'Mint' }, { id: 'black', color: '#2a333d', from: 18, name: 'Black' }, { id: 'gold', color: '#d9a02c', from: 25, name: 'Gold' },
]
const INK = '#1b2a3a', WOOD = '#6b4a33', GOLD = '#e9b23a'
const tree = (x: number, y: number, s = 1) => (
  <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -30 L5 -19 H3 L8 -9 H5 L11 3 H-11 L-5 -9 H-8 L-3 -19 H-5 Z" fill="#24503f" />
    <path d="M0 -30 L5 -19 H3 L8 -9 H5 L11 3 H0 Z" fill="#173a2e" />
    <path d="M0 -30 L-5 -19 L-1 -21 Z M-3 -19 L-8 -9 L-2 -12 Z M-5 -9 L-11 3 L-2 -2 Z" fill="#e8f0f6" opacity="0.85" />
  </g>
)

/** What each level adds, in order. */
export const PIECES: Record<Trail, { name: string; art: ReactNode }[]> = {
  piste: [
    { name: 'a groomed run', art: <g><path d="M203 84 C194 122 224 146 207 184 C199 206 206 222 216 240 H258 C240 220 230 204 238 184 C250 148 212 124 211 84 Z" fill="#f7fbfe" /><path d="M208 90 C202 124 232 148 218 186 C212 206 222 224 234 240 M210 90 C208 124 240 150 228 186 C222 206 234 224 248 240" stroke="#d3e1ec" strokeWidth="1.2" fill="none" /></g> },
    { name: 'slalom gates', art: <g strokeWidth="2" strokeLinecap="round">{[[212, 126, 1], [221, 146, 0], [219, 166, 1], [213, 186, 0], [219, 206, 1], [230, 226, 0]].map(([x, y, r]) => <g key={y} stroke={r ? '#c93a34' : '#2767ad'}><path d={`M${x} ${y} v-11`} /><path d={`M${x} ${y - 9} h5`} strokeWidth="4" strokeLinecap="butt" /></g>)}</g> },
    { name: 'a chairlift', art: <g><path d="M276 236 L222 80 M281 234 L227 78" stroke={INK} strokeWidth="0.9" /><path d="M271 244 V218 M265 218 H283 M249 186 V156 M243 156 H259" stroke={INK} strokeWidth="2.6" />{[[270, 218], [259, 186], [247, 152], [237, 122]].map(([x, y]) => <g key={y} fill={INK}><path d={`M${x} ${y} v9`} stroke={INK} /><path d={`M${x - 5} ${y + 9} h10 v2.4 h-10 z M${x - 5} ${y + 5} h1.6 v5 h-1.6 z`} /></g>)}</g> },
    { name: 'a snow groomer', art: <g transform="translate(232 230)"><rect x="-15" y="-7" width="30" height="8" rx="4" fill={INK} /><path d="M-11 -7 V-12 H-3 V-19 H7 L11 -7 Z" fill="#c93a34" /><path d="M-1 -17 H6 L9 -10 H-1 Z" fill="#a9c6da" /><path d="M15 -9 L21 2 H18 L13 -6 Z" fill="#66788a" /></g> },
    { name: 'a golden finish arch', art: <g transform="translate(250 250)"><path d="M-24 4 V-28 H24 V4 H19 V-16 H-19 V4 Z" fill={GOLD} /><path d="M19 -16 H24 V4 H19 Z M-24 -28 H24 V-25 H-24 Z" fill="#c78f1f" /><text y="-18.5" textAnchor="middle" fontSize="7.5" fontWeight="800" letterSpacing="1" fill={INK}>FINISH</text></g> },
  ],
  freeride: [
    { name: 'a forest', art: <g>{[[110, 206, 0.8], [92, 208, 0.9], [30, 214, 0.85], [54, 212, 1.05], [74, 218, 1.2], [122, 218, 1], [98, 224, 1.1]].map(([x, y, k]) => tree(x, y, k))}</g> },
    { name: 'powder tracks', art: <path d="M92 86 c10 6 -2 12 4 18 s-4 12 3 18 s-4 12 3 18 s-3 12 4 18 s-2 12 5 18" fill="none" stroke="#f3f8fc" strokeWidth="2.6" strokeLinecap="round" /> },
    { name: 'a couloir', art: <g><path d="M73 96 L79 126 L66 176 H78 L88 128 L80 92 Z" fill="#f3f8fc" /><path d="M73 96 L79 126 L66 176 L58 172 L70 126 Z M88 128 L78 176 L90 172 L96 132 L80 92 Z" fill="#33485f" /></g> },
    { name: 'a cliff drop', art: <g><path d="M104 150 L132 146 L129 168 L122 166 L117 176 L109 170 Z" fill="#33485f" /><path d="M104 150 L132 146 L130 151 L106 154 Z" fill="#f3f8fc" /><path d="M131 145 q14 -4 20 34" fill="none" stroke="#e8743b" strokeWidth="1.8" strokeDasharray="3 3" /></g> },
    { name: 'a golden summit flag', art: <g><path d="M85 72 V46" stroke={INK} strokeWidth="1.8" /><path d="M85 46 q7 -4 12 0 t10 -1 v9 q-5 3 -10 0 t-12 1 z" fill={GOLD} /></g> },
  ],
  freestyle: [
    { name: 'a small kicker', art: <g><path d="M280 262 Q300 260 309 246 L314 262 Z" fill="#f7fbfe" /><path d="M309 246 L314 262 H302 Z" fill="#b9cddd" /></g> },
    { name: 'a rail', art: <g><path d="M325 260 V249 M353 260 V249" stroke="#66788a" strokeWidth="2.6" /><path d="M317 249 H361" stroke="#7b46bf" strokeWidth="3.6" strokeLinecap="round" /></g> },
    { name: 'a big jump', art: <g><path d="M268 292 Q306 288 322 262 L328 292 Z" fill="#f7fbfe" /><path d="M322 262 L328 292 H308 Z" fill="#b9cddd" /><path d="M350 292 Q356 270 400 292 Z" fill="#dfeaf2" /><path d="M275 290 Q306 286 320 265" stroke="#7b46bf" strokeWidth="1.6" fill="none" /></g> },
    { name: 'a rider in the air', art: <g><path d="M322 260 Q348 196 378 278" fill="none" stroke="#7b46bf" strokeWidth="1.3" strokeDasharray="3 3" opacity="0.7" /><g transform="translate(348 224) rotate(-24)"><path d="M-17 11 Q0 13 17 8 M-15 14 Q2 16 19 11" stroke={INK} strokeWidth="1.7" strokeLinecap="round" fill="none" /><path d="M-5 11 L-2 1 L5 3 L8 10" stroke="#3d4f63" strokeWidth="4" fill="none" strokeLinejoin="round" /><path d="M0 2 L4 -9" stroke="#e8743b" strokeWidth="6.5" strokeLinecap="round" /><path d="M4 -8 L12 -3 L13 8 M3 -9 L-7 -13" stroke="#e8743b" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx="7" cy="-16" r="3.7" fill={INK} /><path d="M8 -17.5 h3" stroke={GOLD} strokeWidth="2" /></g></g> },
    { name: 'golden park lights', art: <g>{[[272, 228], [388, 228]].map(([x, y]) => <g key={x}><path d={`M${x} ${y + 44} V${y}`} stroke={INK} strokeWidth="2" /><path d={`M${x - 26} ${y + 50} L${x - 4} ${y} H${x + 4} L${x + 26} ${y + 50} Z`} fill="#ffe3a0" opacity="0.28" /><rect x={x - 7} y={y - 4} width="14" height="6" rx="1" fill={GOLD} /></g>)}</g> },
  ],
  touring: [
    { name: 'a skin track', art: <path d="M356 214 L322 198 L350 182 L322 166 L342 150" fill="none" stroke="#f3f8fc" strokeWidth="2" strokeDasharray="4 3" strokeLinejoin="round" /> },
    { name: 'a mountain hut', art: <g transform="translate(354 190)"><path d="M-15 4 V-9 H8 V4 Z" fill={WOOD} /><path d="M8 4 V-9 L15 -10 V3 Z" fill="#4b3323" /><path d="M-19 -8 L-5 -20 H13 L19 -9 L8 -8 Z" fill="#f7fbfe" /><path d="M13 -20 L19 -9 L8 -8 Z" fill="#b9cddd" /><path d="M-5 4 V-4 H0 V4 Z" fill={INK} /></g> },
    { name: 'a warm stove in the hut', art: <g><path d="M343 184 h4 v4 h-4 z M356 184 h4 v4 h-4 z" fill="#ffcf6b" /><path d="M364 170 V163 h3 v7" fill={INK} /><path d="M366 161 q-5 -6 1 -11 t-1 -12" fill="none" stroke="#f3f8fc" strokeWidth="3" strokeLinecap="round" opacity="0.6" /></g> },
    { name: 'flags along the ridge', art: <g><path d="M297 126 Q316 118 327 92" fill="none" stroke={INK} strokeWidth="0.8" />{[[300, 125, '#2767ad'], [306, 122, '#f3f8fc'], [312, 117, '#c93a34'], [317, 111, '#2f8a5a'], [321, 104, GOLD]].map(([x, y, c]) => <path key={x} d={`M${x} ${y} l5 -2 v6 l-5 2 z`} fill={c as string} />)}</g> },
    { name: 'a golden summit cross', art: <path d="M328.5 82 V56 H331.5 V82 Z M322 62 H338 V65 H322 Z" fill={GOLD} /> },
  ],
  care: [
    { name: 'a tuning bench', art: <g><path d="M28 284 L24 300 M34 284 L38 300 M72 284 L68 300 M78 284 L82 300" stroke={WOOD} strokeWidth="2.6" /><path d="M22 281 H84 V285 H22 Z" fill="#8c6546" /><path d="M14 279 H84 Q91 279 94 273" stroke="#c93a34" strokeWidth="2.6" fill="none" strokeLinecap="round" /></g> },
    { name: 'a workshop', art: <g transform="translate(46 266)"><path d="M-30 4 V-18 H12 V4 Z" fill="#8c6546" /><path d="M12 4 V-18 L26 -20 V2 Z" fill="#5d412d" /><path d="M-30 -13 H12 M-30 -7 H12 M-30 -1 H12" stroke="#75533a" strokeWidth="1" /><path d="M-36 -16 L-20 -36 H22 L32 -19 L12 -17 Z" fill="#f7fbfe" /><path d="M22 -36 L32 -19 L12 -17 Z" fill="#b9cddd" /><path d="M-12 4 V-12 H0 V4 Z" fill={INK} /></g> },
    { name: 'a ski rack', art: <g><path d="M78 266 H114 M82 266 V278 M110 266 V278" stroke={WOOD} strokeWidth="2.6" />{[[86, '#2767ad'], [92, '#e8743b'], [98, '#2f8a5a'], [104, '#f3f8fc']].map(([x, c]) => <path key={x} d={`M${x} 278 V246 q0 -5 3 -7 v39 z`} fill={c as string} />)}</g> },
    { name: 'a workshop sign', art: <g transform="translate(84 236)"><path d="M0 18 V-6" stroke={WOOD} strokeWidth="2.4" /><path d="M-17 -18 H17 V-4 H-17 Z" fill={INK} /><text y="-8" textAnchor="middle" fontSize="8" fontWeight="800" letterSpacing="0.8" fill={GOLD}>TUNE</text></g> },
    { name: 'golden workshop windows', art: <g><path d="M18 250 h10 v9 h-10 z M50 250 h7 v9 h-7 z" fill="#ffcf6b" /><path d="M14 275 L18 259 H28 L34 275 Z" fill="#ffcf6b" opacity="0.22" /></g> },
  ],
}

export const SKIER_BOX = '-52 -174 104 180'
/** The skier, standing with the skis in hand. Gear appears with the levels. */
export function Skier({ levels, jacket }: { levels: Levels; jacket?: string }) {
  const sum = Object.values(levels).reduce((a, b) => a + b, 0)
  const c = JACKETS.find((j) => j.id === jacket && sum >= j.from)?.color ?? JACKETS[0].color
  const gold = sum >= 25, helmet = levels.freestyle >= 1 || sum >= 4
  const shade = { fill: '#0a1624', opacity: 0.2 }, lid = gold ? GOLD : levels.freestyle >= 3 ? '#e9edf1' : '#27323e'
  return (
    <g>
      <ellipse cx="2" cy="1" rx="42" ry="4.5" fill="#0e2742" opacity="0.22" />
      {/* skis, held upright */}
      <path d="M-38 0 V-150 Q-38 -163 -31 -169 Q-30 -160 -30 -150 V0 Z" fill={sum >= 20 ? '#a87718' : '#17212c'} />
      <path d="M-44 0 V-150 Q-44 -163 -37 -168 Q-35.500 -160 -35.500 -150 V0 Z" fill={sum >= 20 ? GOLD : '#d9e2ea'} />
      <path d="M-44 -128 L-35.500 -138 V-120 L-44 -110 Z M-44 -50 L-35.500 -60 V-30 L-44 -20 Z" fill={c} />
      <path d="M-45 -74 h11 v14 h-11 z" fill="#17212c" />
      {/* pack and ice axe behind */}
      {levels.touring >= 3 && <path d="M17 -88 L27 -140 L30 -139.500 L20 -87 Z M19 -139 Q28 -148 40 -138 Q30 -141 28 -136 Z" fill="#8f9dab" />}
      {levels.freeride >= 1 && <path d="M-19 -122 Q0 -130 19 -122 L25 -80 H-25 Z" fill="#2c3a33" />}
      {/* boots and trousers */}
      <path d="M-20 -15 H-5 L-4 -1 Q-4 0 -6 0 H-24 Q-26 0 -25 -3 L-20 -8 Z M5 -15 H20 L20 -8 L26 -3 Q27 0 24 0 H6 Q4 0 4 -1 Z" fill="#202b37" />
      <path d="M-20 -10 H-5 M5 -10 H20" stroke="#8f9dab" strokeWidth="1.6" />
      <path d="M-18 -76 H18 Q23 -44 23 -12 Q13 -8 4 -12 L1 -52 L-3 -12 Q-13 -8 -22 -12 Q-22 -44 -18 -76 Z" fill="#43505e" />
      <path d="M6 -76 H18 Q23 -44 23 -12 Q18 -10 13 -10 Q16 -44 6 -76 Z M-9 -50 L-3 -46 L-3 -12 Q-6 -10 -9 -10 Z M-20 -42 L-12 -38 L-21 -35 Z M8 -40 L18 -36 L9 -33 Z" {...shade} />
      {/* right arm and poles */}
      <path d="M28 -74 L37 0 M31 -74 L42 -1" stroke="#8f9dab" strokeWidth="1.5" /><path d="M33 -7 h8 M38 -8 h8" stroke="#17212c" strokeWidth="2" />
      <path d="M13 -119 Q24 -117 28 -104 Q34 -90 34 -76 L23 -74 Q21 -88 16 -98 Z" fill={c} /><path d="M19 -116 Q26 -113 28 -104 Q34 -90 34 -76 L29 -75 Q28 -94 19 -116 Z" {...shade} />
      <path d="M23 -76 L35 -78 Q37 -68 31 -65 Q24 -65 23 -76 Z" fill="#17212c" />
      {/* jacket */}
      <path d="M-12 -126 Q0 -116 12 -126 L16 -118 Q0 -106 -16 -118 Z" fill="#0a1624" />
      <path d="M-11 -121 Q0 -112 11 -121 L20 -116 Q25 -92 22 -66 Q0 -60 -22 -66 Q-25 -92 -20 -116 Z" fill={c} />
      <path d="M-11 -121 Q0 -112 11 -121 L20 -116 Q22 -107 22.500 -99 Q0 -91 -22.500 -99 Q-22 -107 -20 -116 Z" {...shade} opacity="0.14" />
      <path d="M8 -119 L20 -116 Q25 -92 22 -66 Q16 -64 10 -63.500 Q16 -92 8 -119 Z" {...shade} />
      <path d="M0 -115 V-62" stroke="#0a1624" strokeWidth="1.3" opacity="0.5" /><path d="M-17 -78 L-8 -82 M8 -82 L17 -78" stroke="#0a1624" strokeWidth="1.6" strokeLinecap="round" opacity="0.45" />
      {levels.piste >= 1 && <g><path d="M-15 -113 L-12 -109 H12 L15 -113 L17 -84 Q0 -80 -17 -84 Z" fill="#f4f7fa" /><path d="M8 -109 H12 L15 -113 L17 -84 Q14 -83 10 -82.500 Z" {...shade} opacity="0.12" /><path d="M-16.600 -89 Q0 -85 16.600 -89 L17 -84 Q0 -80 -17 -84 Z" fill="#c93a34" /><text x="0" y="-92.500" textAnchor="middle" fontSize="15" fontWeight="800" fill={INK}>{levels.piste}</text></g>}
      {levels.freeride >= 1 && <g><path d="M-16 -118 Q-20 -98 -18 -80 M16 -118 Q20 -98 18 -80" stroke="#2c3a33" strokeWidth="4.5" fill="none" /><path d="M-17 -111 H17" stroke="#2c3a33" strokeWidth="1.8" />{levels.freeride >= 3 && <path d="M-22 -104 h6 v8 h-6 z" fill="#e5392f" />}</g>}
      {levels.touring >= 1 && <g fill="none"><path d="M-17 -70 C-27 -62 -26 -42 -18 -40 C-10 -42 -9 -62 -17 -70 Z M-15 -69 C-22 -60 -21 -44 -16 -42 C-9 -45 -7 -60 -15 -69 Z" stroke="#2f8a5a" strokeWidth="3.4" /><path d="M-22 -58 H-9" stroke="#bfe3cd" strokeWidth="3.6" /></g>}
      {levels.care >= 1 && <g><path d="M-22 -70 Q0 -64 22 -70" stroke="#5d412d" strokeWidth="3.6" fill="none" /><path d="M7 -69 h11 l-1 12 h-9 z" fill="#8c6546" /><path d="M10 -69 v-7 M14 -69 v-5" stroke="#d9e2ea" strokeWidth="1.8" /></g>}
      {/* left arm, around the skis */}
      <path d="M-13 -119 Q-25 -117 -31 -104 Q-36 -96 -43 -91 L-37 -80 Q-27 -85 -18 -97 Z" fill={c} /><path d="M-18 -97 Q-27 -85 -37 -80 L-39 -83.500 Q-27 -90 -19 -106 Z" {...shade} />
      <path d="M-46 -92 Q-38 -98 -33 -90 L-32 -82 Q-38 -77 -45 -81 Z" fill="#17212c" />
      {/* head */}
      <path d="M-7 -130 H7 V-117 Q0 -113 -7 -117 Z" fill="#b97f5c" />
      <path d="M-9.500 -142 Q-9.500 -126 -4 -122.500 Q0 -120.500 4 -122.500 Q9.500 -126 9.500 -142 Z" fill="#dba380" />
      <path d="M3 -142 H9.500 Q9.500 -126 4 -122.500 Q2 -121.500 0 -121.500 Q4 -130 3 -142 Z" {...shade} opacity="0.13" />
      {sum >= 2
        ? <path d="M-10 -133 Q0 -129 10 -133 Q11 -121 13 -117 Q0 -109 -13 -117 Q-11 -121 -10 -133 Z" fill="#2b3948" />
        : <path d="M-3 -126.500 Q0 -125.500 3.500 -126.800" stroke="#8a513a" strokeWidth="1.2" fill="none" strokeLinecap="round" />}
      {helmet
        ? <g><path d="M-12 -138 Q-13 -157 0 -157 Q13 -157 12 -138 L11 -128 H8 V-139 H-8 V-128 H-11 Z" fill={lid} /><path d="M3 -156.800 Q13 -156 12 -138 L11 -128 H8 V-139 H6 Q7 -150 3 -156.800 Z" {...shade} /><path d="M-5 -152 Q-3 -154 0 -154 M-7 -148 Q-4 -150.500 0 -150.500" stroke="#0a1624" strokeWidth="1.4" opacity="0.4" fill="none" strokeLinecap="round" /></g>
        : <g><path d="M-10.500 -141 Q-11.500 -156 0 -156 Q11.500 -156 10.500 -141 Z" fill="#2f4a66" /><path d="M-11 -146 Q0 -149 11 -146 V-139.500 Q0 -142.500 -11 -139.500 Z" fill="#3d6083" /><path d="M4 -155.500 Q11.500 -154 10.500 -141 L6 -141.800 Q7 -150 4 -155.500 Z" {...shade} /></g>}
      {sum >= 2
        ? <g><path d="M-12 -138.500 H12 V-134.500 H-12 Z" fill="#17212c" /><path d="M-9.500 -141.500 Q0 -144 9.500 -141.500 Q11.500 -137 8.500 -131.500 Q4.500 -129.500 1.500 -132.500 Q0 -133.500 -1.500 -132.500 Q-4.500 -129.500 -8.500 -131.500 Q-11.500 -137 -9.500 -141.500 Z" fill={gold ? GOLD : '#e8743b'} stroke="#17212c" strokeWidth="1.6" /><path d="M-7 -139.500 L-2 -140.500 L-6 -133 L-8 -134 Z" fill="#fff" opacity="0.5" /></g>
        : <g fill="#17212c"><path d="M-9 -137.500 H9 V-136 H-9 Z" /><path d="M-8 -137.500 H-1.200 Q-1 -132.500 -4.500 -132.300 Q-8 -132.500 -8 -137.500 Z M1.200 -137.500 H8 Q8 -132.500 4.500 -132.300 Q1 -132.500 1.200 -137.500 Z" /></g>}
    </g>
  )
}

/** A peak with a sunlit and a shaded face, and snow down to the ridge lines. */
const Peak = ({ x, y, w, l, r, base }: { x: number; y: number; w: number; l: number; r: number; base: number }) => (
  <g>
    <path d={`M${x - l} ${base} L${x - l * 0.45} ${y + (base - y) * 0.42} L${x} ${y} L${x + w * 0.1} ${y + (base - y) * 0.45} L${x - w * 0.06} ${base} Z`} fill="#7c98b3" />
    <path d={`M${x} ${y} L${x + r * 0.5} ${y + (base - y) * 0.44} L${x + r} ${base} H${x - w * 0.06} L${x + w * 0.1} ${y + (base - y) * 0.45} Z`} fill="#4c6784" />
    <path d={`M${x} ${y} L${x - l * 0.45} ${y + (base - y) * 0.42} L${x - l * 0.3} ${y + (base - y) * 0.4} L${x - l * 0.26} ${y + (base - y) * 0.56} L${x - l * 0.12} ${y + (base - y) * 0.38} L${x + w * 0.04} ${y + (base - y) * 0.5} L${x + w * 0.05} ${y + (base - y) * 0.2} Z`} fill="#f1f7fb" />
    <path d={`M${x} ${y} L${x + r * 0.38} ${y + (base - y) * 0.34} L${x + r * 0.24} ${y + (base - y) * 0.32} L${x + r * 0.2} ${y + (base - y) * 0.46} L${x + w * 0.09} ${y + (base - y) * 0.34} L${x + w * 0.05} ${y + (base - y) * 0.2} Z`} fill="#b4c9da" />
  </g>
)

export function MountainWorld({ levels, jacket, onSkier, label }: { levels: Levels; jacket?: string; onSkier?: () => void; label: string }) {
  const trails = ['touring', 'freeride', 'piste', 'care', 'freestyle'] as Trail[]
  return (
    <svg className="world" viewBox="0 0 400 310" role="img" aria-label={label}>
      <defs>
        <linearGradient id="w-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f4773" /><stop offset="0.4" stopColor="#6f9cc2" /><stop offset="0.72" stopColor="#f3c9a5" /></linearGradient>
        <radialGradient id="w-sun"><stop offset="0" stopColor="#fff3d6" stopOpacity="0.95" /><stop offset="0.25" stopColor="#ffe0ad" stopOpacity="0.5" /><stop offset="1" stopColor="#ffd9a0" stopOpacity="0" /></radialGradient>
        <linearGradient id="w-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dbe8f1" /><stop offset="1" stopColor="#f6fafd" /></linearGradient>
      </defs>
      <rect width="400" height="310" fill="url(#w-sky)" />
      <circle cx="146" cy="120" r="90" fill="url(#w-sun)" />
      <path d="M0 176 L40 138 L76 162 L122 116 L160 150 L214 112 L262 152 L300 124 L352 158 L400 128 V240 H0 Z" fill="#a9bccd" opacity="0.75" />
      <Peak x={84} y={70} w={100} l={92} r={80} base={232} />
      <Peak x={330} y={80} w={100} l={78} r={92} base={232} />
      <Peak x={206} y={40} w={120} l={98} r={88} base={236} />
      <path d="M0 212 Q90 180 200 208 T400 202 V310 H0 Z" fill="url(#w-snow)" />
      <path d="M0 262 Q110 230 220 252 T400 250 V310 H0 Z" fill="#f9fcfe" />
      <path d="M0 262 Q110 230 220 252 T400 250" fill="none" stroke="#c9dae7" strokeWidth="1.2" />
      {trails.map((t) => (
        <g key={t}>
          {PIECES[t].slice(0, levels[t]).map((x) => <g key={x.name} className="piece">{x.art}</g>)}
          {levels[t] < 5 && <g opacity="0.24">{PIECES[t][levels[t]].art}</g>}
        </g>
      ))}
      <g transform="translate(180 302) scale(0.72)" onClick={onSkier} style={{ cursor: onSkier ? 'pointer' : undefined }}><rect x="-52" y="-172" width="104" height="178" fill="transparent" /><Skier levels={levels} jacket={jacket} /></g>
    </svg>
  )
}
