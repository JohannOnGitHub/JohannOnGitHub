// Flat drawings of gear and clothing for the care and layering guides. Each is a 96 × 96
// SVG with the same light, a soft ground shadow and a two-tone style.
import type { ReactNode } from 'react'

const INK = '#16314f'
const SNOW = '#f4f8fc'

function Art({ children, label, className }: { children: ReactNode; label: string; className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={`art ${className ?? ''}`} role="img" aria-label={label}>
      <ellipse cx="48" cy="88" rx="30" ry="4" fill="#0b2038" opacity="0.12" />
      {children}
    </svg>
  )
}

// ---------- Gear ----------

export const Skis = () => (
  <Art label="A pair of skis">
    <g transform="rotate(-28 48 48)">
      <path d="M40 6c3-2 6 0 6 4l-1 74c0 3-2 5-4 5s-4-2-4-5l-1-74c0-2 1-3 4-4z" fill="#1d6bb8" />
      <path d="M41 30h3l-.2 22h-2.6z" fill="#cfe2f5" />
      <path d="M56 6c3-2 6 0 6 4l-1 74c0 3-2 5-4 5s-4-2-4-5l-1-74c0-2 1-3 4-4z" fill="#2a7fd4" />
      <path d="M57 30h3l-.2 22h-2.6z" fill="#cfe2f5" />
      <rect x="35" y="44" width="12" height="7" rx="2" fill={INK} />
      <rect x="51" y="44" width="12" height="7" rx="2" fill={INK} />
    </g>
  </Art>
)

export const WaxIron = () => (
  <Art label="Waxing iron on a ski base">
    <path d="M6 70h84v8H6z" fill="#2a7fd4" />
    <path d="M6 70h84v3H6z" fill="#9cc3e6" />
    <path d="M24 66h50l-6-14H34c-6 0-10 6-10 14z" fill="#e8eef5" stroke={INK} strokeWidth="2" />
    <rect x="36" y="38" width="28" height="10" rx="5" fill="#e0574c" />
    <rect x="44" y="47" width="4" height="6" fill={INK} />
    <path d="M30 66c4 0 6 3 10 3s6-3 10-3 6 3 10 3 6-3 10-3" stroke="#f2b84b" strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M70 34c2-4 6-4 8-8M76 40c2-4 6-4 8-8" stroke="#9cc3e6" strokeWidth="2" fill="none" strokeLinecap="round" />
  </Art>
)

export const EdgeTool = () => (
  <Art label="Edge tuner on a ski edge">
    <path d="M10 40l76 22-3 9L7 49z" fill="#2a7fd4" />
    <path d="M10 40l76 22-1 3L9 43z" fill="#c7d3df" />
    <rect x="30" y="30" width="30" height="20" rx="3" transform="rotate(16 45 40)" fill="#f2b84b" stroke={INK} strokeWidth="2" />
    <path d="M38 34l14 4" stroke={INK} strokeWidth="2" strokeLinecap="round" transform="rotate(16 45 40)" />
    <path d="M70 20l4 4M78 16l2 6M64 16l2 4" stroke="#9cc3e6" strokeWidth="2" strokeLinecap="round" />
  </Art>
)

export const Boot = () => (
  <Art label="Ski boot">
    <path d="M30 12h30l4 34 14 10c4 3 4 8 4 12v8H18l2-12 4-8z" fill="#1d6bb8" />
    <path d="M30 12h30l2 16H28z" fill="#e0574c" />
    <path d="M18 76h64v6H18z" fill={INK} />
    <rect x="44" y="34" width="20" height="5" rx="2" fill="#e8eef5" />
    <rect x="48" y="46" width="22" height="5" rx="2" fill="#e8eef5" transform="rotate(20 59 48)" />
    <rect x="26" y="22" width="22" height="4" rx="2" fill="#f2b84b" />
  </Art>
)

export const Binding = () => (
  <Art label="Ski binding">
    <rect x="6" y="64" width="84" height="10" rx="3" fill="#2a7fd4" />
    <path d="M12 64v-10c0-4 3-6 7-6h12l4 16z" fill="#e8eef5" stroke={INK} strokeWidth="2" />
    <path d="M60 64l4-20c1-4 4-6 8-6h8c4 0 6 3 6 6v20z" fill="#e8eef5" stroke={INK} strokeWidth="2" />
    <rect x="68" y="46" width="10" height="6" rx="2" fill="#f2b84b" />
    <text x="73" y="51" fontSize="5" textAnchor="middle" fill={INK} fontFamily="monospace" fontWeight="700">8</text>
    <path d="M40 58h20" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    <path d="M84 52l6 -12" stroke="#e0574c" strokeWidth="3" strokeLinecap="round" />
  </Art>
)

export const Skins = () => (
  <Art label="Climbing skins with cheat sheet">
    <path d="M14 18c0-6 8-8 10-2l6 64c0 4-6 6-8 2z" fill="#c2410c" />
    <path d="M30 14c0-6 8-8 10-2l6 64c0 4-6 6-8 2z" fill="#e0574c" />
    <path d="M18 22l4 56M34 18l4 56" stroke="#f6c6a8" strokeWidth="1.5" strokeDasharray="3 3" />
    <rect x="52" y="22" width="30" height="56" rx="4" fill="#e8eef5" stroke={INK} strokeWidth="2" />
    <path d="M58 32h18M58 40h18M58 48h12" stroke="#9cc3e6" strokeWidth="2.5" strokeLinecap="round" />
    <rect x="16" y="8" width="20" height="6" rx="2" fill="#c7d3df" />
  </Art>
)

export const Beacon = () => (
  <Art label="Avalanche transceiver, probe and shovel">
    <rect x="10" y="26" width="32" height="48" rx="10" fill="#f2b84b" stroke={INK} strokeWidth="2" />
    <rect x="16" y="34" width="20" height="14" rx="3" fill={INK} />
    <path d="M20 44l4-6 4 4 4-7" stroke="#5df2b0" strokeWidth="2" fill="none" />
    <circle cx="26" cy="60" r="5" fill="#e0574c" />
    <path d="M50 14v66" stroke="#c7d3df" strokeWidth="4" strokeLinecap="round" />
    <path d="M50 20v6M50 34v6M50 48v6M50 62v6" stroke="#e0574c" strokeWidth="4" />
    <path d="M64 50h18l-2 22c-1 6-13 6-14 0z" fill="#2a7fd4" stroke={INK} strokeWidth="2" />
    <path d="M73 50V18" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    <path d="M67 18h12" stroke={INK} strokeWidth="5" strokeLinecap="round" />
  </Art>
)

export const Helmet = () => (
  <Art label="Helmet and goggles">
    <path d="M14 60c0-24 14-40 34-40s34 16 34 40z" fill="#1d6bb8" />
    <path d="M30 28c6-5 12-7 18-7s12 2 18 7" stroke="#9cc3e6" strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M14 58h68v6H14z" fill={INK} />
    <rect x="22" y="44" width="52" height="18" rx="9" fill="url(#lens)" stroke={INK} strokeWidth="2.5" />
    <defs>
      <linearGradient id="lens" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f2b84b" />
        <stop offset="0.5" stopColor="#e0574c" />
        <stop offset="1" stopColor="#7b4fb0" />
      </linearGradient>
    </defs>
    <path d="M30 50l8-4" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
  </Art>
)

export const Poles = () => (
  <Art label="Ski poles">
    <path d="M34 10l10 74M58 10L50 84" stroke="#c7d3df" strokeWidth="4" strokeLinecap="round" />
    <rect x="28" y="8" width="10" height="20" rx="4" fill={INK} transform="rotate(-8 33 18)" />
    <rect x="56" y="8" width="10" height="20" rx="4" fill={INK} transform="rotate(8 61 18)" />
    <ellipse cx="43" cy="76" rx="8" ry="3" fill="#e0574c" />
    <ellipse cx="51" cy="76" rx="8" ry="3" fill="#e0574c" />
  </Art>
)

export const Storage = () => (
  <Art label="Skis stored on a wall rack">
    <rect x="8" y="12" width="80" height="70" rx="6" fill="#e8eef5" />
    <path d="M8 30h80" stroke="#c7d3df" strokeWidth="3" />
    <rect x="22" y="22" width="6" height="12" rx="2" fill={INK} />
    <rect x="62" y="22" width="6" height="12" rx="2" fill={INK} />
    <path d="M24 34l1 46M30 34l1 46" stroke="#1d6bb8" strokeWidth="5" strokeLinecap="round" />
    <path d="M64 34l1 46M70 34l1 46" stroke="#2a7fd4" strokeWidth="5" strokeLinecap="round" />
    <path d="M22 52h12M62 52h12" stroke="#f2b84b" strokeWidth="3" />
    <circle cx="80" cy="18" r="3" fill="#5df2b0" />
  </Art>
)

export const Dryer = () => (
  <Art label="Boot liners drying on a boot dryer">
    <rect x="18" y="66" width="60" height="14" rx="4" fill={INK} />
    <circle cx="28" cy="73" r="2.5" fill="#5df2b0" />
    <path d="M30 66V40M66 66V40" stroke="#c7d3df" strokeWidth="4" />
    <path d="M22 16h16c4 0 6 3 6 6v24H28c-4 0-6-3-6-6z" fill="#e8eef5" stroke={INK} strokeWidth="2" />
    <path d="M58 16h16c4 0 6 3 6 6v24H64c-4 0-6-3-6-6z" fill="#e8eef5" stroke={INK} strokeWidth="2" />
    <path d="M46 30c2-3 0-6 2-9M50 34c2-3 0-6 2-9" stroke="#f2b84b" strokeWidth="2" fill="none" strokeLinecap="round" />
  </Art>
)

// ---------- Clothing ----------
// Colours by layer, the same in every outfit: base warm red, mid orange, insulation amber,
// shell blue, accessories slate.
export const LAYER_COLOR = { base: '#d65a4a', mid: '#e98a3a', insulation: '#e8b23a', shell: '#2a7fd4', shellDark: '#1d5fa8', acc: '#3f5873' }

const Top = ({ c, label, puffy, hood, zip }: { c: string; label: string; puffy?: boolean; hood?: boolean; zip?: boolean }) => (
  <Art label={label}>
    {hood && <path d="M36 14c0-6 24-6 24 0v10H36z" fill={c} opacity="0.85" />}
    <path d="M34 16l-18 10-8 34 10 3 6-20v41h48V43l6 20 10-3-8-34-18-10c-2 6-8 9-14 9s-12-3-14-9z" fill={c} />
    {puffy && <path d="M24 46h48M24 58h48M24 70h48M12 40l8 2M76 42l8-2M10 50l8 2M78 52l8-2" stroke="#000" strokeOpacity="0.14" strokeWidth="2.5" />}
    {zip && <path d="M48 26v58" stroke="#000" strokeOpacity="0.25" strokeWidth="2" />}
    <path d="M34 16c2 6 8 9 14 9s12-3 14-9" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" fill="none" />
  </Art>
)

export const BaseTop = ({ heavy }: { heavy?: boolean }) => <Top c={LAYER_COLOR.base} label={heavy ? 'Heavy merino base top' : 'Light base top'} />
export const Fleece = () => <Top c={LAYER_COLOR.mid} label="Fleece midlayer" zip />
export const Puffy = () => <Top c={LAYER_COLOR.insulation} label="Insulated down or synthetic jacket" puffy zip />
export const Shell = ({ soft }: { soft?: boolean }) => <Top c={soft ? '#4f8fcf' : LAYER_COLOR.shell} label={soft ? 'Softshell jacket' : 'Waterproof shell jacket'} hood={!soft} zip />

export const Pants = ({ c = LAYER_COLOR.shellDark, label = 'Shell pants', bib }: { c?: string; label?: string; bib?: boolean }) => (
  <Art label={label}>
    {bib && <path d="M34 8h28v20H34zM36 8l-4-4M60 8l4-4" fill={c} stroke={c} strokeWidth="3" />}
    <path d="M28 24h40l6 60H54l-6-38-6 38H22z" fill={c} />
    <path d="M28 30h40" stroke="#000" strokeOpacity="0.2" strokeWidth="2" />
    <path d="M30 74h-6M66 74h6" stroke="#fff" strokeOpacity="0.4" strokeWidth="2" />
  </Art>
)
export const BaseBottoms = () => <Pants c={LAYER_COLOR.base} label="Base layer bottoms" />

export const Gloves = ({ mitts, thin }: { mitts?: boolean; thin?: boolean }) => {
  const c = thin ? '#8fa6bd' : LAYER_COLOR.acc
  return (
    <Art label={mitts ? 'Mittens' : thin ? 'Thin spring gloves' : 'Insulated gloves'}>
      {[0, 1].map((k) => (
        <g key={k} transform={k ? 'translate(96 0) scale(-1 1)' : undefined}>
          {mitts ? (
            <path d="M14 40c0-14 22-14 22 0v30H14zM12 46c-4-2-8 2-6 6l6 10" fill={c} stroke={c} strokeWidth="4" strokeLinejoin="round" />
          ) : (
            <path d="M14 70V42h4V28h4v14h2V24h4v18h2V28h4v16h2V36c2-2 4 0 4 2v32zM14 50c-4-2-8 2-6 6l6 8" fill={c} stroke={c} strokeWidth="2" strokeLinejoin="round" />
          )}
          <rect x="12" y="68" width="26" height="12" rx="3" fill={thin ? '#c7d3df' : INK} />
        </g>
      ))}
    </Art>
  )
}

export const Beanie = () => (
  <Art label="Beanie">
    <path d="M20 64c0-22 12-34 28-34s28 12 28 34z" fill={LAYER_COLOR.base} />
    <rect x="16" y="60" width="64" height="16" rx="5" fill="#b9473a" />
    <circle cx="48" cy="24" r="8" fill="#f4f8fc" />
  </Art>
)
export const Balaclava = () => (
  <Art label="Balaclava or neck gaiter">
    <path d="M24 40c0-18 48-18 48 0v34c0 8-48 8-48 0z" fill={LAYER_COLOR.acc} />
    <rect x="32" y="38" width="32" height="12" rx="6" fill={SNOW} />
    <path d="M30 62h36M30 68h36" stroke="#fff" strokeOpacity="0.15" strokeWidth="2" />
  </Art>
)
export const Goggles = ({ lowLight }: { lowLight?: boolean }) => (
  <Art label={lowLight ? 'Goggles with a low-light lens' : 'Goggles with a dark lens'}>
    <path d="M6 48c10-6 74-6 84 0" stroke={INK} strokeWidth="5" fill="none" />
    <rect x="16" y="36" width="64" height="28" rx="14" fill={lowLight ? '#f2c94c' : '#4b3a8f'} stroke={INK} strokeWidth="3" />
    <path d="M44 64c2-6 6-6 8 0" fill={INK} />
    <path d="M26 44l10-4" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
  </Art>
)
export const Sunglasses = () => (
  <Art label="Sunglasses and sunscreen">
    <path d="M10 44h30c0 10-4 16-14 16S10 54 10 44zM56 44h30c0 10-4 16-14 16s-16-6-16-16z" fill="#4b3a8f" stroke={INK} strokeWidth="2.5" />
    <path d="M40 46c4-3 12-3 16 0" stroke={INK} strokeWidth="3" fill="none" />
    <rect x="62" y="64" width="14" height="22" rx="3" fill="#f2b84b" />
    <rect x="64" y="60" width="10" height="6" rx="1" fill="#e0574c" />
  </Art>
)
export const Socks = () => (
  <Art label="Ski socks">
    <path d="M30 10h18v46l14 12c4 4 2 12-6 12H34c-6 0-8-4-6-10z" fill="#e98a3a" />
    <path d="M30 10h18v8H30z" fill="#b9473a" />
    <path d="M30 30h18M30 38h18" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
  </Art>
)
export const Pack = () => (
  <Art label="Backpack carrying the spare layers">
    <rect x="22" y="18" width="52" height="64" rx="14" fill="#2f6a4f" />
    <rect x="30" y="44" width="36" height="26" rx="6" fill="#3f8a67" />
    <path d="M38 18c0-10 20-10 20 0" stroke={INK} strokeWidth="4" fill="none" />
    <path d="M36 52h24" stroke="#fff" strokeOpacity="0.4" strokeWidth="2" />
  </Art>
)

// ---------- Waxing tools ----------

export const Trestles = () => (
  <Art label="Ski resting base-up on two trestles">
    <path d="M6 40h84v7H6z" fill="#2a7fd4" />
    <path d="M6 40h84v2.5H6z" fill="#9cc3e6" />
    <rect x="40" y="47" width="16" height="8" rx="2" fill={INK} />
    {[18, 74].map((x) => (
      <g key={x}>
        <rect x={x - 9} y="47" width="18" height="5" rx="1.5" fill="#d9b37a" />
        <path d={`M${x - 6} 52l-6 30M${x + 6} 52l6 30`} stroke="#b88d55" strokeWidth="4" strokeLinecap="round" />
        <path d={`M${x - 10} 70h20`} stroke="#b88d55" strokeWidth="3" />
      </g>
    ))}
  </Art>
)

export const Scraper = () => (
  <Art label="Plastic scraper lifting wax off the base">
    <path d="M6 64h84v8H6z" fill="#2a7fd4" />
    <path d="M6 64h84v3H6z" fill="#f2b84b" opacity="0.6" />
    <rect x="34" y="26" width="34" height="40" rx="4" fill="#7fd1e6" stroke={INK} strokeWidth="2" transform="rotate(-14 51 46)" />
    <path d="M22 60c-3-4 0-8 4-6M16 58c-2-3 1-6 4-4M28 62c-2-3 1-5 3-4" stroke="#f2b84b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <path d="M74 52l8 0" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    <path d="M78 48l4 4-4 4" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </Art>
)

export const Brush = () => (
  <Art label="Nylon brush on a ski base">
    <path d="M6 66h84v8H6z" fill="#2a7fd4" />
    <path d="M6 66h84v3H6z" fill="#cfe2f5" />
    <rect x="26" y="34" width="44" height="16" rx="6" fill="#3f5873" />
    <path d="M30 50v14M36 50v14M42 50v14M48 50v14M54 50v14M60 50v14M66 50v14" stroke="#e8eef5" strokeWidth="3" strokeLinecap="round" />
    <path d="M30 26h36" stroke="#9cc3e6" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4" />
  </Art>
)
