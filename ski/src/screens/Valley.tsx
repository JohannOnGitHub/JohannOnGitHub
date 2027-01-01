// Log → Masteries: five masteries (data/valley.ts), each with a level, a log and a list of everything
// to do. Log an achievement, a measured result or a trick; the difficulty decides the points.
import { useMemo, useState, type ReactNode } from 'react'
import { LOG_PAGES, SubNav } from '../components/SubNav'
import { Swipe } from '../components/Swipe'
import { MediaStrip } from '../components/Media'
import { fmtDate, Seg, toast, today } from '../components/ui'
import { resortById, RESORTS } from '../data/resorts'
import {
  counted, DIFFICULTY, EMPTY_VALLEY, GRABS, LEVEL_NAMES, LEVELS, logStats, measured, MOVES, onTrail, points, rowsFor, skierType, SPOTS,
  standing, TRAIL_IDS, TRAIL_TYPE, TRAILS, trickName, trickScore, type Measure, type Row,
} from '../data/valley'
import { live, newId, upsert, useStore } from '../lib/store'
import type { Level, Profile, SkiDay, Spot, Trail, Trick, Valley as V, ValleyDone } from '../lib/types'
import { RecordsSection } from './Records'

type SetV = (x: Partial<V>) => void
type View = 'log' | 'tricks' | 'all'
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

export default function Valley() {
  const profiles = useStore((s) => s.profile)
  const p = useMemo(() => live(profiles)[0], [profiles])
  const daysAll = useStore((s) => s.days)
  const gearAll = useStore((s) => s.gear)
  const days = useMemo(() => live(daysAll), [daysAll])
  const gear = useMemo(() => live(gearAll), [gearAll])
  const [trail, setTrail] = useState<Trail>('piste')
  const [view, setView] = useState<View>('log')
  if (!p) return null
  const v: V = { ...EMPTY_VALLEY, ...p.valley }
  const setV: SetV = (x) => upsert('profile', { ...p, valley: { ...v, ...x } })
  const rows = rowsFor(v, logStats(days, p, gear))
  const visible = rows.filter((r) => !v.hidden.includes(r.id))
  const at = Object.fromEntries(TRAIL_IDS.map((t) => [t, standing(onTrail(visible, t))])) as Record<Trail, ReturnType<typeof standing>>
  const levels = Object.fromEntries(TRAIL_IDS.map((t) => [t, at[t].level])) as Record<Trail, number>

  return (
    <>
      <div className="head">
        <div>
          <div className="label">Your skiing</div>
          <h1>Masteries</h1>
          <p>Log what you've done. The harder it is, the further it takes you, from level 1 to 5 in each mastery.</p>
        </div>
      </div>
      <SubNav label="Log" items={LOG_PAGES} current="valley" />

      <section className="panel skier">
        <Radar at={at} trail={trail} onTrail={setTrail} />
        <b>{skierType(levels)}</b>
      </section>

      <div className="valley-cards" role="group" aria-label="Masteries">
        {TRAIL_IDS.map((t) => {
          const st = at[t]
          return (
            <button key={t} type="button" className="valley-card" aria-pressed={trail === t} onClick={() => { setTrail(t); if (view === 'tricks') setView('log') }} style={{ ['--trail' as string]: TRAILS[t].color }}>
              <b>{TRAILS[t].name}</b>
              <span className="valley-card-level">Level {st.level}</span>
              <span className="small muted">{st.name}</span>
              <Bar got={st.next ? st.got : 1} need={st.next ? st.need : 1} />
              <span className="small muted">{st.next ? `${st.got}/${st.need} points` : 'Top level'}</span>
            </button>
          )
        })}
      </div>

      <TrailPanel key={trail} p={p} v={v} setV={setV} rows={rows} days={days} trail={trail} view={view} setView={setView} />

      <section className="panel">
        <RecordsSection p={p} />
      </section>
    </>
  )
}

/** Your skier profile: one spoke per mastery, further out is a higher level. */
function Radar({ at, trail, onTrail }: { at: Record<Trail, ReturnType<typeof standing>>; trail: Trail; onTrail: (t: Trail) => void }) {
  const cx = 160, cy = 118, R = 84
  const pt = (i: number, r: number) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / TRAIL_IDS.length; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] }
  const poly = (r: (i: number) => number) => TRAIL_IDS.map((_, i) => pt(i, r(i)).map((n) => n.toFixed(1)).join(',')).join(' ')
  const value = (t: Trail) => Math.min(5, at[t].level + (at[t].need ? at[t].got / at[t].need : 0))
  return (
    <svg className="radar" viewBox="0 0 320 228" role="img" aria-label={`Levels: ${TRAIL_IDS.map((t) => `${TRAILS[t].name} ${at[t].level}`).join(', ')}`}>
      {LEVELS.map((l) => <polygon key={l} points={poly(() => (R * l) / 5)} fill="none" stroke="var(--line)" />)}
      {TRAIL_IDS.map((t, i) => { const [x, y] = pt(i, R); return <line key={t} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" /> })}
      <polygon points={poly((i) => Math.max(2, (R * value(TRAIL_IDS[i])) / 5))} className="radar-you" />
      {TRAIL_IDS.map((t, i) => {
        const [x, y] = pt(i, Math.max(2, (R * value(t)) / 5)), [lx, ly] = pt(i, R + 15)
        return (
          <g key={t} onClick={() => onTrail(t)} style={{ cursor: 'pointer' }}>
            <circle cx={x} cy={y} r={trail === t ? 6 : 4.5} fill={TRAILS[t].color} />
            <text x={lx} y={ly + 4} textAnchor={lx > cx + 5 ? 'start' : lx < cx - 5 ? 'end' : 'middle'} fontSize="13" fontWeight="700" fill={TRAILS[t].color}>{TRAILS[t].name}</text>
          </g>
        )
      })}
    </svg>
  )
}

function Bar({ got, need }: { got: number; need: number }) {
  return <span className="ach-bar" aria-hidden="true"><i style={{ width: `${need ? Math.min(100, (got / need) * 100) : 0}%` }} /></span>
}
const Diff = ({ r }: { r: Pick<Row, 'level' | 'pts' | 'measure' | 'isDone'> }) =>
  r.measure && !r.isDone ? <span className="tag">{r.level ? `From ${points(r.level)} pts` : 'Measured'}</span>
    : r.level ? <span className="tag">{DIFFICULTY[r.level]} · {r.pts} pts</span> : null

/** Saves a change and says what it earned: points, and a level-up if there was one. */
function celebrate(before: Row[], after: Row[], title: string, trails: Trail[]) {
  for (const t of trails) {
    const a = standing(onTrail(before, t)), b = standing(onTrail(after, t))
    if (b.level > a.level) return toast(`🏆 ${TRAILS[t].name} level ${b.level}: ${LEVEL_NAMES[b.level as Level]}!`)
  }
  const sum = (x: Row[]) => counted(onTrail(x, trails[0])).reduce((n, r) => n + r.pts, 0)
  const won = sum(after) - sum(before)
  toast(won > 0 ? `🏆 ${title} · +${won} points` : `${title} logged`)
}

type PanelProps = { p: Profile; v: V; setV: SetV; rows: Row[]; days: SkiDay[]; trail: Trail; view: View; setView: (x: View) => void }
function TrailPanel({ p, v, setV, rows, days, trail, view, setView }: PanelProps) {
  const all = onTrail(rows, trail)
  const visible = rows.filter((r) => !v.hidden.includes(r.id))
  const shown = onTrail(visible, trail)
  const st = standing(shown)
  const hasTricks = trail === 'freestyle' || trail === 'freeride'
  const [trick, setTrick] = useState<Trick | null>(null)
  const undo = () => upsert('profile', { ...p, valley: v })
  const remove = (r: Row) => {
    if (r.logged) { setV({ tricks: (v.tricks ?? []).filter((t) => t.id !== r.id) }); toast(`${r.title} deleted`, undo) }
    else if (r.custom) {
      const done = { ...v.done }; delete done[r.id]
      setV({ custom: v.custom.filter((c) => c.id !== r.id), done }); toast(`${r.title} deleted`, undo)
    } else { setV({ hidden: [...v.hidden, r.id] }); toast(`${r.title} hidden`, undo) }
  }
  const cheer = (after: Row[], title: string, trails: Trail[] = [trail]) => celebrate(visible, after, title, trails)
  const row = (r: Row) => (
    <Swipe key={r.id} label={r.custom || r.logged ? 'Delete' : 'Hide'} onDelete={() => remove(r)}>
      <AchRow r={r} v={v} setV={setV} onRemove={() => remove(r)} onDone={() => cheer(visible.map((x) => (x.id === r.id ? { ...x, isDone: true, pts: x.pts || points(x.level) } : x)), r.title, r.trails)} />
    </Swipe>
  )
  const saveTrick = (t: Trick, d: ValleyDone) => {
    const rec = { ...d, ...t, id: newId('tr') }
    setV({ tricks: [...(v.tricks ?? []), rec] })
    const s = trickScore(t), trails: Trail[] = SPOTS[t.spot ?? 'medium'].natural ? [trail, trail === 'freeride' ? 'freestyle' : 'freeride'] : ['freestyle']
    cheer([...visible, { id: rec.id, trail: 'freestyle', trails, title: trickName(t), how: '', trick: t, logged: true, autoDone: false, isDone: true, done: rec, ...s }], trickName(t), trails)
    setTrick(null)
  }
  const newTrick = (x: Partial<Trick> = {}): Trick => ({ move: '180', spot: trail === 'freeride' ? 'nmedium' : 'medium', ...x })
  return (
    <section className="panel" aria-label={TRAILS[trail].name} style={{ ['--trail' as string]: TRAILS[trail].color }}>
      <div>
        <h2 style={{ color: TRAILS[trail].color }}>{TRAILS[trail].name}</h2>
        <span className="small muted">{TRAILS[trail].blurb}</span>
      </div>
      {st.next ? (
        <div>
          <div className="between"><b>Next: level {st.next}, {LEVEL_NAMES[st.next]}</b><span className="small num">{st.got}/{st.need}</span></div>
          <Bar got={st.got} need={st.need} />
          <span className="small muted">
            {st.next === 1 ? 'Everything you log counts.' : st.next === 5 ? 'Only extreme things count towards this level.' : `${DIFFICULTY[st.next]} and harder things count.`}
            {st.next < 5 && ` One ${DIFFICULTY[(st.next + 1) as Level].toLowerCase()} skill takes you straight there.`}
          </span>
        </div>
      ) : <b>Level 5, Legend: you've reached the top.</b>}

      {trick
        ? <TrickForm start={trick} onSave={saveTrick} onCancel={() => setTrick(null)} />
        : <LogIt v={v} setV={setV} rows={shown} trail={trail} next={st.next ?? 5} cheer={cheer} extra={hasTricks && <button type="button" onClick={() => setTrick(newTrick())}>+ Log a trick</button>} />}

      <Seg label="Show" options={(hasTricks ? { log: 'Your log', tricks: 'Tricks', all: 'To do' } : { log: 'Your log', all: 'To do' }) as Record<View, string>} value={view} onChange={setView} />
      {view === 'log' && <TrailLog rows={shown} days={days} trail={trail} row={row} />}
      {view === 'tricks' && <TrickTable rows={rows} trail={trail} onPick={(x) => { setTrick(newTrick(x)); requestAnimationFrame(() => document.getElementById('trick-form')?.scrollIntoView({ block: 'center' })) }} />}
      {view === 'all' && <TrailAll v={v} setV={setV} shown={shown.filter((r) => !r.trick)} hidden={all.filter((r) => v.hidden.includes(r.id))} next={st.next ?? 5} row={row} />}
      <HowItWorks />
    </section>
  )
}

const HowItWorks = () => (
  <details className="small">
    <summary>How points and levels work</summary>
    <p><b>Points.</b> Easy 10, moderate 20, hard 30, expert 40, extreme 50. With a measured result, such as a time or a height, your result decides the difficulty.</p>
    <p><b>Levels.</b> Levels 1 to 5 need 50, 100, 150, 200 and 250 points. Only things at least as hard as the level count, so easy things alone stop at level 1.</p>
    <p><b>Shortcut.</b> One expert skill puts you straight at level 3, one hard skill at level 2. You don't have to log the easy things first. Experience (ski days, places, courses, top speed) and your own achievements give points but no shortcut.</p>
    <p><b>Tricks.</b> A grab, switch, your weak side and a bigger jump add points; a small jump or a soft landing takes some away. A new variation of a trick you have gives half. Tricks off-piste count for both freestyle and freeride.</p>
    <p>The bands and times are Ski Base's own estimates, not an official scale.</p>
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
        {text && val == null ? 'Enter a number.' : l ? `That's ${DIFFICULTY[l].toLowerCase()}: ${points(l)} points.` : val != null ? 'Not on the scale yet.' : `${m.lower ? 'Under' : 'From'} ${LEVELS.filter((x) => x >= (m.min ?? 1) && (m.lower || m.bands[x - 1] > 0)).map((x) => `${fmtValue(m.bands[x - 1], m.unit)} ${DIFFICULTY[x].toLowerCase()}`).join(', ')}.`}
      </span>
    </div>
  )
}

/** Log something: search the catalogue, read what it takes, then add your result and the details. */
function LogIt({ v, setV, rows, trail, next, cheer, extra }: { v: V; setV: SetV; rows: Row[]; trail: Trail; next: Level; cheer: (after: Row[], title: string) => void; extra?: ReactNode }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [pick, setPick] = useState<{ row?: Row; title: string } | null>(null)
  const [level, setLevel] = useState<Level>(next)
  const [text, setText] = useState('')
  const [d, setD] = useState<ValleyDone>(blank)
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const hits = rows
    .filter((r) => !r.trick && !r.old && (r.measure || (!r.isDone && !r.auto)))
    .filter((r) => words.every((w) => `${r.title} ${r.how} ${r.level ? DIFFICULTY[r.level] : ''}`.toLowerCase().includes(w)))
    .sort((a, b) => Number(a.isDone) - Number(b.isDone) || Math.abs((a.level ?? next) - next) - Math.abs((b.level ?? next) - next))
  const choose = (x: { row?: Row; title: string }) => { setPick(x); setD(blank()); setText(''); setLevel(x.row?.level ?? next); setOpen(false) }
  const reset = () => { setPick(null); setQ(''); setOpen(false) }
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
      setV({ done: { ...v.done, [r.id]: { ...rec, ...(past.length ? { past } : {}) } } })
      const top = val != null && r.value != null && r.autoDone && !m.lower ? Math.max(val, r.value) : val
      const l = (top != null ? measured(m, top) : null) ?? r.level ?? 1
      cheer(rows.map((x) => (x.id === r.id ? { ...x, isDone: true, level: l, pts: points(l) } : x)), r.title)
    } else if (r) {
      const custom = r.custom ? v.custom.map((c) => (c.id === r.id ? { ...c, level } : c)) : v.custom
      setV({ custom, done: { ...v.done, [r.id]: rec } })
      cheer(rows.map((x) => (x.id === r.id ? { ...x, isDone: true, level, pts: points(level) } : x)), r.title)
    } else {
      const own = { id: newId('va'), trail, title: pick.title, how: '', level }
      setV({ custom: [...v.custom, own], done: { ...v.done, [own.id]: rec } })
      cheer([...rows, { ...own, trails: [trail], custom: true, autoDone: false, isDone: true, pts: points(level) }], own.title)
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
      {!open && extra}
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
        {LEVELS.map((l) => <option key={l} value={l}>{DIFFICULTY[l]} · {points(l)} points</option>)}
      </select>
    </div>
  )
}

/** Build a trick: the move, the grab and where, with its difficulty as you go. */
function TrickForm({ start, onSave, onCancel }: { start: Trick; onSave: (t: Trick, d: ValleyDone) => void; onCancel: () => void }) {
  const [t, setT] = useState<Trick>(start)
  const [d, setD] = useState<ValleyDone>(blank)
  const s = trickScore(t), flip = MOVES.find((m) => m.id === t.move)?.flip
  return (
    <form id="trick-form" className="logit stack" onSubmit={(e) => { e.preventDefault(); onSave(t, { ...d, place: d.place.trim(), note: d.note.trim() }) }}>
      <div className="between"><b>{trickName(t)}</b><span className="tag">{DIFFICULTY[s.level]} · {s.pts} pts</span></div>
      <div className="fields">
        <div className="field"><label className="label" htmlFor="tr-m">Trick</label><select id="tr-m" value={t.move} onChange={(e) => setT({ ...t, move: e.target.value })}>{MOVES.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
        <div className="field"><label className="label" htmlFor="tr-g">Grab</label><select id="tr-g" value={t.grab ?? ''} onChange={(e) => setT({ ...t, grab: e.target.value || undefined })}><option value="">No grab</option>{GRABS.map((g) => <option key={g}>{g}</option>)}</select></div>
      </div>
      <div className="field"><label className="label" htmlFor="tr-s">Where</label><select id="tr-s" value={t.spot} onChange={(e) => setT({ ...t, spot: e.target.value as Spot })}>{(Object.keys(SPOTS) as Spot[]).map((x) => <option key={x} value={x}>{SPOTS[x].name}</option>)}</select></div>
      <div className="row">
        <button type="button" className="chip" aria-pressed={!!t.switch} onClick={() => setT({ ...t, switch: !t.switch })}>Switch takeoff</button>
        <button type="button" className="chip" aria-pressed={!!t.off} onClick={() => setT({ ...t, off: !t.off })}>Weak side</button>
      </div>
      {flip && <span className="small muted">Learn flips and corks on an airbag or trampoline first.</span>}
      <Details d={d} setD={setD} />
      <div className="row"><button type="submit">Log it</button><button type="button" className="quiet" onClick={onCancel}>Cancel</button></div>
    </form>
  )
}

/** The trick checklist: each move against the size of jump, with the grabs you've done. */
function TrickTable({ rows, trail, onPick }: { rows: Row[]; trail: Trail; onPick: (t: Partial<Trick>) => void }) {
  const cols: [Spot, string][] = trail === 'freeride' ? [['nsmall', 'Small'], ['nmedium', 'Medium'], ['nlarge', 'Big']] : [['flat', 'Butter'], ['small', 'S'], ['medium', 'M'], ['large', 'L'], ['xl', 'XL']]
  const mine = rows.filter((r) => r.trick && r.isDone).map((r) => r.trick!)
  const spotOf = (t: Trick) => t.spot ?? 'medium'
  const here = mine.filter((t) => cols.some(([c]) => c === spotOf(t)))
  return (
    <div className="stack">
      <span className="small muted">{trail === 'freeride' ? 'Tricks off-piste. Park tricks are under Freestyle.' : 'Tricks in the park, by size of jump.'} Tap a square to log one.</span>
      <table className="tricks">
        <thead><tr><th>Trick</th>{cols.map(([c, n]) => <th key={c}>{n}</th>)}</tr></thead>
        <tbody>
          {MOVES.map((m) => {
            const got = here.filter((t) => t.move === m.id)
            const extra = [...new Set(got.flatMap((t) => [t.grab && t.grab !== 'Other' ? t.grab : '', t.switch ? 'Switch' : '', t.off ? 'Weak side' : '']).filter(Boolean))]
            return (
              <tr key={m.id}>
                <td><b>{m.name}</b>{extra.length > 0 && <span className="small muted">{extra.join(', ')}</span>}</td>
                {cols.map(([c, n]) => {
                  const k = got.filter((t) => spotOf(t) === c).length
                  return <td key={c}>{c === 'flat' && !['180', '360', '540', '720'].includes(m.id) ? null : <button type="button" className={`trick-cell${k ? ' on' : ''}`} aria-label={`${m.name}, ${n}: ${k ? `done ${k}` : 'not done'}. Log it`} onClick={() => onPick({ move: m.id, spot: c })}>{k > 1 ? k : k ? '✓' : ''}</button>}</td>
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** One mastery's log: achievements and ski days, newest first. */
function TrailLog({ rows, days, trail, row }: { rows: Row[]; days: SkiDay[]; trail: Trail; row: (r: Row) => ReactNode }) {
  const [all, setAll] = useState(false)
  const type = TRAIL_TYPE[trail]
  const mine = type ? days.filter((d) => d.types.includes(type)) : []
  const got = rows.filter((r) => r.isDone)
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
        : <p className="small muted">Nothing here yet. Log the first thing you've done above.</p>}
      {entries.length > 15 && <button type="button" className="quiet" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${entries.length}`}</button>}
    </>
  )
}

/** Everything there is to do in a mastery: measured things first, then by difficulty. */
function TrailAll({ v, setV, shown, hidden, next, row }: { v: V; setV: SetV; shown: Row[]; hidden: Row[]; next: Level; row: (r: Row) => ReactNode }) {
  const [open, setOpen] = useState<string>(String(next))
  const run = (r: Row) => r.id.startsWith('p-run-')
  const groups: { id: string; name: string; sub: string; rows: Row[] }[] = [
    { id: 'm', name: 'Your best', sub: 'your result decides the points', rows: shown.filter((r) => r.measure && !run(r)) },
    { id: 'r', name: 'Legendary runs', sub: 'Europe’s famous pistes', rows: shown.filter(run) },
    ...LEVELS.map((l) => ({ id: String(l), name: DIFFICULTY[l], sub: `${points(l)} points each`, rows: shown.filter((r) => r.level === l && !r.measure && !run(r)) })),
    { id: 'u', name: 'Your own', sub: 'choose how hard they are to get points', rows: shown.filter((r) => !r.level && !r.measure) },
  ]
  return (
    <>
      <div className="levels">
        {groups.filter((g) => g.rows.length).map((g) => {
          const on = open === g.id
          return (
            <div key={g.id} className="level">
              <button type="button" className="level-head" aria-expanded={on} onClick={() => setOpen(on ? '' : g.id)}>
                <span><b>{g.name}</b> <span className="small muted">{g.sub}</span></span>
                <span className="small muted num">{g.rows.filter((r) => r.isDone).length}/{g.rows.length}</span>
                <span aria-hidden="true">{on ? '▾' : '›'}</span>
              </button>
              {on && <div className="list">{g.rows.map(row)}</div>}
            </div>
          )
        })}
      </div>
      {hidden.length > 0 && (
        <p className="small muted">
          Hidden: {hidden.map((r, i) => (
            <span key={r.id}>{i ? ', ' : ''}{r.title} <button type="button" className="link" onClick={() => setV({ hidden: v.hidden.filter((x) => x !== r.id) })}>show</button></span>
          ))}
        </p>
      )}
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
    else if (!r.autoDone) { setDone({ date: today(), place: '', note: '' }); onDone(); setOpen(true) }
    else setOpen(true)
  }
  return (
    <div className="item ach-row">
      <button type="button" className={`ach-dot${r.isDone ? ' on' : ''}`} style={{ ['--trail' as string]: col }} aria-pressed={r.isDone} aria-label={r.isDone ? `${r.title}: done` : `Mark ${r.title} as done`} onClick={toggle}>{r.isDone ? '✓' : ''}</button>
      <div className="ach-body" onClick={() => setOpen(!open)}>
        <div className="name">{r.title}{r.custom && <span className="tag" style={{ marginLeft: 6 }}>Yours</span>} <Diff r={r} /></div>
        <div className="sub">
          {d ? [r.value != null && fmtValue(r.value, r.measure!.unit), r.logged && r.how, d.date && fmtDate(d.date, { day: 'numeric', month: 'short', year: 'numeric' }), d.place, d.note].filter(Boolean).join(' · ') || 'Done'
            : r.autoDone ? (r.value != null ? `${fmtValue(r.value, r.measure!.unit)}, from your records` : 'Reached, from your log')
            : r.how}
          {r.auto && !r.isDone && r.progress && <> · <b className="num">{r.progress}</b></>}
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
          {(d || r.autoDone) && (
            <div className="fields">
              <div className="field"><label className="label" htmlFor={`vd-${r.id}`}>When</label><input id={`vd-${r.id}`} type="date" value={d?.date ?? ''} onChange={(e) => setDone({ ...d, date: e.target.value, place: d?.place ?? '', note: d?.note ?? '' })} /></div>
              <div className="field"><label className="label" htmlFor={`vp-${r.id}`}>Where</label><input id={`vp-${r.id}`} list="valley-resorts" value={d?.place ?? ''} onChange={(e) => setDone({ ...d, date: d?.date ?? today(), place: e.target.value, note: d?.note ?? '' })} /></div>
              <div className="field"><label className="label" htmlFor={`vn-${r.id}`}>Note</label><input id={`vn-${r.id}`} value={d?.note ?? ''} placeholder="How it went" onChange={(e) => setDone({ ...d, date: d?.date ?? today(), place: d?.place ?? '', note: e.target.value })} /></div>
            </div>
          )}
          {(d || r.autoDone) && (
            <MediaStrip media={d?.media ?? []} onChange={(media) => setDone({ ...d, date: d?.date ?? today(), place: d?.place ?? '', note: d?.note ?? '', media })} label="Photos and videos of it" />
          )}
          {!r.logged && <div className="fields">
            <div className="field"><label className="label" htmlFor={`vt-${r.id}`}>Achievement</label><input id={`vt-${r.id}`} value={r.title} onChange={(e) => setText({ title: e.target.value })} /></div>
            <div className="field"><label className="label" htmlFor={`vh-${r.id}`}>What it takes</label><input id={`vh-${r.id}`} value={r.how} onChange={(e) => setText({ how: e.target.value })} /></div>
          </div>}
          {r.custom && <LevelSelect id={`vl-${r.id}`} value={r.level} onChange={(level) => setText({ level })} />}
          <div className="row">
            {!r.autoDone && !r.logged && (d || !r.measure) && <button type="button" className="quiet" onClick={toggle}>{d ? 'Mark as not done' : 'Mark as done'}</button>}
            {r.edited && !r.custom && <button type="button" className="link" onClick={() => { const edits = { ...v.edits }; delete edits[r.id]; setV({ edits }) }}>Reset text</button>}
            <button type="button" className="danger" style={{ marginLeft: 'auto' }} onClick={onRemove}>{r.custom || r.logged ? 'Delete' : 'Hide'}</button>
          </div>
          <datalist id="valley-resorts">{RESORTS.map((x) => <option key={x.id} value={x.name} />)}</datalist>
        </div>
      )}
    </div>
  )
}
