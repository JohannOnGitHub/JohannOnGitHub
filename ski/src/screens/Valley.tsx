// Skills (called Masteries in the code), the game side of Ski Base. The map (#valley) is your mountain and skier, which grow
// with your levels. Each mastery (#valley-<id>) is a set of lines to climb (data/lines.ts): tap a
// step, say you did it, and everything below it unlocks. Rules and points are in data/valley.ts.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ShareButton } from '../components/ShareButton'
import { createPortal } from 'react-dom'
import { Swipe } from '../components/Swipe'
import { MediaStrip } from '../components/Media'
import { MountainWorld, PIECES, type Levels } from '../components/MountainWorld'
import { Skier, SKIER_BOX } from '../components/Skier'
import { closet, COLOR_NAMES, COLORS, ITEMS, needText, SKINS, SLOTS, wear, type Closet, type Item, type Worn } from '../data/wardrobe'
import { Seg, fmtDate, toast, today } from '../components/ui'
import { LINES, type Line, type Step } from '../data/lines'
import { resortById, RESORTS } from '../data/resorts'
import {
  ACHIEVEMENTS, DIFFICULTY, EMPTY_VALLEY, GRABS, LEVELS, logStats, measured, MOVES, onTrail, points, rankOf, rowsFor, SPOTS,
  standing, stepState, TITLES, TRAIL_IDS, TRAIL_TYPE, TRAILS, trickName, trickScore, type Measure, type Row,
} from '../data/valley'
import { live, newId, upsert, useStore } from '../lib/store'
import type { Level, Look, Profile, SkiDay, Slot, Spot, Trail, Trick, Valley as V, ValleyDone } from '../lib/types'
import { RecordsSection } from './Records'

type SetV = (x: Partial<V>) => void
type Standing = ReturnType<typeof standing>
/** Saves a change and plays the celebration. `id` is what was logged, so a memory can be added. */
type Commit = (x: Partial<V>, title: string, id: string) => void
const blank = (): ValleyDone => ({ date: today(), place: '', note: '', media: [] })
const long = (d: string) => fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' })

/** "25:30" or "25.5" minutes, or a plain number. */
function parseValue(s: string, unit: string): number | undefined {
  const t = s.trim().replace(/\s/g, '').replace(',', '.')
  const mmss = unit === 'min' && t.match(/^(\d+):([0-5]?\d)$/)
  const n = mmss ? Number(mmss[1]) + Number(mmss[2]) / 60 : Number(t)
  return t && Number.isFinite(n) && n > 0 ? n : undefined
}
const fmtValue = (v: number, unit: string) =>
  unit === 'min' ? `${Math.floor(Math.round(v * 60) / 60)}:${String(Math.round(v * 60) % 60).padStart(2, '0')} min` : `${Math.round(v * 10) / 10}${unit === '°' || unit === '%' ? '' : ' '}${unit}`


/* ---------- Steps ---------- */
/** What a step is called, and how hard it is. */
function stepInfo(s: Step, rows: Row[]): { title: string; short: string; how: string; level: Level; pts: number } {
  const a = s.kind === 'ach' || s.kind === 'band' ? rows.find((r) => r.id === s.id) ?? ACHIEVEMENTS.find((x) => x.id === s.id)! : null
  if (s.kind === 'band') {
    const m = a!.measure!, l = (s.band + 1) as Level, v = fmtValue(m.bands[s.band], m.unit)
    return { title: m.lower ? `Under ${v}` : v, short: v.replace(' min', '').replace(/ (km\/h|m\/h|nights|%)$/, ''), how: a!.how, level: l, pts: points(l) }
  }
  if (s.kind === 'trick') {
    const t: Trick = { move: s.move, spot: s.where === 'butter' ? 'flat' : s.where === 'natural' ? 'nmedium' : 'medium' }
    const name = MOVES.find((m) => m.id === s.move)!.name
    return { title: trickName(t), short: /^\d+/.exec(name)?.[0] ?? '', how: '', ...trickScore(t) }
  }
  if (s.kind === 'grab') return { title: s.grab, short: '', how: `Hold a ${s.grab.toLowerCase()} grab and land it.`, level: 1, pts: 10 }
  if (s.kind === 'spot') return { title: SPOTS[s.spot].name.replace('Park: ', '').replace(/^./, (x) => x.toUpperCase()), short: { small: 'S', medium: 'M', large: 'L', xl: 'XL' }[s.spot as 'small'] ?? '', how: 'Any trick counts.', ...trickScore({ move: '180', spot: s.spot }) }
  return { title: a!.title, short: '', how: a!.how, level: a!.level ?? 1, pts: points(a!.level ?? 1) }
}
const stepKey = (s: Step) => JSON.stringify(s)
type Node = { step: Step; key: string; line: Line; done: boolean; implied: boolean; info: ReturnType<typeof stepInfo>; row?: Row; mine: Row[] }
function nodesOf(line: Line, rows: Row[], hidden: string[]): Node[] {
  return line.steps
    .filter((s) => !(s.kind === 'ach' && hidden.includes(s.id)))
    .map((step) => ({ step, key: stepKey(step), line, info: stepInfo(step, rows), ...stepState(step, rows) }))
}
/** The step to aim for: after the highest one on a ladder, the easiest one left in a collection. */
function nextNode(nodes: Node[], ladder: boolean): Node | undefined {
  if (ladder) return nodes[nodes.reduce((n, x, i) => (x.done ? i : n), -1) + 1]
  return nodes.filter((n) => !n.done).sort((a, b) => a.info.level - b.info.level)[0]
}
/** A mastery's lines, plus one for anything in the catalogue or your own that isn't on a line. */
function linesOf(t: Trail, rows: Row[]): Line[] {
  const on = new Set(LINES.flatMap((l) => l.steps.map((s) => ('id' in s ? s.id : ''))))
  const rest = rows.filter((r) => r.trail === t && !r.trick && !r.old && !on.has(r.id))
  return [...LINES.filter((l) => l.trail === t), ...(rest.length ? [{ id: 'more', trail: t, name: 'More', icon: '✨', ladder: false, steps: rest.map((r) => ({ kind: 'ach' as const, id: r.id })) }] : [])]
}

/* ---------- The page ---------- */
type Party = { title: string; id: string; xp: number; unlocked: string[]; ups: { trail: Trail; level: Level }[]; rank?: string; gear: Item[] }

export default function Valley({ open }: { open: string | null }) {
  const profiles = useStore((s) => s.profile)
  const p = useMemo(() => live(profiles)[0], [profiles])
  const daysAll = useStore((s) => s.days)
  const gearAll = useStore((s) => s.gear)
  const days = useMemo(() => live(daysAll), [daysAll])
  const gear = useMemo(() => live(gearAll), [gearAll])
  const [party, setParty] = useState<Party | null>(null)
  const [dress, setDress] = useState(false)
  if (!p) return null
  const v: V = { ...EMPTY_VALLEY, ...p.valley }
  const setV: SetV = (x) => upsert('profile', { ...p, valley: { ...v, ...x } })
  const look = (w: V) => {
    const rows = rowsFor(w, logStats(days, p, gear)), seen = rows.filter((r) => !w.hidden.includes(r.id))
    const at = Object.fromEntries(TRAIL_IDS.map((t) => [t, standing(onTrail(seen, t))])) as Record<Trail, Standing>
    const levels = Object.fromEntries(TRAIL_IDS.map((t) => [t, at[t].level])) as Levels
    return { rows, at, levels, sum: TRAIL_IDS.reduce((n, t) => n + levels[t], 0), xp: TRAIL_IDS.reduce((n, t) => n + at[t].total, 0) }
  }
  const now = look(v)
  const commit: Commit = (x, title, id) => {
    const after = look({ ...v, ...x })
    setV(x)
    const was = closet(now.levels, now.rows), is = closet(after.levels, after.rows)
    const had = new Set(now.rows.filter((r) => r.isDone).map((r) => r.id))
    setParty({
      title, id, xp: Math.max(0, after.xp - now.xp),
      unlocked: after.rows.filter((r) => r.implied && !had.has(r.id)).map((r) => r.title),
      ups: TRAIL_IDS.filter((t) => after.levels[t] > now.levels[t]).map((t) => ({ trail: t, level: after.levels[t] as Level })),
      rank: rankOf(after.sum) !== rankOf(now.sum) ? rankOf(after.sum) : undefined,
      gear: ITEMS.filter((i) => is.has(i) && !was.has(i)),
    })
  }
  const trail = TRAIL_IDS.find((t) => t === open)
  const box = closet(now.levels, now.rows.filter((r) => !v.hidden.includes(r.id)))
  const worn = wear(v.look, box)
  const title = v.title && TRAIL_IDS.some((t) => TITLES[t].slice(0, now.levels[t]).includes(v.title!)) ? v.title : rankOf(now.sum)
  const shared = { worn, p, v, setV, commit, days, ...now }

  return (
    <>
      {trail
        ? <MasteryPage key={trail} {...shared} trail={trail} />
        : (
          <>
            <div className="head world-head"><div><h1>Skills</h1></div></div>
            <section className="world-card">
              <MountainWorld levels={now.levels} worn={worn} onSkier={() => setDress(true)} label={`Your mountain. ${TRAIL_IDS.map((t) => `${TRAILS[t].name} level ${now.levels[t]}`).join(', ')}`} />
              <button type="button" className="nameplate" onClick={() => setDress(true)}>
                <b>{title}</b>
                <span>{now.xp} XP · {now.sum}/25 levels</span>
                <span className="nameplate-edit" aria-hidden="true">🎽</span>
                <span className="sr">Dress your skier</span>
              </button>
            </section>
            <Quests rows={now.rows} v={v} at={now.at} />
            <div className="peaks">
              {TRAIL_IDS.map((t) => {
                const st = now.at[t]
                return (
                  <a key={t} className="peak" href={`#valley-${t}`} style={{ ['--trail' as string]: TRAILS[t].color }}>
                    <Ring value={st.next ? st.got / st.need : 1}><span>{st.level}</span></Ring>
                    <span className="peak-text"><b>{TRAILS[t].name}</b><span>{st.level ? TITLES[t][st.level - 1] : 'Start here'}</span></span>
                    <span className="peak-next" aria-hidden="true">›</span>
                  </a>
                )
              })}
            </div>
            <details className="panel"><summary>Records</summary><RecordsSection p={p} /></details>
          </>
        )}
      {dress && <Wardrobe v={v} setV={setV} box={box} title={title} onClose={() => setDress(false)} />}
      {party && <Celebration x={party} levels={now.levels} worn={worn} v={v} setV={setV} onClose={() => setParty(null)} />}
    </>
  )
}

function Ring({ value, children }: { value: number; children: ReactNode }) {
  const c = 2 * Math.PI * 25
  return (
    <span className="ring">
      <svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25" className="ring-bg" /><circle cx="30" cy="30" r="25" className="ring-on" strokeDasharray={`${c * Math.min(1, value)} ${c}`} transform="rotate(-90 30 30)" /></svg>
      {children}
    </span>
  )
}

/** One thing to go for in each mastery. */
function Quests({ rows, v, at }: { rows: Row[]; v: V; at: Record<Trail, Standing> }) {
  const picks = TRAIL_IDS.flatMap((t) => {
    const goal = at[t].next ?? 5
    const all = linesOf(t, rows).map((l) => nextNode(nodesOf(l, rows, v.hidden), l.ladder)).filter((n): n is Node => !!n && !n.row?.auto)
    const best = all.sort((a, b) => Math.abs(a.info.level - goal) - Math.abs(b.info.level - goal))[0]
    return best ? [best] : []
  })
  return (
    <section>
      <h2 className="world-h">Next up for you</h2>
      <div className="quests">
        {picks.map((n) => (
          <a key={n.key} className="quest" href={`#valley-${n.line.trail}`} onClick={() => { jumpTo = { line: n.line.id, key: n.key } }} style={{ ['--trail' as string]: TRAILS[n.line.trail].color }}>
            <span className="quest-ico" aria-hidden="true">{n.line.icon}</span>
            <b>{n.info.title}</b>
            <span>{n.line.name}</span>
            <span className="xp">+{n.info.pts} XP</span>
          </a>
        ))}
      </div>
    </section>
  )
}
/** A quest opens its step: read once by the mastery page. */
let jumpTo: { line: string; key: string } | null = null

/* ---------- One mastery ---------- */
type PageProps = { worn: Worn; p: Profile; v: V; setV: SetV; commit: Commit; rows: Row[]; days: SkiDay[]; at: Record<Trail, Standing>; levels: Levels; trail: Trail }
function MasteryPage({ p, v, setV, commit, rows, days, at, worn, trail }: PageProps) {
  const lines = linesOf(trail, rows)
  const [from] = useState(() => { const j = jumpTo; jumpTo = null; return j })
  const [lineId, setLine] = useState(from?.line ?? lines[0].id)
  const [picked, setPicked] = useState<string | null>(from?.key ?? null)
  const [view, setView] = useState<'climb' | 'log'>('climb')
  const [find, setFind] = useState(false)
  const line = lines.find((l) => l.id === lineId) ?? lines[0]
  const nodes = nodesOf(line, rows, v.hidden)
  const st = at[trail]
  const shown = onTrail(rows, trail).filter((r) => !v.hidden.includes(r.id))
  const node = nodes.find((n) => n.key === picked)
  const undo = () => upsert('profile', { ...p, valley: v })
  const remove = (r: Row) => {
    if (r.logged) { setV({ tricks: (v.tricks ?? []).filter((t) => t.id !== r.id) }); toast(`${r.title} deleted`, undo) }
    else if (r.custom) {
      const done = { ...v.done }; delete done[r.id]
      setV({ custom: v.custom.filter((c) => c.id !== r.id), done }); toast(`${r.title} deleted`, undo)
    } else { setV({ hidden: [...v.hidden, r.id] }); toast(`${r.title} hidden`, undo) }
  }
  const row = (r: Row) => (
    <Swipe key={r.id} label={r.custom || r.logged ? 'Delete' : 'Hide'} onDelete={() => remove(r)}>
      <AchRow r={r} v={v} setV={setV} onRemove={() => remove(r)} onDone={() => {}} />
    </Swipe>
  )
  const hidden = onTrail(rows, trail).filter((r) => v.hidden.includes(r.id))
  // Picking a line: bring its climb up under the pinned row of lines (the page opens at the top).
  const area = useRef<HTMLDivElement>(null), tabs = useRef<HTMLDivElement>(null)
  const toArea = () => requestAnimationFrame(() => {
    const el = area.current, bar = document.querySelector('header.top') as HTMLElement | null
    if (!el) return
    const top = el.getBoundingClientRect().top - (bar?.offsetHeight ?? 0) - (tabs.current?.offsetHeight ?? 0) - 8
    if (top > 40 || top < -4) window.scrollBy({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  })
  useEffect(() => {
    const bar = document.querySelector('header.top') as HTMLElement | null
    if (bar) document.documentElement.style.setProperty('--top-h', `${bar.offsetHeight}px`)
  }, [])
  return (
    <>
      <div className="head mastery-head">
        <div>
          <a className="mastery-back" href="#valley">‹ Your mountain</a>
          <h1>{TRAILS[trail].name}</h1>
          <p>{st.level ? `Level ${st.level} · ${TITLES[trail][st.level - 1]}` : TRAILS[trail].blurb}</p>
        </div>
      </div>
      <div className="mastery" style={{ ['--trail' as string]: TRAILS[trail].color }}>
      <div className="mastery-bar">
        <span className="between"><b>{st.next ? `Next: ${TITLES[trail][st.next - 1]}` : 'Top of the mountain'}</b>{st.next && <span className="num">{st.got}/{st.need} XP</span>}</span>
        <Bar got={st.next ? st.got : 1} need={st.next ? st.need : 1} />
      </div>

      <div className="line-tabs" role="group" aria-label="Lines" ref={tabs}>
        {lines.map((l) => {
          const ns = nodesOf(l, rows, v.hidden), k = ns.filter((n) => n.done).length
          return (
            <button key={l.id} type="button" aria-pressed={view === 'climb' && l.id === line.id} onClick={() => { setLine(l.id); setView('climb'); toArea() }}>
              <Ring value={ns.length ? k / ns.length : 0}><span aria-hidden="true">{l.icon}</span></Ring>
              <b>{l.name}</b><span className="small">{k}/{ns.length}</span>
            </button>
          )
        })}
      </div>

      <div className="between">
        <Seg label="Show" options={{ climb: 'Climb', log: 'Journal' }} value={view} onChange={setView} />
        <button type="button" className="quiet" aria-expanded={find} onClick={() => setFind(!find)}>🔍 Find</button>
      </div>
      {find && <LogIt v={v} setV={setV} rows={shown} trail={trail} next={st.next ?? 5} commit={commit} onClose={() => setFind(false)} />}

      <div ref={area} style={{ display: 'grid' }}>
      {view === 'climb'
        ? line.ladder
          ? <Climb key={line.id} line={line} nodes={nodes} onPick={setPicked} worn={worn} />
          : <Badges line={line} nodes={nodes} onPick={setPicked} />
        : (
          <section className="panel">
            <TrailLog rows={shown} days={days} trail={trail} row={row} />
            {hidden.length > 0 && <p className="small muted">Hidden: {hidden.map((r, i) => <span key={r.id}>{i ? ', ' : ''}{r.title} <button type="button" className="link" onClick={() => setV({ hidden: v.hidden.filter((x) => x !== r.id) })}>show</button></span>)}</p>}
          </section>
        )}
      </div>
      <HowItWorks />
      {node && <StepSheet key={node.key} n={node} v={v} setV={setV} commit={commit} onClose={() => setPicked(null)} />}
      </div>
    </>
  )
}

const SWAY = [0, 62, 88, 40, -40, -88, -62]
/** A ladder as a winding trail: start at the bottom, summit at the top, your skier where you are. */
function Climb({ line, nodes, onPick, worn }: { line: Line; nodes: Node[]; onPick: (k: string) => void; worn: Worn }) {
  const here = nodes.reduce((n, x, i) => (x.done ? i : n), -1)
  // Phones: tighter steps, so a whole line (and its summit) fits on about one screen.
  const phone = typeof window !== 'undefined' && window.innerWidth < 640
  const H = phone ? 76 : 112, top = phone ? 92 : 108, n = nodes.length, height = top + n * H + (phone ? 96 : 66)
  const at = (i: number) => ({ x: 180 + SWAY[(i + 1) % SWAY.length], y: top + (n - 1 - i) * H + 46 })
  const start = { x: 180, y: height - 30 }
  const pts = [start, ...nodes.map((_, i) => at(i)), { x: 180, y: 70 }]
  const path = (to: number) => pts.slice(0, to + 1).map((q, i, a) => (i ? `C${a[i - 1].x} ${a[i - 1].y - 52} ${q.x} ${q.y + 52} ${q.x} ${q.y}` : `M${q.x} ${q.y}`)).join(' ')
  const you = here < 0 ? start : at(here)
  const box = useRef<HTMLDivElement>(null)
  const all = here === n - 1
  return (
    <section className="climb" ref={box} style={{ height }} aria-label={`${line.name}: ${here + 1} of ${n}`}>
      <svg className="climb-art" viewBox={`0 0 360 ${height}`} aria-hidden="true">
        <path d={`M0 ${height} V190 L70 128 L112 160 L180 26 L244 150 L292 118 L360 184 V${height} Z`} className="climb-hill" />
        <path d="M180 26 L212 88 L196 80 L182 94 L166 80 L148 88 Z" fill="#fff" />
        <path d={path(pts.length - 1)} className="trail-off" />
        {here >= 0 && <path d={path(all ? pts.length - 1 : here + 1)} className="trail-on" />}
        <path d="M180 26 V-2" stroke="#3a4a5c" strokeWidth="3" /><path d="M180 0 L204 8 L180 17 Z" fill={all ? '#f2b705' : '#c3d0dc'} />
      </svg>
      {nodes.map((x, i) => {
        const q = at(i), next = i === here + 1, side = q.x > 180 ? 'left' : 'right'
        return (
          <button key={x.key} type="button" className={`step ${x.done ? 'done' : next ? 'next' : 'far'} ${side}`} style={{ left: `${(q.x / 360) * 100}%`, top: q.y }} onClick={() => onPick(x.key)} aria-label={`${x.info.title}: ${x.done ? 'done' : next ? 'next step' : 'not done yet, tap to jump here'}`}>
            <span className="step-dot">{x.info.short || (x.done ? '✓' : i + 1)}{x.done && <i aria-hidden="true">★</i>}</span>
            <span className="step-name"><b>{x.info.title}</b>{next && <em>Next · +{x.info.pts} XP</em>}{x.implied && <em>Unlocked</em>}</span>
          </button>
        )
      })}
      <svg className={`climb-skier ${you.x > 180 ? 'r' : 'l'}`} viewBox={SKIER_BOX} aria-hidden="true" style={{ left: `${(Math.min(322, Math.max(38, you.x + (here < 0 ? 0 : you.x > 180 ? 70 : -70))) / 360) * 100}%`, top: you.y + 26 }}><Skier worn={worn} /></svg>
    </section>
  )
}

/** A collection: badges in any order. */
function Badges({ line, nodes, onPick }: { line: Line; nodes: Node[]; onPick: (k: string) => void }) {
  return (
    <section className="badges" aria-label={line.name}>
      {nodes.map((n) => (
        <button key={n.key} type="button" className={n.done ? 'done' : ''} onClick={() => onPick(n.key)} aria-label={`${n.info.title}: ${n.done ? 'collected' : 'not yet'}`}>
          <span className={`medal l${n.info.level}`}>{line.icon}</span>
          <b>{n.info.title}</b>
          {!n.done && <span className="xp">+{n.info.pts}</span>}
        </button>
      ))}
    </section>
  )
}

function Sheet({ children, onClose, label, className = '' }: { children: ReactNode; onClose: () => void; label: string; className?: string }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  })
  // On the body, so the sheet sits above the tab bar.
  return createPortal(<div className="sheet-back" onClick={(e) => e.target === e.currentTarget && onClose()}><div className={`sheet game-sheet ${className}`} role="dialog" aria-modal="true" aria-label={label}>{children}</div></div>, document.body)
}

/** Tap a step: what it is, then one big button. Details come after. */
function StepSheet({ n, v, setV, commit, onClose }: { n: Node; v: V; setV: SetV; commit: Commit; onClose: () => void }) {
  const { step: s, info, row, done, implied } = n
  const butter = s.kind === 'trick' && s.where === 'butter', wild = s.kind === 'trick' && s.where === 'natural'
  const isTrick = s.kind === 'trick' || s.kind === 'grab' || s.kind === 'spot'
  const [t, setT] = useState<Trick>({ move: s.kind === 'trick' ? s.move : s.kind === 'grab' ? 'straight' : '180', grab: s.kind === 'grab' ? s.grab : undefined, spot: s.kind === 'spot' ? s.spot : butter ? 'flat' : wild ? 'nmedium' : 'medium' })
  const [text, setText] = useState('')
  const [again, setAgain] = useState(false)
  const m = row?.measure ?? (s.kind === 'band' ? ACHIEVEMENTS.find((a) => a.id === s.id)?.measure : undefined)
  const val = m && text ? parseValue(text, m.unit) : undefined
  const bad = !!m && !!text && (val == null || measured(m, val) == null)
  const score = isTrick ? trickScore(t) : val != null && !bad ? { level: measured(m!, val)!, pts: points(measured(m!, val)!) } : info
  const own = s.kind !== 'grab' && s.kind !== 'spot' && !isTrick && !implied && row?.done ? row.done : null
  const save = () => {
    const d = { ...blank(), media: [] }
    onClose()
    if (isTrick) { const rec = { ...d, ...t, id: newId('tr') }; return commit({ tricks: [...(v.tricks ?? []), rec] }, trickName(t), rec.id) }
    if (!('id' in s)) return
    const value = val ?? (s.kind === 'band' ? m!.bands[s.band] : undefined)
    const old = v.done[s.id], best = old?.value ?? (old && m ? m.legacy : undefined)
    if (old && value != null && best != null && !(m!.lower ? value < best : value > best)) {
      setV({ done: { ...v.done, [s.id]: { ...old, past: [...(old.past ?? []), { date: d.date, value }] } } })
      return toast(`Logged. Your best is still ${fmtValue(best, m!.unit)}`)
    }
    const past = [...(old?.past ?? []), ...(old && best != null ? [{ date: old.date, value: best }] : [])]
    commit({ done: { ...v.done, [s.id]: { ...d, ...(value != null ? { value } : {}), ...(past.length ? { past } : {}) } } }, s.kind === 'band' || value != null ? `${n.line.name === row?.title ? '' : `${row?.title}: `}${fmtValue(value!, m!.unit)}` : info.title, s.id)
  }
  const chips = <T extends string>(list: [T, string][], on: T | undefined, pick: (x: T) => void, label: string) => (
    <div className="pick" role="group" aria-label={label}>{list.map(([id, name]) => <button key={id} type="button" aria-pressed={on === id} onClick={() => pick(id)}>{name}</button>)}</div>
  )
  const ask = !done || again || implied
  return (
    <Sheet onClose={onClose} label={info.title}>
      <div className="sheet-hero" style={{ ['--trail' as string]: TRAILS[n.line.trail].color }}>
        <span className={`medal big l${score.level}`}>{info.short && !isTrick ? n.line.icon : info.short || n.line.icon}</span>
        <h2>{isTrick && ask ? trickName(t) : info.title}</h2>
        {(info.how || s.kind === 'band') && <p>{s.kind === 'band' && m ? `${row?.title}. ` : ''}{info.how}</p>}
        {implied && <p><b>Unlocked because you've done something harder.</b></p>}
      </div>
      {ask && (s.kind === 'grab') && chips(MOVES.filter((x) => !['dcork', 'dback', 'dfront', '1080', 'cork900'].includes(x.id)).map((x) => [x.id, x.name]), t.move, (move) => setT({ ...t, move }), 'Trick')}
      {ask && s.kind === 'spot' && chips(MOVES.filter((x) => x.id !== 'straight').map((x) => [x.id, x.name]), t.move, (move) => setT({ ...t, move }), 'Trick')}
      {ask && s.kind === 'trick' && !butter && chips((wild ? [['nsmall', 'Small, soft'], ['nmedium', 'Medium'], ['nlarge', 'Cliff or booter']] : [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large'], ['xl', 'Big air'], ['nmedium', 'Off-piste']]) as [Spot, string][], t.spot, (spot) => setT({ ...t, spot }), 'Size of jump')}
      {ask && s.kind === 'trick' && !butter && chips([['', 'No grab'], ...GRABS.filter((g) => g !== 'Other').map((g) => [g, g] as [string, string])], t.grab ?? '', (g) => setT({ ...t, grab: g || undefined }), 'Grab')}
      {ask && isTrick && <div className="pick"><button type="button" aria-pressed={!!t.switch} onClick={() => setT({ ...t, switch: !t.switch })}>Switch</button><button type="button" aria-pressed={!!t.off} onClick={() => setT({ ...t, off: !t.off })}>Weak side</button></div>}
      {ask && m && <details open={!!text || again}><summary className="small">{row?.id.startsWith('p-run-') ? 'Add your time' : 'Add your exact result'}</summary><ValueField id="step-v" m={m} text={text} onText={setText} /></details>}
      {row?.value != null && m && <p className="center small">Your best: <b>{fmtValue(row.value, m.unit)}</b></p>}
      {row?.progress && !done && <p className="center small">Your ski log says <b>{row.progress}</b>. Tap the button when you've done it.</p>}
      {own && !again && <Memory id={row!.id} v={v} setV={setV} />}
      {own && !again && <div className="center"><ShareButton make={() => ({
        kind: 'skill', ref: row!.id, title: `${info.title}${row!.value != null && m ? `: ${fmtValue(row!.value, m.unit)}` : ''}`, body: own.note, place: own.place, date: own.date,
        tags: [TRAILS[n.line.trail].name, n.line.name, `+${info.pts} XP`], media: own.media ?? [],
      })} /></div>}
      {ask
        ? <button type="button" className="big-btn" disabled={bad} onClick={save}>{isTrick ? 'I landed it!' : 'I did it!'} <span>+{score.pts} XP</span></button>
        : <button type="button" className="big-btn soft" onClick={() => setAgain(true)} hidden={!isTrick && !m}>{isTrick ? 'Landed another one' : 'New result'}</button>}
      {own && !again && <button type="button" className="link" onClick={() => { const d = { ...v.done }; delete d[row!.id]; setV({ done: d }); toast(`${info.title} removed`, () => setV({ done: v.done })); onClose() }}>I didn't do this</button>}
      <button type="button" className="quiet" onClick={onClose}>Close</button>
    </Sheet>
  )
}

/** Date, place, comment and media of something you've logged. Saves as you go. */
function Memory({ id, v, setV }: { id: string; v: V; setV: SetV }) {
  const trick = (v.tricks ?? []).find((t) => t.id === id), d = trick ?? v.done[id]
  if (!d) return null
  return <Details d={d} setD={(f) => { const x = f(d); setV(trick ? { tricks: v.tricks!.map((t) => (t.id === id ? { ...trick, ...x } : t)) } : { done: { ...v.done, [id]: x } }) }} />
}

const CONFETTI = Array.from({ length: 28 }, (_, i) => ({ left: (i * 37) % 100, delay: (i % 7) * 0.09, color: ['#f2b705', '#e2483d', '#2a7fd4', '#3ecfb2', '#ef5da8'][i % 5], turn: (i * 53) % 360 }))
function Celebration({ x, levels, worn, v, setV, onClose }: { x: Party; levels: Levels; worn: Worn; v: V; setV: SetV; onClose: () => void }) {
  const [memory, setMemory] = useState(false)
  const up = x.ups[0]
  return (
    <Sheet onClose={onClose} label="Well done" className={`party${up ? ' levelled' : ''}`}>
      {!memory && <div className="confetti" aria-hidden="true">{CONFETTI.map((c, i) => <i key={i} style={{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s`, rotate: `${c.turn}deg` }} />)}</div>}
      {memory ? <><h2>Add a memory</h2><Memory id={x.id} v={v} setV={setV} /></> : (
        <div className="center party-in">
          {up
            ? <><MountainWorld levels={levels} worn={worn} label="Your mountain" /><span className="party-tag" style={{ background: TRAILS[up.trail].color }}>{TRAILS[up.trail].name} level {up.level}</span><h2>{TITLES[up.trail][up.level - 1]}</h2><p>New on your mountain: <b>{PIECES[up.trail][up.level - 1].name}</b></p></>
            : <><svg className="party-skier" viewBox={SKIER_BOX} aria-hidden="true"><Skier worn={worn} /></svg><h2>{x.title}!</h2></>}
          {x.ups.slice(1).map((u) => <p key={u.trail}>Also: <b>{TITLES[u.trail][u.level - 1]}</b>, {TRAILS[u.trail].name.toLowerCase()} level {u.level}</p>)}
          {x.xp > 0 && <span className="xp huge">+{x.xp} XP</span>}
          {x.unlocked.length > 0 && <div><p><b>Unlocked on the way</b></p><div className="unlocked">{x.unlocked.map((u, i) => <span key={u} style={{ animationDelay: `${0.25 + i * 0.12}s` }}>★ {u}</span>)}</div></div>}
          {x.gear.length > 0 && <div className="new-gear"><p><b>New for your skier</b></p><div className="gear-row">{x.gear.map((g) => <GearTile key={`${g.slot}-${g.id}`} g={g} worn={worn} on={isWorn(g, worn)} onClick={() => setV({ look: putOn(v.look, worn, g) })} />)}</div><span className="small muted">Tap to wear</span></div>}
          {x.rank && <p>You're now a <b>{x.rank}</b></p>}
        </div>
      )}
      <button type="button" className="big-btn" onClick={onClose}>{memory ? 'Save' : 'Keep climbing'}</button>
      {!memory && <button type="button" className="quiet" onClick={() => setMemory(true)}>📷 Add a memory</button>}
    </Sheet>
  )
}

/* ---------- The wardrobe ---------- */
const isWorn = (g: Item, w: Worn) => (g.slot === 'extras' ? w.extras.includes(g.id) : w[g.slot] === g.id)
/** Puts an item on, or takes a piece of gear off again. */
function putOn(look: Look | undefined, w: Worn, g: Item): Look {
  if (g.slot !== 'extras') return { ...look, [g.slot]: g.id }
  return { ...look, extras: w.extras.includes(g.id) ? w.extras.filter((x) => x !== g.id) : [...w.extras, g.id] }
}
/** Which part of the skier a tile zooms in on. */
const ZOOM: Partial<Record<Slot, string>> = {
  head: '-24 -174 48 52', eyes: '-18 -154 36 39', face: '-18 -146 36 39', hair: '-24 -162 48 62', jacket: '-46 -130 88 78', print: '-46 -130 88 78', pants: '-40 -82 80 88', skis: '-60 -176 44 182', extras: '-44 -162 88 130', friend: '-10 -144 78 152',
}
function GearTile({ g, worn, on, locked, onClick }: { g: Item; worn: Worn; on: boolean; locked?: string; onClick: () => void }) {
  const show: Worn = g.slot === 'extras' ? { ...worn, extras: [g.id], runs: Math.max(3, worn.runs), number: worn.number || 1, aura: 'none', friend: 'none' } : { ...worn, aura: 'none', friend: 'none', ...(g.slot === 'face' ? { head: worn.head === 'fullface' ? 'helmet' : worn.head } : {}), ...(g.slot === 'jacket' || g.slot === 'print' ? { extras: [] } : {}), [g.slot]: g.id }
  return (
    <button type="button" className={`gear${locked ? ' locked' : ''}`} aria-pressed={on} aria-label={locked ? `${g.name}, locked: ${locked}` : g.name} onClick={onClick}>
      <svg viewBox={ZOOM[g.slot] ?? SKIER_BOX} aria-hidden="true"><Skier worn={show} /></svg>
      <b>{g.name}</b>
      {locked && <span>🔒 {locked}</span>}
    </button>
  )
}

function Wardrobe({ v, setV, box, title, onClose }: { v: V; setV: SetV; box: Closet; title: string; onClose: () => void }) {
  const [tab, setTab] = useState<Slot | 'title'>('head')
  const worn = wear(v.look, box)
  const slot = SLOTS.find((s) => s.id === tab)
  const items = ITEMS.filter((i) => i.slot === tab)
  const open = ITEMS.filter(box.has).length
  const titles = [rankOf(box.sum), ...TRAIL_IDS.flatMap((t) => TITLES[t].slice(0, box.levels[t]).reverse())]
  const any = <T,>(x: T[]) => x[Math.floor(Math.random() * x.length)]
  const shuffle = () => {
    const look: Look = { skin: v.look?.skin, hair: v.look?.hair, colors: {}, extras: ITEMS.filter((i) => i.slot === 'extras' && box.has(i) && Math.random() < 0.4).map((i) => i.id) }
    for (const s of SLOTS) if (!s.many && s.id !== 'hair') look[s.id as 'head'] = any(ITEMS.filter((i) => i.slot === s.id && box.has(i))).id
    for (const c of Object.keys(COLOR_NAMES)) look.colors![c] = any(COLORS.filter((x) => box.color(x.id))).id
    setV({ look })
  }
  return (
    <Sheet onClose={onClose} label="Your skier" className="wardrobe">
      <div className="stage">
        <svg viewBox={SKIER_BOX} role="img" aria-label="Your skier"><Skier worn={worn} /></svg>
        <div><h2>{title}</h2><span>{open}/{ITEMS.length} pieces unlocked</span><div className="row"><button type="button" onClick={shuffle}>🎲 Surprise me</button><button type="button" onClick={() => setV({ look: undefined })}>Reset</button></div></div>
      </div>
      <div className="pick" role="group" aria-label="What to change">
        {SLOTS.map((s) => <button key={s.id} type="button" aria-pressed={tab === s.id} onClick={() => setTab(s.id)}>{s.name}</button>)}
        <button type="button" aria-pressed={tab === 'title'} onClick={() => setTab('title')}>Title</button>
      </div>
      <div className="closet">
        {tab === 'title' ? (
          <div className="pick wrap">{titles.map((x, i) => <button key={x} type="button" aria-pressed={title === x} onClick={() => setV({ title: i ? x : undefined })}>{x}</button>)}</div>
        ) : (
          <>
            {slot?.color && <div><span className="label">{COLOR_NAMES[slot.color]}</span>
              <div className="swatches">{COLORS.map((c) => { const ok = box.color(c.id); return <button key={c.id} type="button" disabled={!ok} aria-pressed={worn.colors[slot.color!] === c.id} aria-label={ok ? c.name : `${c.name}, unlocks at ${c.sum} levels`} onClick={() => setV({ look: { ...v.look, colors: { ...v.look?.colors, [slot.color!]: c.id } } })} style={{ background: c.hex }}>{ok ? '' : <span>{c.sum}</span>}</button> })}</div></div>}
            {(tab === 'hair' || tab === 'face') && <div><span className="label">Skin</span><div className="swatches">{SKINS.map((c, i) => <button key={c} type="button" aria-pressed={worn.skin === c} aria-label={`Skin tone ${i + 1}`} onClick={() => setV({ look: { ...v.look, skin: c } })} style={{ background: c }} />)}</div></div>}
            <div className="gear-grid">{items.map((g) => { const ok = box.has(g); return <GearTile key={g.id} g={g} worn={worn} on={ok && isWorn(g, worn)} locked={ok ? undefined : needText(g.need!)} onClick={() => (ok ? setV({ look: putOn(v.look, worn, g) }) : toast(`Unlocks with: ${needText(g.need!)}`))} /> })}</div>
          </>
        )}
      </div>
      <button type="button" className="big-btn" onClick={onClose}>Looking good</button>
    </Sheet>
  )
}

function Bar({ got, need }: { got: number; need: number }) {
  return <span className="ach-bar" aria-hidden="true"><i style={{ width: `${need ? Math.min(100, (got / need) * 100) : 0}%` }} /></span>
}
const Diff = ({ r }: { r: Pick<Row, 'level' | 'pts' | 'measure' | 'isDone'> }) =>
  r.measure && !r.isDone ? <span className="tag">{r.level ? `From ${points(r.level)} XP` : 'Your result'}</span>
    : r.level ? <span className="tag">{DIFFICULTY[r.level]} · {r.pts} XP</span> : null

const HowItWorks = () => (
  <details className="small">
    <summary>How levels work</summary>
    <p>Harder steps give more XP: easy 10, up to 50 for extreme. Only steps at least as hard as a level count towards it, so easy ones alone stop at level 1.</p>
    <p>Everyone starts at 0, and only what you tap counts. Your ski log shows how far you are, but never gives XP by itself.</p>
    <p>Jump in anywhere. A hard skill takes you straight up, and on a climb it unlocks everything below it. Ski days, courses, top speed and your own achievements give XP but don't skip levels.</p>
    <p>Bigger jumps, grabs, switch and your weak side add XP. Off-piste tricks count for freestyle and freeride. The scale is Ski Base's own estimate.</p>
  </details>
)

/** When, where, comment and media: shared by every kind of entry. */
function Details({ d, setD }: { d: ValleyDone; setD: (f: (x: ValleyDone) => ValleyDone) => void }) {
  return (
    <>
      <div className="fields">
        <div className="field"><label className="label" htmlFor="logit-d">When</label><input id="logit-d" type="date" max={today()} value={d.date} onChange={(e) => setD((x) => ({ ...x, date: e.target.value }))} /></div>
        <div className="field"><label className="label" htmlFor="logit-p">Where</label><input id="logit-p" list="logit-resorts" value={d.place} onChange={(e) => setD((x) => ({ ...x, place: e.target.value }))} /></div>
      </div>
      <div className="field"><label className="label" htmlFor="logit-n">How was it?</label><textarea id="logit-n" rows={2} placeholder="Your comment (optional)" value={d.note} onChange={(e) => setD((x) => ({ ...x, note: e.target.value }))} /></div>
      <MediaStrip media={d.media ?? []} onChange={(media) => setD((x) => ({ ...x, media }))} label="Photos and videos of it" />
      <datalist id="logit-resorts">{RESORTS.map((x) => <option key={x.id} value={x.name} />)}</datalist>
    </>
  )
}

function ValueField({ id, m, text, onText }: { id: string; m: Measure; text: string; onText: (s: string) => void }) {
  const val = parseValue(text, m.unit), l = val != null ? measured(m, val) : null
  return (
    <div className="field">
      <label className="label" htmlFor={id}>{m.label} ({m.unit})</label>
      <input id={id} inputMode={m.unit === 'min' ? 'text' : 'decimal'} autoComplete="off" placeholder={m.unit === 'min' ? 'e.g. 25:30' : ''} value={text} onChange={(e) => onText(e.target.value)} />
      <span className="small muted">
        {text && val == null ? 'Enter a number.' : l ? `That's ${DIFFICULTY[l].toLowerCase()}: ${points(l)} XP.` : val != null ? 'Not on the scale yet.' : `${m.lower ? 'Under' : 'From'} ${LEVELS.filter((x) => x >= (m.min ?? 1) && (m.lower || m.bands[x - 1] > 0)).map((x) => `${fmtValue(m.bands[x - 1], m.unit)} ${DIFFICULTY[x].toLowerCase()}`).join(', ')}.`}
      </span>
    </div>
  )
}

/** Log something: search the catalogue, read what it takes, then add your result and the details. */
function LogIt({ v, setV, rows, trail, next, commit, onClose }: { v: V; setV: SetV; rows: Row[]; trail: Trail; next: Level; commit: Commit; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(true)
  const [pick, setPick] = useState<{ row?: Row; title: string } | null>(null)
  const [level, setLevel] = useState<Level>(next)
  const [text, setText] = useState('')
  const [d, setD] = useState<ValleyDone>(blank)
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const hits = rows
    .filter((r) => !r.trick && !r.old && (r.measure || !r.isDone))
    .filter((r) => words.every((w) => `${r.title} ${r.how} ${r.level ? DIFFICULTY[r.level] : ''}`.toLowerCase().includes(w)))
    .sort((a, b) => Number(a.isDone) - Number(b.isDone) || Math.abs((a.level ?? next) - next) - Math.abs((b.level ?? next) - next))
  const choose = (x: { row?: Row; title: string }) => { setPick(x); setD(blank()); setText(''); setLevel(x.row?.level ?? next); setOpen(false) }
  const reset = () => { setPick(null); setQ(''); onClose() }
  const m = pick?.row?.measure
  const val = m ? parseValue(text, m.unit) : undefined
  // A time is optional on a run; other measured things need a result on the scale.
  const ok = !m || (text ? val != null && measured(m, val) != null : pick?.row?.id.startsWith('p-run-'))
  const save = () => {
    if (!pick || !ok) return
    const r = pick.row
    const rec: ValleyDone = { ...d, place: d.place.trim(), note: d.note.trim(), ...(val != null ? { value: val } : {}) }
    if (r && m) {
      const old = r.done, best = old?.value ?? (old ? m.legacy : undefined)
      const better = best == null || (val != null && (m.lower ? val < best : val > best))
      if (old && !better) {
        if (val != null) setV({ done: { ...v.done, [r.id]: { ...old, past: [...(old.past ?? []), { date: rec.date, value: val }] } } })
        toast(`Logged. Your best is still ${fmtValue(best!, m.unit)}`)
        return reset()
      }
      const past = [...(old?.past ?? []), ...(old && best != null ? [{ date: old.date, value: best }] : [])]
      commit({ done: { ...v.done, [r.id]: { ...rec, ...(past.length ? { past } : {}) } } }, r.title, r.id)
    } else if (r) {
      const custom = r.custom ? v.custom.map((c) => (c.id === r.id ? { ...c, level } : c)) : v.custom
      commit({ custom, done: { ...v.done, [r.id]: rec } }, r.title, r.id)
    } else {
      const own = { id: newId('va'), trail, title: pick.title, how: '', level }
      commit({ custom: [...v.custom, own], done: { ...v.done, [own.id]: rec } }, own.title, own.id)
    }
    reset()
  }
  if (!pick) return (
    <div className="logit">
      <label className="label" htmlFor="logit-q">Log something you've done</label>
      <input id="logit-q" type="search" autoComplete="off" placeholder={{ piste: 'Search, e.g. Sarenne, carve, slalom', freeride: 'Search, e.g. couloir, drop, course', freestyle: 'Search, e.g. rail, switch, contest', touring: 'Search, e.g. summit, hut, kick turn', care: 'Search, e.g. wax, edges, bindings' }[trail]} value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true) }} />
      {open && (
        <div className="logit-list">
          <span className="small muted">{q.trim() ? `${hits.length} found` : 'Good next steps for you'}</span>
          {hits.slice(0, q.trim() ? 20 : 8).map((r) => (
            <button key={r.id} type="button" className="logit-opt" onClick={() => choose({ row: r, title: r.title })}>
              <span><b>{r.title}</b><span className="small muted">{r.isDone && r.value != null ? `Your best: ${fmtValue(r.value, r.measure!.unit)}` : r.how}</span></span><Diff r={r} />
            </button>
          ))}
          {q.trim() && <button type="button" className="quiet" onClick={() => choose({ title: q.trim() })}>+ Log “{q.trim()}” as your own</button>}
          <button type="button" className="link" onClick={reset}>Close</button>
        </div>
      )}
    </div>
  )
  return (
    <form className="logit stack" onSubmit={(e) => { e.preventDefault(); save() }}>
      <div className="between"><b>{pick.title}</b>{pick.row && !pick.row.custom && <Diff r={{ ...pick.row, isDone: false }} />}</div>
      {pick.row?.how && <p className="small muted" style={{ margin: 0 }}>{pick.row.how}</p>}
      {m && <ValueField id="logit-v" m={m} text={text} onText={setText} />}
      {(!pick.row || pick.row.custom) && <LevelSelect id="logit-level" value={level} onChange={setLevel} />}
      <Details d={d} setD={setD} />
      <div className="row"><button type="submit" disabled={!ok}>Log it</button><button type="button" className="quiet" onClick={reset}>Cancel</button></div>
    </form>
  )
}

function LevelSelect({ id, value, onChange }: { id: string; value?: Level; onChange: (l: Level) => void }) {
  return (
    <div className="field"><label className="label" htmlFor={id}>How hard is it?</label>
      <select id={id} value={value ?? ''} onChange={(e) => onChange(Number(e.target.value) as Level)}>
        {!value && <option value="" disabled>Choose</option>}
        {LEVELS.map((l) => <option key={l} value={l}>{DIFFICULTY[l]} · {points(l)} XP</option>)}
      </select>
    </div>
  )
}

/** One mastery's log: achievements and ski days, newest first. */
function TrailLog({ rows, days, trail, row }: { rows: Row[]; days: SkiDay[]; trail: Trail; row: (r: Row) => ReactNode }) {
  const [all, setAll] = useState(false)
  const type = TRAIL_TYPE[trail]
  const mine = type ? days.filter((d) => d.types.includes(type)) : []
  const got = rows.filter((r) => r.isDone && !r.implied)
  const entries = [
    ...got.map((r) => ({ date: r.done?.date ?? '', el: row(r) })),
    ...mine.map((d) => ({
      date: d.date,
      el: (
        <div key={d.id} className="item trail-entry">
          <span aria-hidden="true">⛷</span>
          <div><div className="name">{resortById(d.resortId)?.name ?? (d.place || 'Ski day')}</div><div className="sub trail-sub">{[long(d.date), d.highlight || d.notes].filter(Boolean).join(' · ')}</div></div>
        </div>
      ),
    })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <>
      <span className="small muted">{got.length} {got.length === 1 ? 'achievement' : 'achievements'}{type && ` · ${mine.length} ski ${mine.length === 1 ? 'day' : 'days'}`}</span>
      {entries.length ? <div className="list">{(all ? entries : entries.slice(0, 15)).map((e) => e.el)}</div>
        : <p className="small muted">Nothing here yet. Climb your first step.</p>}
      {entries.length > 15 && <button type="button" className="quiet" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${entries.length}`}</button>}
    </>
  )
}

function AchRow({ r, v, setV, onRemove, onDone }: { onDone: () => void; r: Row; v: V; setV: SetV; onRemove: () => void }) {
  const [open, setOpen] = useState(false)
  const col = TRAILS[r.trail].color
  const [val, setVal] = useState('')
  const d = r.done
  const setDone = (x: ValleyDone | null) => {
    if (r.logged) { if (x) setV({ tricks: (v.tricks ?? []).map((t) => (t.id === r.id ? { ...t, ...x } : t)) }); return }
    const done = { ...v.done }
    if (x) done[r.id] = x; else delete done[r.id]
    setV({ done })
  }
  const setText = (x: { title?: string; how?: string; level?: Level }) => {
    if (r.custom) setV({ custom: v.custom.map((c) => (c.id === r.id ? { ...c, ...x } : c)) })
    else setV({ edits: { ...v.edits, [r.id]: { title: r.title, how: r.how, ...x } } })
  }
  const toggle = () => {
    // Measured things need a result first; logged tricks are deleted, not unticked.
    if (r.logged || (r.measure && !d)) setOpen(true)
    else if (d) { setDone(null); toast(`${r.title} unmarked`) }
    else { setDone({ date: today(), place: '', note: '' }); onDone(); setOpen(true) }
  }
  return (
    <div className="item ach-row">
      <button type="button" className={`ach-dot${r.isDone ? ' on' : ''}`} style={{ ['--trail' as string]: col }} aria-pressed={r.isDone} aria-label={r.isDone ? `${r.title}: done` : `Mark ${r.title} as done`} onClick={toggle}>{r.isDone ? '✓' : ''}</button>
      <div className="ach-body" onClick={() => setOpen(!open)}>
        <div className="name">{r.title}{r.custom && <span className="tag" style={{ marginLeft: 6 }}>Yours</span>} <Diff r={r} /></div>
        <div className="sub">
          {d ? [r.value != null && fmtValue(r.value, r.measure!.unit), r.logged && r.how, d.date && fmtDate(d.date, { day: 'numeric', month: 'short', year: 'numeric' }), d.place, d.note].filter(Boolean).join(' · ') || 'Done'
            : r.how}
          {!r.isDone && r.progress && <> · in your log: <b className="num">{r.progress}</b></>}
        </div>
      </div>
      <button type="button" className="link" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Done' : 'Edit'}</button>
      {!open && (d?.media?.length ?? 0) > 0 && <div className="ach-media" style={{ gridColumn: '2 / -1' }}><MediaStrip media={d!.media!} /></div>}
      {open && (
        <div className="stack" style={{ gridColumn: '1 / -1' }}>
          {r.measure && (
            <>
              {!r.isDone && <span className="small muted">{r.how}</span>}
              <ValueField id={`vv-${r.id}`} m={r.measure} text={val} onText={setVal} />
              <div className="row">
                <button type="button" disabled={parseValue(val, r.measure.unit) == null} onClick={() => {
                  const value = parseValue(val, r.measure!.unit)!
                  if (measured(r.measure!, value) == null) return toast('Not on the scale yet')
                  setDone({ ...(d ?? { date: today(), place: '', note: '' }), value }); setVal('')
                }}>{d?.value != null ? 'Correct your result' : 'Save your result'}</button>
                {r.id.startsWith('p-run-') && !d && <button type="button" className="quiet" onClick={() => { setDone({ date: today(), place: '', note: '' }); onDone() }}>Done, no time</button>}
              </div>
              {(d?.past?.length ?? 0) > 0 && <span className="small muted">Earlier: {[...d!.past!].reverse().map((x) => `${fmtValue(x.value, r.measure!.unit)}${x.date ? ` (${long(x.date)})` : ''}`).join(', ')}</span>}
            </>
          )}
          {d && (
            <div className="fields">
              <div className="field"><label className="label" htmlFor={`vd-${r.id}`}>When</label><input id={`vd-${r.id}`} type="date" value={d?.date ?? ''} onChange={(e) => setDone({ ...d, date: e.target.value, place: d?.place ?? '', note: d?.note ?? '' })} /></div>
              <div className="field"><label className="label" htmlFor={`vp-${r.id}`}>Where</label><input id={`vp-${r.id}`} list="valley-resorts" value={d?.place ?? ''} onChange={(e) => setDone({ ...d, date: d?.date ?? today(), place: e.target.value, note: d?.note ?? '' })} /></div>
              <div className="field"><label className="label" htmlFor={`vn-${r.id}`}>Note</label><input id={`vn-${r.id}`} value={d?.note ?? ''} placeholder="How it went" onChange={(e) => setDone({ ...d, date: d?.date ?? today(), place: d?.place ?? '', note: e.target.value })} /></div>
            </div>
          )}
          {d && (
            <MediaStrip media={d?.media ?? []} onChange={(media) => setDone({ ...d, date: d?.date ?? today(), place: d?.place ?? '', note: d?.note ?? '', media })} label="Photos and videos of it" />
          )}
          {!r.logged && <div className="fields">
            <div className="field"><label className="label" htmlFor={`vt-${r.id}`}>Achievement</label><input id={`vt-${r.id}`} value={r.title} onChange={(e) => setText({ title: e.target.value })} /></div>
            <div className="field"><label className="label" htmlFor={`vh-${r.id}`}>What it takes</label><input id={`vh-${r.id}`} value={r.how} onChange={(e) => setText({ how: e.target.value })} /></div>
          </div>}
          {r.custom && <LevelSelect id={`vl-${r.id}`} value={r.level} onChange={(level) => setText({ level })} />}
          <div className="row">
            {!r.logged && (d || !r.measure) && <button type="button" className="quiet" onClick={toggle}>{d ? 'Mark as not done' : 'Mark as done'}</button>}
            {r.edited && !r.custom && <button type="button" className="link" onClick={() => { const edits = { ...v.edits }; delete edits[r.id]; setV({ edits }) }}>Reset text</button>}
            <button type="button" className="danger" style={{ marginLeft: 'auto' }} onClick={onRemove}>{r.custom || r.logged ? 'Delete' : 'Hide'}</button>
          </div>
          <datalist id="valley-resorts">{RESORTS.map((x) => <option key={x.id} value={x.name} />)}</datalist>
        </div>
      )}
    </div>
  )
}
