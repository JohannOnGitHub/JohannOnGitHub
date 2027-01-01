// Your skier, drawn from what he or she wears (data/wardrobe.ts). Flat poster style: light from the
// left, one shade per surface. Feet at 0,0; the head is at about y -135.
import { useId, type ReactNode } from 'react'
import { COLORS, type ColorSlot, type Worn } from '../data/wardrobe'

export const SKIER_BOX = '-64 -178 128 186'
const INK = '#17212c', METAL = '#8f9dab'
const TORSO = 'M-11 -121 Q0 -112 11 -121 L20 -116 Q25 -92 22 -66 Q0 -60 -22 -66 Q-25 -92 -20 -116 Z'
const SLIM = 'M-11 -121 Q0 -112 11 -121 L19 -116 Q20 -92 17 -68 Q0 -63 -17 -68 Q-20 -92 -19 -116 Z'
const COAT = 'M-11 -121 Q0 -112 11 -121 L20 -116 Q25 -92 24 -70 L29 -36 Q14 -31 2 -35 L0 -60 L-2 -35 Q-15 -31 -29 -36 L-24 -70 Q-25 -92 -20 -116 Z'
const ARM_R = 'M13 -119 Q24 -117 28 -104 Q34 -90 34 -76 L23 -74 Q21 -88 16 -98 Z'
const ARM_L = 'M-13 -119 Q-25 -117 -31 -104 Q-36 -96 -43 -91 L-37 -80 Q-27 -85 -18 -97 Z'
const YOKE = 'M-11 -121 Q0 -112 11 -121 L20 -116 Q22 -107 22.5 -99 Q0 -91 -22.5 -99 Q-22 -107 -20 -116 Z'

export function Skier({ worn: w }: { worn: Worn }) {
  const uid = useId().replace(/\W/g, '')
  const url = (x: string) => `url(#${x}${uid})`
  const col = (s: ColorSlot) => (w.colors[s] === 'gold' ? url('gold') : COLORS.find((c) => c.id === w.colors[s])?.hex ?? '#43505e')
  const jacket = col('jacket'), accent = col('accent'), has = (x: string) => w.extras.includes(x)
  const printed = !['plain', 'block'].includes(w.print)
  const cloth = printed ? url('print') : jacket, sleeve = w.print === 'block' ? accent : cloth
  const shade = (o = 0.2) => ({ fill: '#0a1624', opacity: o })
  const line = (o = 0.45) => ({ stroke: '#0a1624', opacity: o, fill: 'none', strokeLinecap: 'round' as const })
  const torso = w.jacket === 'suit' ? SLIM : w.jacket === 'coat' ? COAT : TORSO
  const covered = w.head === 'fullface'
  const hairColor = { long: '#3a2a20', blond: '#d9b36a', braids: '#3a2a20', red: '#a8482a' }[w.hair]

  return (
    <g>
      <defs>
        <linearGradient id={`gold${uid}`} gradientUnits="userSpaceOnUse" x1="-40" y1="-160" x2="40" y2="0"><stop offset="0" stopColor="#f7dd8d" /><stop offset="0.45" stopColor="#dca431" /><stop offset="0.6" stopColor="#f3d070" /><stop offset="1" stopColor="#b97f1b" /></linearGradient>
        <linearGradient id={`mir${uid}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#59d6e8" /><stop offset="0.5" stopColor="#6a6ff0" /><stop offset="1" stopColor="#ef5da8" /></linearGradient>
        <radialGradient id={`glow${uid}`}><stop offset="0" stopColor="#ffdf8f" stopOpacity="0.95" /><stop offset="1" stopColor="#ffc24d" stopOpacity="0" /></radialGradient>
        {w.print === 'aurora'
          ? <linearGradient id={`print${uid}`} gradientUnits="userSpaceOnUse" x1="-35" y1="-122" x2="30" y2="-60"><stop offset="0" stopColor="#173a6b" /><stop offset="0.35" stopColor="#1fa58f" /><stop offset="0.65" stopColor="#7be0a1" /><stop offset="1" stopColor="#7a45c9" /></linearGradient>
          : printed && <pattern id={`print${uid}`} patternUnits="userSpaceOnUse" width="24" height="24"><rect width="24" height="24" fill={jacket} />{PRINTS[w.print]?.(accent)}</pattern>}
      </defs>

      <Aura kind={w.aura} glow={url('glow')} />
      <ellipse cx="2" cy="1" rx="42" ry="4.5" fill="#0e2742" opacity="0.22" />
      {has('cape') && <g><path d="M-15 -119 Q-34 -70 -36 -14 Q-16 -4 4 -11 Q24 -4 38 -16 Q34 -72 15 -119 Z" fill={accent} /><path d="M6 -115 Q14 -60 4 -11 Q24 -4 38 -16 Q34 -72 15 -119 Z" {...shade()} /></g>}
      <Skis kind={w.skis} color={col('skis')} />

      {has('axe') && <path d="M17 -88 L27 -140 L30 -139.500 L20 -87 Z M19 -139 Q28 -148 40 -138 Q30 -141 28 -136 Z" fill={METAL} />}
      {has('pack') && <path d="M-19 -122 Q0 -130 19 -122 L25 -80 H-25 Z" fill="#2c3a33" />}
      {(w.hair === 'long' || w.hair === 'blond') && <path d="M-10 -142 Q-15 -125 -14 -106 Q-7 -101 0 -104 Q8 -101 14 -106 Q15 -125 10 -142 Z" fill={hairColor} />}

      {/* boots and trousers */}
      <path d="M-20 -15 H-5 L-4 -1 Q-4 0 -6 0 H-24 Q-26 0 -25 -3 L-20 -8 Z M5 -15 H20 L20 -8 L26 -3 Q27 0 24 0 H6 Q4 0 4 -1 Z" fill={w.colors.gloves === 'grey' ? '#202b37' : col('gloves')} />
      <path d="M-25 -2.500 H-4 M4 -2.500 H26" stroke={INK} strokeWidth="3" />
      <path d="M-20 -10 H-5 M5 -10 H20" stroke={METAL} strokeWidth="1.6" />
      <Trousers kind={w.pants} fill={col('pants')} accent={accent} shade={shade} line={line} />

      {/* right arm and poles */}
      <path d="M28 -74 L37 0 M31 -74 L42 -1" stroke={METAL} strokeWidth="1.5" /><path d="M33 -7 h8 M38 -8 h8" stroke={INK} strokeWidth="2" />
      <path d={ARM_R} fill={sleeve} /><path d="M19 -116 Q26 -113 28 -104 Q34 -90 34 -76 L29 -75 Q28 -94 19 -116 Z" {...shade()} />

      {/* jacket */}
      <path d="M-12 -126 Q0 -116 12 -126 L16 -118 Q0 -106 -16 -118 Z" fill={w.jacket === 'flannel' ? cloth : '#0a1624'} />
      <path d={torso} fill={cloth} />
      {w.print === 'block' && <path d={YOKE} fill={accent} />}
      <JacketCut kind={w.jacket} accent={accent} shade={shade} line={line} gold={url('gold')} />
      {w.jacket === 'suit'
        ? <path d="M8 -119 L19 -116 Q20 -92 17 -68 Q13 -66 9 -65.500 Q14 -92 8 -119 Z" {...shade()} />
        : w.jacket === 'coat' ? <path d="M8 -119 L20 -116 Q25 -92 24 -70 L29 -36 Q22 -33 14 -33 Q18 -80 8 -119 Z" {...shade()} />
          : <path d="M8 -119 L20 -116 Q25 -92 22 -66 Q16 -64 10 -63.500 Q16 -92 8 -119 Z" {...shade()} />}

      {has('apron') && <g><path d="M-9 -108 H9 L12 -92 Q17 -88 18 -80 L19 -42 Q0 -36 -19 -42 L-18 -80 Q-17 -88 -12 -92 Z" fill="#7a5233" /><path d="M8 -108 H9 L12 -92 Q17 -88 18 -80 L19 -42 Q14 -40 9 -39 Q12 -76 8 -108 Z" {...shade(0.18)} /><path d="M-8 -108 L-11 -120 M8 -108 L11 -120" stroke="#5b3b23" strokeWidth="2.4" /><path d="M-11 -74 H11 V-58 H-11 Z M0 -74 V-58" stroke="#5b3b23" strokeWidth="1.4" fill="none" /></g>}
      {has('bib') && <g><path d="M-15 -113 L-12 -109 H12 L15 -113 L17 -84 Q0 -80 -17 -84 Z" fill="#f4f7fa" /><path d="M8 -109 H12 L15 -113 L17 -84 Q14 -83 10 -82.500 Z" {...shade(0.12)} /><path d="M-16.600 -89 Q0 -85 16.600 -89 L17 -84 Q0 -80 -17 -84 Z" fill={accent} /><text x="0" y="-92.500" textAnchor="middle" fontFamily="Barlow Condensed, Arial Narrow, sans-serif" fontSize="17" fontWeight="700" fill={INK}>{w.number}</text></g>}
      {has('pack') && <g><path d="M-16 -118 Q-20 -98 -18 -80 M16 -118 Q20 -98 18 -80" stroke="#2c3a33" strokeWidth="4.500" fill="none" /><path d="M-17 -111 H17" stroke="#2c3a33" strokeWidth="1.800" /><path d="M-21.500 -104 h5 v8 h-5 z" fill="#e5392f" /></g>}
      {has('pins') && <g>{Array.from({ length: Math.min(8, w.runs) }, (_, i) => <circle key={i} cx={-17 + (i % 4) * 4.6} cy={-71.500 - Math.floor(i / 4) * 4.600} r="1.900" fill={['#e0ab35', '#eef2f5', '#59d6e8', '#ef5da8'][i % 4]} stroke="#0a1624" strokeWidth="0.500" />)}</g>}
      {has('medal') && <g><path d="M-8 -119 L0 -97 L8 -119" stroke="#2767ad" strokeWidth="2.600" fill="none" /><circle cx="0" cy="-94" r="5" fill={url('gold')} stroke="#a87718" strokeWidth="0.800" /></g>}
      {has('rope') && <g fill="none"><path d="M-17 -70 C-27 -62 -26 -42 -18 -40 C-10 -42 -9 -62 -17 -70 Z M-15 -69 C-22 -60 -21 -44 -16 -42 C-9 -45 -7 -60 -15 -69 Z" stroke="#2f8a5a" strokeWidth="3.400" /><path d="M-22 -58 H-9" stroke="#bfe3cd" strokeWidth="3.600" /></g>}
      {has('pouch') && <g><path d="M-22 -70 Q0 -64 22 -70" stroke="#5d412d" strokeWidth="3.600" fill="none" /><path d="M7 -69 h11 l-1 12 h-9 z" fill="#8c6546" /><path d="M10 -69 v-7 M14 -69 v-5" stroke="#d9e2ea" strokeWidth="1.800" /></g>}

      {/* left arm, around the skis, and gloves */}
      <path d={ARM_L} fill={sleeve} /><path d="M-18 -97 Q-27 -85 -37 -80 L-39 -83.500 Q-27 -90 -19 -106 Z" {...shade()} />
      {w.jacket === 'puffer' && <path d="M-27 -110 L-18 -101 M-34 -99 L-25 -89 M29 -101 L18 -97 M33 -88 L22 -85" {...line(0.35)} strokeWidth="1.600" />}
      <g fill={w.colors.gloves === 'grey' ? INK : col('gloves')}><path d="M-46 -92 Q-38 -98 -33 -90 L-32 -82 Q-38 -77 -45 -81 Z" /><path d="M23 -76 L35 -78 Q37 -68 31 -65 Q24 -65 23 -76 Z" /></g>

      {/* head */}
      <path d="M-7 -130 H7 V-117 Q0 -113 -7 -117 Z" fill={w.skin} /><path d="M-7 -124 H7 V-117 Q0 -113 -7 -117 Z" {...shade(0.18)} />
      {w.hair === 'short' && ['headband', 'cap'].includes(w.head) && <path d="M-10.500 -136 Q-12 -154 0 -154 Q12 -154 10.500 -136 Z" fill="#3a2a20" />}
      <path d="M-9.500 -142 Q-9.500 -126 -4 -122.500 Q0 -120.500 4 -122.500 Q9.500 -126 9.500 -142 Z" fill={w.skin} />
      <path d="M3 -142 H9.500 Q9.500 -126 4 -122.500 Q2 -121.500 0 -121.500 Q4 -130 3 -142 Z" {...shade(0.13)} />
      {!covered && <Face kind={w.face} accent={accent} />}
      <Head kind={w.head} fill={col('head')} accent={accent} hair={hairColor ?? '#3a2a20'} shade={shade} line={line} />
      {(w.hair === 'braids' || w.hair === 'red') && <g stroke={hairColor} strokeWidth="5" strokeLinecap="round" fill="none"><path d="M-10 -131 Q-14 -120 -12 -103 M10 -131 Q14 -120 12 -103" strokeDasharray="1 5" /><path d="M-10 -131 Q-14 -120 -12 -103 M10 -131 Q14 -120 12 -103" strokeWidth="3" /></g>}
      <Eyes kind={w.eyes} mirror={url('mir')} />
      {covered && <g><path d="M-12 -132 Q-12 -119 0 -117 Q12 -119 12 -132 L8 -130 Q0 -126 -8 -130 Z" fill={col('head')} /><path d="M3 -117.600 Q12 -119 12 -132 L8 -130 Q5 -128.500 3 -128 Z" {...shade()} /><path d="M-4 -122.500 H4 M-3 -120.300 H3" {...line(0.6)} strokeWidth="1.100" /></g>}
      {has('phones') && <g><path d="M-12.500 -137 Q-14 -158.500 0 -158.500 Q14 -158.500 12.500 -137" stroke={INK} strokeWidth="2.600" fill="none" /><rect x="-16" y="-141" width="5.500" height="11" rx="2.600" fill={accent} /><rect x="10.500" y="-141" width="5.500" height="11" rx="2.600" fill={accent} /></g>}
      <Friend kind={w.friend} />
    </g>
  )
}

const PRINTS: Record<string, (a: string) => ReactNode> = {
  camo: () => <g fill="#0a1624" opacity="0.3"><path d="M2 3 q6 -4 9 1 t8 3 q-2 5 -8 3 t-9 -2 z M14 15 q5 -3 8 1 q2 4 -3 5 t-7 -3 z" /><path d="M1 15 q4 -2 6 2 q0 4 -4 4 t-2 -6 z" fill="#fff" opacity="0.9" /></g>,
  stripes: (a) => <path d="M-6 30 L30 -6 M-18 18 L18 -18 M6 42 L42 6" stroke={a} strokeWidth="5" />,
  plaid: (a) => <g><path d="M6 0 V24 M18 0 V24" stroke="#0a1624" strokeWidth="4" opacity="0.28" /><path d="M0 6 H24 M0 18 H24" stroke="#0a1624" strokeWidth="4" opacity="0.28" /><path d="M12 0 V24 M0 12 H24" stroke={a} strokeWidth="1.200" /></g>,
  topo: (a) => <g stroke={a} strokeWidth="0.900" fill="none"><path d="M0 5 Q6 0 12 5 T24 5 M0 11 Q6 6 12 11 T24 11 M0 17 Q6 12 12 17 T24 17 M0 23 Q6 18 12 23 T24 23" /><path d="M9 9 q3 -3 6 0 q-3 3 -6 0z" /></g>,
  splash: (a) => <g><g fill={a}><circle cx="6" cy="7" r="4" /><circle cx="12" cy="4" r="1.600" /><circle cx="17" cy="17" r="3" /></g><g fill="#59d6e8"><circle cx="17" cy="7" r="2.600" /><circle cx="5" cy="18" r="2.200" /></g><g fill="#ef5da8"><circle cx="11" cy="13" r="2" /><circle cx="22" cy="21" r="1.800" /></g></g>,
  stars: () => <g fill="#fff"><circle cx="4" cy="5" r="0.900" /><circle cx="14" cy="3" r="0.600" /><circle cx="20" cy="11" r="1.100" /><circle cx="9" cy="14" r="0.700" /><circle cx="17" cy="20" r="0.800" /><path d="M5 20 l1 -2.500 l1 2.500 l2.500 1 l-2.500 1 l-1 2 l-1 -2 l-2.500 -1 z" opacity="0.9" /></g>,
}

type Ink = { shade: (o?: number) => object; line: (o?: number) => object }
function JacketCut({ kind, accent, shade, line, gold }: Ink & { kind: string; accent: string; gold: string }) {
  const pockets = <path d="M-17 -78 L-8 -82 M8 -82 L17 -78" {...line()} strokeWidth="1.6" />, zip = <path d="M0 -115 V-62" {...line(0.5)} strokeWidth="1.3" />
  switch (kind) {
    case 'puffer': return <g><path d="M-22 -106 Q0 -98 22 -106 M-23.500 -96 Q0 -88 23.500 -96 M-24 -86 Q0 -78 24 -86 M-23.500 -76 Q0 -68 23.500 -76" {...line(0.38)} strokeWidth="2" /><path d="M-11 -124 Q0 -115 11 -124 L10 -117 Q0 -109 -10 -117 Z" {...shade(0.3)} />{zip}</g>
    case 'flannel': return <g><path d="M-16 -118 V-65 M-9 -120 V-63 M9 -120 V-63 M16 -118 V-65" {...line(0.22)} strokeWidth="3" /><path d="M-22 -106 H22 M-24 -92 H24 M-23 -78 H23" {...line(0.22)} strokeWidth="3" /><path d="M0 -114 V-62" {...line(0.5)} strokeWidth="1.3" /><g fill="#eef2f5"><circle cx="2.500" cy="-104" r="1" /><circle cx="2.500" cy="-92" r="1" /><circle cx="2.500" cy="-80" r="1" /></g></g>
    case 'anorak': return <g><path d="M0 -115 V-96" {...line(0.6)} strokeWidth="1.500" /><path d="M-16 -92 H16 L18 -73 Q0 -68 -18 -73 Z" {...shade(0.2)} /><path d="M-16 -92 H16" {...line(0.5)} strokeWidth="1.500" /><path d="M-4 -115 V-106 M4 -115 V-106" stroke="#eef2f5" strokeWidth="1.300" /></g>
    case 'pro': return <g><path d={YOKE} {...shade(0.22)} /><path d="M-15 -117 L-13 -64 M15 -117 L13 -64" stroke={accent} strokeWidth="1.800" /><path d="M-9 -103 H-3 V-93 H-9 Z" stroke={accent} strokeWidth="1.400" fill="none" />{zip}{pockets}</g>
    case 'retro': return <g><path d="M-22.500 -100 L0 -86 L22.500 -100 L23.500 -90 L0 -76 L-23.500 -90 Z" fill={accent} /><path d="M-23.500 -90 L0 -76 L23.500 -90 L23.500 -83 L0 -69 L-23.500 -83 Z" fill="#eef2f5" /><path d="M-20 -116 L-11 -121 L-6 -117 L-20 -109 Z M20 -116 L11 -121 L6 -117 L20 -109 Z" fill="#59d6e8" />{zip}</g>
    case 'suit': return <g><path d="M-19 -116 L-11 -121 L-8 -118.500 Q-12 -92 -10 -65 L-17 -68 Q-20 -92 -19 -116 Z M19 -116 L11 -121 L8 -118.500 Q12 -92 10 -65 L17 -68 Q20 -92 19 -116 Z" fill={accent} /><path d="M0 -114 V-64" {...line(0.5)} strokeWidth="1.200" /></g>
    case 'coat': return <g><path d="M-3 -115 L-2 -35 M3 -115 L2 -35" stroke={gold} strokeWidth="2" fill="none" /><path d="M-29 -36 Q-15 -31 -2 -35 M2 -35 Q14 -31 29 -36" stroke={gold} strokeWidth="2.600" fill="none" /><path d="M-11 -124 Q0 -113 11 -124 L16 -113 L4 -101 L0 -110 L-4 -101 L-16 -113 Z" {...shade(0.35)} /><g fill={gold}><circle cx="-7" cy="-92" r="1.500" /><circle cx="-7" cy="-80" r="1.500" /><circle cx="7" cy="-92" r="1.500" /><circle cx="7" cy="-80" r="1.500" /></g></g>
    default: return <g><path d={YOKE} {...shade(0.14)} />{zip}{pockets}</g>
  }
}

function Trousers({ kind, fill, accent, shade, line }: Ink & { kind: string; fill: string; accent: string }) {
  const regular = <g><path d="M-18 -76 H18 Q23 -44 23 -12 Q13 -8 4 -12 L1 -52 L-3 -12 Q-13 -8 -22 -12 Q-22 -44 -18 -76 Z" fill={fill} /><path d="M6 -76 H18 Q23 -44 23 -12 Q18 -10 13 -10 Q16 -44 6 -76 Z M-9 -50 L-3 -46 L-3 -12 Q-6 -10 -9 -10 Z M-20 -42 L-12 -38 L-21 -35 Z M8 -40 L18 -36 L9 -33 Z" {...shade()} /></g>
  if (kind === 'wide') return <g><path d="M-20 -76 H20 Q28 -44 30 -7 Q16 -3 4 -7 L1 -46 L-3 -7 Q-16 -3 -29 -7 Q-27 -44 -20 -76 Z" fill={fill} /><path d="M7 -76 H20 Q28 -44 30 -7 Q24 -5 18 -5 Q20 -44 7 -76 Z M-10 -48 L-3 -42 L-3 -7 Q-7 -5 -11 -5 Z M-26 -30 L-14 -25 L-27 -21 Z M9 -28 L24 -23 L10 -19 Z" {...shade()} /></g>
  if (kind === 'slim') return <g><path d="M-16 -76 H16 Q20 -46 16 -12 H6 L1 -56 L-5 -12 H-16 Q-19 -46 -16 -76 Z" fill={fill} /><path d="M6 -76 H16 Q20 -46 16 -12 H11 Q14 -46 6 -76 Z" {...shade()} /><path d="M-16.500 -60 Q-18 -40 -14.500 -12 M16.500 -60 Q18 -40 14.500 -12" stroke={accent} strokeWidth="2.600" fill="none" /></g>
  return (
    <g>
      {regular}
      {kind === 'cargo' && <g><path d="M-21 -46 H-11 V-30 H-21.500 Z M11 -46 H21 L22 -30 H11 Z" {...shade(0.22)} /><path d="M-21 -42 H-11 M11 -42 H21" {...line()} strokeWidth="1.500" /></g>}
      {kind === 'bibs' && <g><path d="M-20 -60 L-20.500 -16 M20.500 -60 L21 -16" stroke={accent} strokeWidth="2.200" /><path d="M-19 -34 Q-12 -30 -4 -33 L-4 -22 Q-13 -18 -20 -22 Z M5 -33 Q13 -30 21 -34 L21.500 -22 Q13 -18 5 -22 Z" {...shade(0.25)} /></g>}
    </g>
  )
}

function Skis({ kind, color }: { kind: string; color: string }) {
  const strap = <path d="M-46 -74 h13 v13 h-13 z" fill={INK} />
  if (kind === 'race') return <g><path d="M-36 0 V-156 Q-36 -166 -31 -170 V0 Z" fill={INK} /><path d="M-42 0 V-156 Q-42 -166 -36.500 -170 V0 Z" fill={color} /><path d="M-42 -132 H-36.500 V-96 H-42 Z M-42 -44 H-36.500 V-14 H-42 Z" fill="#eef2f5" /><path d="M-42 -126 L-36.500 -120 M-42 -118 L-36.500 -112 M-42 -110 L-36.500 -104" stroke={INK} strokeWidth="1.800" />{strap}</g>
  if (kind === 'twin') return <g><path d="M-38 -4 V-152 Q-38 -166 -28 -171 Q-29 -160 -30 -150 V-4 Q-30 2 -25 4 Q-36 5 -38 -4 Z" fill={INK} /><path d="M-45 -4 V-150 Q-45 -165 -35 -170 Q-36 -159 -36.500 -150 V-4 Q-36.500 2 -32 4 Q-43 5 -45 -4 Z" fill={color} /><g fill="#eef2f5"><circle cx="-41" cy="-138" r="2.600" /><circle cx="-39" cy="-128" r="1.500" /><path d="M-45 -46 Q-40 -40 -36.500 -48 V-24 Q-41 -18 -45 -26 Z" /></g>{strap}</g>
  if (kind === 'powder') return <g><path d="M-38 -2 Q-36 -70 -39 -146 Q-39 -166 -32 -170 Q-25 -164 -26 -146 Q-29 -70 -27 -2 Q-32 3 -38 -2 Z" fill={INK} /><path d="M-48 -2 Q-46 -70 -49 -144 Q-49 -165 -42 -169 Q-35 -164 -35 -144 Q-38 -70 -36 -2 Q-42 3 -48 -2 Z" fill={color} /><path d="M-48.500 -126 L-45 -136 L-42 -130 L-39 -140 L-35.500 -126 V-116 H-48.300 Z" fill="#eef2f5" /><path d="M-47 -42 Q-42 -48 -37 -42 M-47 -35 Q-42 -41 -37 -35 M-47 -28 Q-42 -34 -37 -28" stroke="#eef2f5" strokeWidth="1.800" fill="none" />{strap}</g>
  if (kind === 'light') return <g><path d="M-37 0 V-148 Q-37 -161 -30 -166 V0 Z" fill="#d9e2ea" /><path d="M-43 0 V-148 Q-43 -161 -36 -165 V0 Z" fill="#eef2f5" /><path d="M-43 -100 L-36 -108 V0 H-43 Z" fill={color} /><path d="M-41.500 -4 V-96" stroke={INK} strokeWidth="1" opacity="0.4" />{strap}</g>
  if (kind === 'wood') return <g><path d="M-38 0 V-150 Q-38 -163 -30 -169 V0 Z" fill="#6a4023" /><path d="M-45 0 V-150 Q-45 -163 -36.500 -168 V0 Z" fill="#c08a52" /><path d="M-43 -2 Q-41 -60 -43 -110 T-40 -156 M-40 -2 Q-38 -50 -40 -96 T-38 -150" stroke="#8d5d31" strokeWidth="1" fill="none" /><path d="M-45 -112 H-36.500 V-106 H-45 Z M-45 -34 H-36.500 V-28 H-45 Z" fill={color} />{strap}</g>
  return <g><path d="M-38 0 V-150 Q-38 -163 -31 -169 Q-30 -160 -30 -150 V0 Z" fill={INK} /><path d="M-44 0 V-150 Q-44 -163 -37 -168 Q-35.500 -160 -35.500 -150 V0 Z" fill="#d9e2ea" /><path d="M-44 -128 L-35.500 -138 V-120 L-44 -110 Z M-44 -50 L-35.500 -60 V-30 L-44 -20 Z" fill={color} />{strap}</g>
}

function Head({ kind, fill, accent, hair, shade, line }: Ink & { kind: string; fill: string; accent: string; hair: string }) {
  const lid = <g><path d="M-12 -138 Q-13 -157 0 -157 Q13 -157 12 -138 L11 -128 H8 V-139 H-8 V-128 H-11 Z" fill={fill} /><path d="M3 -156.800 Q13 -156 12 -138 L11 -128 H8 V-139 H6 Q7 -150 3 -156.800 Z" {...shade()} /></g>
  const vents = <path d="M-5 -152 Q-3 -154 0 -154 M-7 -148 Q-4 -150.500 0 -150.500" {...line(0.4)} strokeWidth="1.400" />
  const knit = <g><path d="M-10.500 -141 Q-11.500 -156 0 -156 Q11.500 -156 10.500 -141 Z" fill={fill} /><path d="M-11 -146 Q0 -149 11 -146 V-139.500 Q0 -142.500 -11 -139.500 Z" fill={fill} /><path d="M-11 -146 Q0 -149 11 -146 V-139.500 Q0 -142.500 -11 -139.500 Z" fill="#fff" opacity="0.16" /><path d="M4 -155.500 Q11.500 -154 10.500 -141 L6 -141.800 Q7 -150 4 -155.500 Z" {...shade()} /></g>
  switch (kind) {
    case 'headband': return <g><path d="M-10 -140 Q-11.500 -155 0 -155 Q11.500 -155 10 -140 Z" fill={hair} /><path d="M-10.500 -147 Q0 -150 10.500 -147 V-140.500 Q0 -143.500 -10.500 -140.500 Z" fill={fill} /></g>
    case 'cap': return <g><path d="M-10.500 -141 Q-11 -155 0 -155 Q11 -155 10.500 -141 Z" fill={fill} /><path d="M4 -154.500 Q11 -153 10.500 -141 H6 Q7 -150 4 -154.500 Z" {...shade()} /><path d="M-11 -142 Q0 -147 11 -142 Q14 -138.500 9 -138.800 Q0 -142 -9 -138.800 Q-14 -138.500 -11 -142 Z" fill={fill} /><path d="M-11 -142 Q0 -147 11 -142 Q14 -138.500 9 -138.800 Q0 -142 -9 -138.800 Q-14 -138.500 -11 -142 Z" {...shade(0.3)} /><path d="M-3 -151 L0 -147 L3 -151 Z" fill={accent} /></g>
    case 'trapper': return <g><path d="M-11 -142 Q-11 -156 0 -156 Q11 -156 11 -142 Z" fill={fill} /><path d="M5 -155 Q11 -153 11 -142 H7 Z" {...shade()} /><path d="M-13 -147 Q0 -151 13 -147 Q14 -141 12 -139 Q0 -143 -12 -139 Q-14 -141 -13 -147 Z M-13 -142 Q-16 -128 -11 -122 Q-7 -124 -8 -140 Z M13 -142 Q16 -128 11 -122 Q7 -124 8 -140 Z" fill="#cdb497" /><path d="M13 -142 Q16 -128 11 -122 Q8 -123 8 -130 Z" {...shade(0.18)} /></g>
    case 'helmet': return <g>{lid}{vents}</g>
    case 'race': return <g>{lid}<path d="M-3 -157 H3 L4 -140 H-4 Z" fill={accent} /><path d="M-11 -129 Q-10 -120 0 -119 M11 -129 Q10 -120 0 -119" stroke={fill} strokeWidth="2.400" fill="none" /></g>
    case 'fullface': return <g>{lid}<path d="M-13 -145 Q0 -152 13 -145 L16 -148 Q0 -158 -16 -148 Z" fill={accent} />{vents}</g>
    case 'mohawk': return <g><path d="M-3 -155 L-6 -163 L-1.500 -160 L0 -169 L1.500 -160 L6 -163 L3 -155 Z M-4 -150 L-8 -157 L-2 -156 Z M4 -150 L8 -157 L2 -156 Z" fill={accent} />{lid}<path d="M-2.500 -157 H2.500 V-141 H-2.500 Z" fill={accent} /></g>
    case 'lamp': return <g>{knit}<path d="M-11 -149 Q0 -152 11 -149" stroke={INK} strokeWidth="2.400" fill="none" /><rect x="-4" y="-153" width="8" height="6" rx="2" fill={INK} /><circle cx="0" cy="-150" r="2.200" fill="#fff3c4" /><path d="M0 -150 L-20 -172 H20 Z" fill="#fff3c4" opacity="0.28" /></g>
    default: return knit
  }
}

function Eyes({ kind, mirror }: { kind: string; mirror: string }) {
  const band = <path d="M-12 -138.500 H12 V-134.500 H-12 Z" fill={INK} />
  const lens = 'M-9.500 -141.500 Q0 -144 9.500 -141.500 Q11.500 -137 8.500 -131.500 Q4.500 -129.500 1.500 -132.500 Q0 -133.500 -1.500 -132.500 Q-4.500 -129.500 -8.500 -131.500 Q-11.500 -137 -9.500 -141.500 Z'
  const shine = <path d="M-7 -139.500 L-2 -140.500 L-6 -133 L-8 -134 Z" fill="#fff" opacity="0.5" />
  switch (kind) {
    case 'goggles': return <g>{band}<path d={lens} fill="#e8743b" stroke={INK} strokeWidth="1.600" />{shine}</g>
    case 'mirror': return <g>{band}<path d={lens} fill={mirror} stroke="#eef2f5" strokeWidth="1.600" />{shine}</g>
    case 'frameless': return <g>{band}<path d="M-10 -144 Q0 -147 10 -144 Q13.500 -137 10 -130 Q5 -127 1.500 -130.500 Q0 -131.500 -1.500 -130.500 Q-5 -127 -10 -130 Q-13.500 -137 -10 -144 Z" fill="#1f2c3d" /><path d="M-8 -142.500 Q0 -145 8 -142.500 L2 -131 Q0 -132 -2 -131 Q-5 -129 -9 -131 Z" fill="#d84b7a" opacity="0.75" />{shine}</g>
    case 'glacier': return <g><path d="M-10 -137 H10" stroke="#5b3b23" strokeWidth="2.400" /><circle cx="-4.800" cy="-135.500" r="4.400" fill={INK} stroke="#c9ad85" strokeWidth="1.300" /><circle cx="4.800" cy="-135.500" r="4.400" fill={INK} stroke="#c9ad85" strokeWidth="1.300" /><path d="M-7 -137 L-5 -138.500 M2.500 -137 L4.500 -138.500" stroke="#fff" opacity="0.7" /></g>
    case 'visor': return <g><path d="M-10.500 -140.500 H10.500 L10 -133.500 Q0 -131.500 -10 -133.500 Z" fill="#b4f03a" /><path d="M-10.500 -140.500 H10.500 V-138.700 H-10.500 Z" fill="#ef3fa4" /><path d="M-8 -138 L-4 -138 L-6 -133 L-9 -133.400 Z" fill="#fff" opacity="0.5" /></g>
    case 'none': return <g><path d="M-6.500 -138.500 Q-4.500 -140 -2.500 -138.500 M2.500 -138.500 Q4.500 -140 6.500 -138.500" stroke="#2c1e16" strokeWidth="1.400" fill="none" strokeLinecap="round" /><g fill="#1d1611"><ellipse cx="-4.300" cy="-135.300" rx="1.200" ry="1.400" /><ellipse cx="4.300" cy="-135.300" rx="1.200" ry="1.400" /></g><path d="M0.500 -135 L1.500 -130.800 L-0.800 -130.600" stroke="#0a1624" strokeWidth="0.900" opacity="0.35" fill="none" /></g>
    default: return <g fill={INK}><path d="M-9.500 -137.500 H9.500 V-136 H-9.500 Z" /><path d="M-8 -137.500 H-1.200 Q-1 -132.500 -4.500 -132.300 Q-8 -132.500 -8 -137.500 Z M1.200 -137.500 H8 Q8 -132.500 4.500 -132.300 Q1 -132.500 1.200 -137.500 Z" /></g>
  }
}

function Face({ kind, accent }: { kind: string; accent: string }) {
  const mouth = <path d="M-3 -126.500 Q0 -125.500 3.500 -126.800" stroke="#7a4430" strokeWidth="1.200" fill="none" strokeLinecap="round" />
  const beard = 'M-9.500 -136 Q-9 -130 -6 -129.500 Q0 -131.500 6 -129.500 Q9 -130 9.500 -136 Q10.500 -122 5 -117.500 Q0 -114 -5 -117.500 Q-10.500 -122 -9.500 -136 Z'
  switch (kind) {
    case 'gaiter': return <path d="M-10 -133 Q0 -129 10 -133 Q11 -121 13 -117 Q0 -109 -13 -117 Q-11 -121 -10 -133 Z" fill="#2b3948" />
    case 'bandana': return <g><path d="M-10 -133 Q0 -130 10 -133 Q10 -122 0 -109 Q-10 -122 -10 -133 Z" fill={accent} /><g fill="#fff" opacity="0.85"><circle cx="-5" cy="-127" r="0.900" /><circle cx="0" cy="-125" r="0.900" /><circle cx="5" cy="-127" r="0.900" /><circle cx="-2.500" cy="-120" r="0.900" /><circle cx="2.500" cy="-120" r="0.900" /></g></g>
    case 'beard': return <g><path d={beard} fill="#4a3426" /><path d="M-2.500 -126 H3" stroke="#a3604a" strokeWidth="1.200" /></g>
    case 'ice': return <g><path d={beard} fill="#4a3426" /><path d="M-8 -124 L-6.500 -117 L-5 -121 L-3.500 -113.500 L-1.500 -119 L0.500 -112 L2.500 -119 L4.500 -114.500 L6 -121 L8 -124 Q0 -128 -8 -124 Z" fill="#dff1fb" /><path d="M-2.500 -126.500 H3" stroke="#a3604a" strokeWidth="1.200" /></g>
    case 'moustache': return <g>{mouth}<path d="M0 -129.500 Q-3 -131 -5.500 -128.500 Q-7.500 -127 -9 -129 Q-8 -125 -4.500 -126 Q-1.500 -126.500 0 -128 Q1.500 -126.500 4.500 -126 Q8 -125 9 -129 Q7.500 -127 5.500 -128.500 Q3 -131 0 -129.500 Z" fill="#4a3426" /></g>
    default: return mouth
  }
}

function Friend({ kind }: { kind: string }) {
  if (kind === 'dog') return <g transform="translate(42 0)"><path d="M-9 0 V-16 Q-10 -28 0 -28 Q11 -27 12 -12 V0 H7 V-9 H-3 V0 Z" fill="#b9713a" /><path d="M5 -25 Q11 -22 12 -12 V0 H7 V-12 Z" {...{ fill: '#0a1624', opacity: 0.18 }} /><path d="M-8 -14 Q-8 -24 -2 -26 V-10 H-8 Z" fill="#f4ece2" /><path d="M12 -13 Q19 -17 17 -25" stroke="#b9713a" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M-13 -38 Q-4 -44 3 -37 Q4 -27 -3 -25 H-12 Q-17 -26 -16 -30 L-12 -32 Z" fill="#b9713a" /><path d="M-16 -30 L-9 -33 L-7 -25 H-12 Q-17 -26 -16 -30 Z" fill="#f4ece2" /><path d="M1 -39 Q7 -36 4 -26 Q0 -28 -1 -36 Z" fill="#7c4620" /><circle cx="-15.500" cy="-30.500" r="1.500" fill={INK} /><circle cx="-8.500" cy="-35" r="1.100" fill={INK} /><path d="M-9 -24 H4 V-20 H-9 Z" fill="#c93a34" /><path d="M-5 -20 h6 v5 h-6 z" fill="#c93a34" /><path d="M-2 -19.500 v4 M-4 -17.500 h4" stroke="#fff" strokeWidth="1.200" /></g>
  if (kind === 'marmot') return <g transform="translate(47 0)"><path d="M-9 0 Q-13 -20 0 -24 Q13 -20 10 0 Z" fill="#93704e" /><path d="M-5 0 Q-7 -14 0 -16 Q7 -14 5 0 Z" fill="#d3b48e" /><path d="M-8 -24 Q-9 -35 0 -35 Q9 -35 8 -24 Q5 -19 0 -19 Q-5 -19 -8 -24 Z" fill="#93704e" /><circle cx="-7" cy="-33" r="2.400" fill="#6b4f35" /><circle cx="7" cy="-33" r="2.400" fill="#6b4f35" /><path d="M-4 -25 Q0 -28 4 -25 Q3 -20 0 -20 Q-3 -20 -4 -25 Z" fill="#d3b48e" /><circle cx="-3.500" cy="-28.500" r="1.100" fill={INK} /><circle cx="3.500" cy="-28.500" r="1.100" fill={INK} /><path d="M-1.300 -25.500 h2.600 l-1.300 1.700 z" fill={INK} /><path d="M-7 -14 Q-2 -11 0 -13 M7 -14 Q2 -11 0 -13" stroke="#6b4f35" strokeWidth="2.600" fill="none" strokeLinecap="round" /></g>
  if (kind === 'chough') return <g transform="translate(30 -119) scale(-0.8 0.8)"><path d="M-9 4 Q-8 -8 2 -10 Q12 -10 12 -1 Q20 4 28 13 Q14 14 6 9 Q-3 11 -9 4 Z" fill="#1a222b" /><path d="M4 -2 Q12 2 20 10 Q10 11 4 6 Z" fill="#33414f" /><path d="M-5 -6 L-14 -4 L-5 -2 Z" fill="#f2b705" /><circle cx="-1" cy="-5.500" r="1.100" fill="#fff" /><path d="M0 9 V14 M4 9 V14" stroke="#d9482b" strokeWidth="1.600" /></g>
  return null
}

function Aura({ kind, glow }: { kind: string; glow: string }) {
  if (kind === 'gold') return <g><circle cx="0" cy="-92" r="86" fill={glow} /><g stroke="#ffd66b" strokeWidth="2" strokeLinecap="round" opacity="0.8">{Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return <path key={i} d={`M${Math.cos(a) * 62} ${-92 + Math.sin(a) * 62} L${Math.cos(a) * 74} ${-92 + Math.sin(a) * 74}`} /> })}</g></g>
  if (kind === 'aurora') return <g fill="none" strokeLinecap="round"><path d="M-58 -60 Q-40 -150 -8 -120 T58 -160" stroke="#48e0a4" strokeWidth="26" opacity="0.35" /><path d="M-58 -90 Q-30 -170 6 -140 T58 -120" stroke="#8a6bf0" strokeWidth="20" opacity="0.35" /><path d="M-56 -40 Q-36 -110 0 -90 T58 -84" stroke="#59d6e8" strokeWidth="16" opacity="0.3" /></g>
  if (kind === 'powder') return <g fill="#fff"><g opacity="0.9"><circle cx="-46" cy="-10" r="15" /><circle cx="-30" cy="-22" r="12" /><circle cx="48" cy="-12" r="15" /><circle cx="34" cy="-28" r="13" /><circle cx="54" cy="-34" r="8" /><circle cx="-56" cy="-32" r="7" /></g><g>{[[-54, -62], [-44, -52], [52, -62], [44, -78], [58, -92], [-58, -96]].map(([x, y]) => <circle key={y + x} cx={x} cy={y} r="2.400" />)}</g></g>
  if (kind === 'sparks') return <g stroke="#ffb13b" strokeWidth="2.200" strokeLinecap="round">{Array.from({ length: 18 }, (_, i) => { const a = -0.15 - (i / 17) * 2.840, r = 44 + (i % 3) * 14; return <path key={i} d={`M${Math.cos(a) * r} ${Math.sin(a) * r - 24} L${Math.cos(a) * (r + 9)} ${Math.sin(a) * (r + 9) - 24}`} stroke={i % 2 ? '#ffb13b' : '#ffe08a'} /> })}</g>
  if (kind === 'lights') return <g><path d="M-60 -178 L-50 -178 L30 6 H-46 Z" fill="#59d6e8" opacity="0.3" /><path d="M60 -178 L50 -178 L-30 6 H46 Z" fill="#ef5da8" opacity="0.3" /><path d="M-6 -178 H6 L40 6 H-40 Z" fill="#ffe08a" opacity="0.25" /></g>
  return null
}
