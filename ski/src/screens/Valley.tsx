// Log → Valley of Achievements: pick one of four trails (piste, freeride, freestyle, touring), then
// log what you've done. Harder things give more points, points take you up five levels (see
// data/valley.ts), and each trail has its own log of achievements and ski days.
import { useMemo, useState, type ReactNode } from 'react'
import { LOG_PAGES, SubNav } from '../components/SubNav'
import { Swipe } from '../components/Swipe'
import { MediaStrip } from '../components/Media'
import { fmtDate, Seg, toast } from '../components/ui'
import { resortById, RESORTS } from '../data/resorts'
import { ACHIEVEMENTS, DIFFICULTY, EMPTY_VALLEY, LEVEL_NAMES, levelNeeds, levelPoints, levelReached, LEVELS, logStats, points, TRAIL_TYPE, TRAILS, type Ach, type LogStats } from '../data/valley'
import { live, newId, upsert, useStore } from '../lib/store'
import type { Level, Profile, SkiDay, Trail, Valley as V, ValleyDone } from '../lib/types'
import { RecordsSection } from './Records'

type Row = Ach & { custom?: boolean; edited?: boolean; autoDone: boolean; progress?: string; done?: ValleyDone }
const TRAIL_IDS = Object.keys(TRAILS) as Trail[]
const today = () => new Date().toISOString().slice(0, 10)

function rowsFor(v: V, stats: LogStats): Row[] {
  const base: Ach[] = [...ACHIEVEMENTS, ...v.custom]
  return base.map((a) => {
    const e = v.edits[a.id]
    const auto = a.auto?.(stats)
    return {
      ...a, title: e?.title || a.title, how: e?.how ?? a.how, edited: !!e,
      custom: v.custom.some((c) => c.id === a.id), autoDone: !!auto?.done, progress: auto?.progress, done: v.done[a.id],
    }
  })
}
const isDone = (r: Row) => r.autoDone || !!r.done
const scored = (rows: Row[], also?: string) => rows.map((r) => ({ level: r.level, done: isDone(r) || r.id === also }))
/** Where you stand on one trail: the level reached, and the points towards the next one. */
function standing(rows: Row[]) {
  const sc = scored(rows)
  const level = levelReached(sc)
  const next = level < 5 ? ((level + 1) as Level) : null
  const need = next ? levelNeeds(next) : 0
  return { level, next, name: level ? LEVEL_NAMES[level as Level] : 'Not started', got: next ? Math.min(levelPoints(sc, next), need) : 0, need }
}
/** The level you'd reach by adding this one, if that's a step up. */
function levelUpWith(rows: Row[], id: string): Level | null {
  const n = levelReached(scored(rows, id))
  return n > levelReached(scored(rows)) ? (n as Level) : null
}
const cheer = (r: { title: string; trail: Trail; level?: Level }, up: Level | null) =>
  up ? `🏆 ${TRAILS[r.trail].name} level ${up}: ${LEVEL_NAMES[up]}!` : `🏆 ${r.title}${r.level ? ` · +${points(r.level)} points` : ''}`

export default function Valley() {
  const profiles = useStore((s) => s.profile)
  const p = useMemo(() => live(profiles)[0], [profiles])
  const daysAll = useStore((s) => s.days)
  const days = useMemo(() => live(daysAll), [daysAll])
  const [trail, setTrail] = useState<Trail>('piste')
  const [view, setView] = useState<'log' | 'all'>('log')
  if (!p) return null
  const v: V = { ...EMPTY_VALLEY, ...p.valley }
  const setV = (x: Partial<V>) => upsert('profile', { ...p, valley: { ...v, ...x } })
  const stats = logStats(days, p)
  const rows = rowsFor(v, stats)
  const visible = rows.filter((r) => !v.hidden.includes(r.id))
  const done = visible.filter(isDone).length

  return (
    <>
      <div className="head">
        <div>
          <div className="label">Milestones</div>
          <h1>Valley of Achievements</h1>
          <p>Pick a kind of skiing and log what you've done. The harder it is, the more points you get towards your next level.</p>
        </div>
      </div>
      <SubNav label="Log" items={LOG_PAGES} current="valley" />

      <div className="valley-cards" role="group" aria-label="Kind of skiing">
        {TRAIL_IDS.map((t) => {
          const st = standing(visible.filter((r) => r.trail === t))
          return (
            <button key={t} type="button" className="valley-card" aria-pressed={trail === t} onClick={() => setTrail(t)} style={{ ['--trail' as string]: TRAILS[t].color }}>
              <b>{TRAILS[t].name}</b>
              <span className="valley-card-level">{st.level ? `Level ${st.level}` : 'Level 0'}</span>
              <span className="small muted">{st.name}</span>
              <Bar got={st.next ? st.got : 1} need={st.next ? st.need : 1} />
              <span className="small muted num">{st.next ? `${st.got}/${st.need} pts to level ${st.next}` : 'All levels done'}</span>
            </button>
          )
        })}
      </div>

      <section className="panel valley-panel">
        <ValleyArt rows={visible} trail={trail} onTrail={setTrail} />
        <p className="small muted" style={{ textAlign: 'center', margin: 0 }}>{done} of {visible.length} achievements reached</p>
      </section>

      <TrailPanel key={trail} p={p} v={v} setV={setV} rows={rows} days={days} trail={trail} view={view} setView={setView} />

      <section className="panel">
        <RecordsSection p={p} />
      </section>
    </>
  )
}

/** The valley: four trails climbing to four peaks, a camp per level, and a solid line as far as you've come. */
function ValleyArt({ rows, trail, onTrail }: { rows: Row[]; trail: Trail; onTrail: (t: Trail) => void }) {
  const W = 400, H = 230, start = { x: 200, y: 222 }
  const peaks: Record<Trail, { x: number; y: number; c: number }> = {
    piste: { x: 62, y: 70, c: 120 }, freeride: { x: 158, y: 30, c: 175 }, freestyle: { x: 250, y: 52, c: 228 }, touring: { x: 342, y: 22, c: 290 },
  }
  const pt = (t: Trail, u: number) => {
    const pk = peaks[t], c = { x: pk.c, y: 150 }
    const x = (1 - u) ** 2 * start.x + 2 * (1 - u) * u * c.x + u * u * pk.x
    const y = (1 - u) ** 2 * start.y + 2 * (1 - u) * u * c.y + u * u * pk.y
    return { x, y }
  }
  return (
    <svg className="valley-art" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The valley with four trails">
      <defs>
        <linearGradient id="vsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfe3f7" /><stop offset="1" stopColor="#f4f8fc" /></linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#vsky)" rx="14" />
      <path d={`M0 ${H} L0 150 L62 ${peaks.piste.y - 6} L110 120 L158 ${peaks.freeride.y - 6} L205 105 L250 ${peaks.freestyle.y - 6} L295 98 L342 ${peaks.touring.y - 6} L400 130 L400 ${H} Z`} fill="#dce8f4" stroke="#9fb6cf" strokeWidth="1.5" />
      {TRAIL_IDS.map((t) => {
        const pk = peaks[t]
        return <path key={`cap-${t}`} d={`M${pk.x - 16} ${pk.y + 14} L${pk.x} ${pk.y - 6} L${pk.x + 16} ${pk.y + 14} Z`} fill="#fff" />
      })}
      <path d={`M0 ${H} Q200 160 400 ${H} Z`} fill="#eef4fa" />
      {TRAIL_IDS.map((t) => {
        const tr = rows.filter((r) => r.trail === t)
        const st = standing(tr)
        const at = (st.level + (st.need ? st.got / st.need : 0)) / 5
        const line = (to: number) => Array.from({ length: 21 }, (_, i) => pt(t, (i / 20) * to)).map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' ')
        const col = TRAILS[t].color
        const all = st.level === 5
        const pk = peaks[t]
        return (
          <g key={t} onClick={() => onTrail(t)} style={{ cursor: 'pointer', opacity: trail === t ? 1 : 0.55 }}>
            <path d={line(1)} fill="none" stroke={col} strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" />
            {at > 0 && <path d={line(Math.min(at, 1))} fill="none" stroke={col} strokeWidth="4.5" strokeLinecap="round" />}
            {LEVELS.map((l) => {
              const q = pt(t, l / 5), on = st.level >= l
              return (
                <g key={l}>
                  <circle cx={q.x} cy={q.y} r="8.5" fill={on ? col : '#fff'} stroke={col} strokeWidth="2"><title>{`${TRAILS[t].name}, level ${l}: ${LEVEL_NAMES[l]}`}</title></circle>
                  <text x={q.x} y={q.y + 3.6} textAnchor="middle" fontSize="10" fontWeight="700" fill={on ? '#fff' : col}>{l}</text>
                </g>
              )
            })}
            {all && <g transform={`translate(${pk.x} ${pk.y - 8})`}><line x1="0" y1="0" x2="0" y2="-18" stroke="#16314f" strokeWidth="2" /><path d="M0 -18 L14 -13 L0 -8 Z" fill={col} /></g>}
          </g>
        )
      })}
      <circle cx={start.x} cy={start.y} r="6" fill="#16314f" />
    </svg>
  )
}

function Bar({ got, need }: { got: number; need: number }) {
  return <span className="ach-bar" aria-hidden="true"><i style={{ width: `${need ? Math.min(100, (got / need) * 100) : 0}%` }} /></span>
}
const Diff = ({ level }: { level?: Level }) => (level ? <span className="tag num">{DIFFICULTY[level]} · {points(level)} pts</span> : null)

type PanelProps = { p: Profile; v: V; setV: (x: Partial<V>) => void; rows: Row[]; days: SkiDay[]; trail: Trail; view: 'log' | 'all'; setView: (x: 'log' | 'all') => void }
function TrailPanel({ p, v, setV, rows, days, trail, view, setView }: PanelProps) {
  const all = rows.filter((r) => r.trail === trail)
  const shown = all.filter((r) => !v.hidden.includes(r.id))
  const st = standing(shown)
  const remove = (r: Row) => {
    if (r.custom) {
      const done = { ...v.done }; delete done[r.id]
      setV({ custom: v.custom.filter((c) => c.id !== r.id), done })
      toast(`${r.title} deleted`, () => upsert('profile', { ...p, valley: v }))
    } else {
      setV({ hidden: [...v.hidden, r.id] })
      toast(`${r.title} hidden`, () => upsert('profile', { ...p, valley: v }))
    }
  }
  const row = (r: Row) => (
    <Swipe key={r.id} label={r.custom ? 'Delete' : 'Hide'} onDelete={() => remove(r)}>
      <AchRow r={r} v={v} setV={setV} onRemove={() => remove(r)} levelUp={levelUpWith(shown, r.id)} />
    </Swipe>
  )
  return (
    <section className="panel" aria-label={`${TRAILS[trail].name} progress`} style={{ ['--trail' as string]: TRAILS[trail].color }}>
      <div>
        <h2 style={{ color: TRAILS[trail].color }}>{TRAILS[trail].name}</h2>
        <span className="small muted">{TRAILS[trail].blurb}</span>
      </div>
      {st.next ? (
        <div>
          <div className="between"><b>Level {st.next}: {LEVEL_NAMES[st.next]}</b><span className="small num">{st.got}/{st.need} points</span></div>
          <Bar got={st.got} need={st.need} />
          <span className="small muted">{st.next === 1 ? 'Everything you log counts.' : st.next === 5 ? 'Only extreme things count towards this level.' : `${DIFFICULTY[st.next]} and harder things count towards this level.`}</span>
        </div>
      ) : <b>Level 5, Legend: you've reached the top.</b>}
      <LogIt v={v} setV={setV} rows={shown} trail={trail} next={st.next ?? 5} />
      <Seg label="Show" options={{ log: 'Your log', all: 'Everything to do' }} value={view} onChange={setView} />
      {view === 'log'
        ? <TrailLog rows={shown} days={days} trail={trail} row={row} />
        : <TrailAll v={v} setV={setV} shown={shown} hidden={all.filter((r) => v.hidden.includes(r.id))} next={st.next ?? 5} row={row} />}
      <details className="small">
        <summary>How points work</summary>
        <p>Easy 10, moderate 20, hard 30, expert 40, extreme 50. Each achievement counts once.</p>
        <p>A level counts only things at least as hard as the level, so easy things alone won't take you past level 1. Hard things also count towards the levels below, so you never have to log beginner things first.</p>
        <p>Levels 1 to 5 need 50, 100, 150, 200 and 250 points: about five things each, and you choose which.</p>
      </details>
    </section>
  )
}

/** Log something: search the catalogue, read what it takes, then add when, where, a comment and media. */
function LogIt({ v, setV, rows, trail, next }: { v: V; setV: (x: Partial<V>) => void; rows: Row[]; trail: Trail; next: Level }) {
  const blank = (): ValleyDone => ({ date: today(), place: '', note: '', media: [] })
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [pick, setPick] = useState<{ row?: Row; title: string } | null>(null)
  const [level, setLevel] = useState<Level>(next)
  const [d, setD] = useState<ValleyDone>(blank)
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const left = rows.filter((r) => !isDone(r) && !r.auto)
  const hits = left
    .filter((r) => words.every((w) => `${r.title} ${r.how} ${r.level ? DIFFICULTY[r.level] : ''}`.toLowerCase().includes(w)))
    .sort((a, b) => Math.abs((a.level ?? 9) - next) - Math.abs((b.level ?? 9) - next))
  const choose = (x: { row?: Row; title: string }) => { setPick(x); setD(blank()); setLevel(x.row?.level ?? next); setOpen(false) }
  const reset = () => { setPick(null); setQ(''); setOpen(false) }
  const save = () => {
    if (!pick) return
    const rec: ValleyDone = { ...d, place: d.place.trim(), note: d.note.trim() }
    if (pick.row) {
      const custom = pick.row.custom ? v.custom.map((c) => (c.id === pick.row!.id ? { ...c, level } : c)) : v.custom
      const next = rows.map((r) => (r.id === pick.row!.id ? { ...r, level } : r))
      setV({ custom, done: { ...v.done, [pick.row.id]: rec } })
      toast(cheer({ ...pick.row, level }, levelUpWith(next, pick.row.id)))
    } else {
      const own = { id: newId('va'), trail, title: pick.title, how: '', level }
      setV({ custom: [...v.custom, own], done: { ...v.done, [own.id]: rec } })
      toast(cheer(own, levelUpWith([...rows, { ...own, custom: true, autoDone: false }], own.id)))
    }
    reset()
  }
  if (!pick) return (
    <div className="logit">
      <label className="label" htmlFor="logit-q">Log something you've done</label>
      <input id="logit-q" type="search" autoComplete="off" placeholder="Search, e.g. couloir, 180, kick turn" value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true) }} />
      {open && (
        <div className="logit-list">
          <span className="small muted">{q.trim() ? `${hits.length} found` : 'Good next steps for you'}</span>
          {hits.slice(0, q.trim() ? 20 : 8).map((r) => (
            <button key={r.id} type="button" className="logit-opt" onClick={() => choose({ row: r, title: r.title })}>
              <span><b>{r.title}</b><span className="small muted">{r.how}</span></span><Diff level={r.level} />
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
      <div className="between"><b>{pick.title}</b>{pick.row?.level && !pick.row.custom && <Diff level={pick.row.level} />}</div>
      {pick.row?.how && <p className="small muted" style={{ margin: 0 }}>{pick.row.how}</p>}
      {(!pick.row || pick.row.custom) && <LevelSelect id="logit-level" value={level} onChange={setLevel} />}
      <div className="fields">
        <div className="field"><label className="label" htmlFor="logit-d">When</label><input id="logit-d" type="date" max={today()} value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} /></div>
        <div className="field"><label className="label" htmlFor="logit-p">Where</label><input id="logit-p" list="logit-resorts" value={d.place} onChange={(e) => setD({ ...d, place: e.target.value })} /></div>
      </div>
      <div className="field"><label className="label" htmlFor="logit-n">How was it?</label><textarea id="logit-n" rows={2} placeholder="Your comment (optional)" value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} /></div>
      <MediaStrip media={d.media ?? []} onChange={(media) => setD((x) => ({ ...x, media }))} label="Photos and videos of it" />
      <div className="row"><button type="submit">Log it · +{points(level)} points</button><button type="button" className="quiet" onClick={reset}>Cancel</button></div>
      <datalist id="logit-resorts">{RESORTS.map((x) => <option key={x.id} value={x.name} />)}</datalist>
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

/** One trail's log: achievements and ski days, newest first. */
function TrailLog({ rows, days, trail, row }: { rows: Row[]; days: SkiDay[]; trail: Trail; row: (r: Row) => ReactNode }) {
  const [all, setAll] = useState(false)
  const mine = days.filter((d) => d.types.includes(TRAIL_TYPE[trail]))
  const got = rows.filter(isDone)
  const entries = [
    ...got.map((r) => ({ date: r.done?.date ?? '', el: row(r) })),
    ...mine.map((d) => ({
      date: d.date,
      el: (
        <div key={d.id} className="item trail-entry">
          <span aria-hidden="true">⛷</span>
          <div><div className="name">{resortById(d.resortId)?.name ?? (d.place || 'Ski day')}</div><div className="sub trail-sub">{[fmtDate(d.date, { day: 'numeric', month: 'short', year: 'numeric' }), d.highlight || d.notes].filter(Boolean).join(' · ')}</div></div>
        </div>
      ),
    })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <>
      <span className="small muted">{got.length} {got.length === 1 ? 'achievement' : 'achievements'} · {mine.length} ski {mine.length === 1 ? 'day' : 'days'}</span>
      {entries.length ? <div className="list">{(all ? entries : entries.slice(0, 15)).map((e) => e.el)}</div>
        : <p className="small muted">Nothing here yet. Log your first {TRAILS[trail].name.toLowerCase()} achievement above.</p>}
      {entries.length > 15 && <button type="button" className="quiet" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${entries.length}`}</button>}
    </>
  )
}

/** Everything there is to do on a trail, grouped by how hard it is. */
function TrailAll({ v, setV, shown, hidden, next, row }: { v: V; setV: (x: Partial<V>) => void; shown: Row[]; hidden: Row[]; next: Level; row: (r: Row) => ReactNode }) {
  const [open, setOpen] = useState<number>(next)
  const unrated = shown.filter((r) => !r.level)
  return (
    <>
      <div className="levels">
        {LEVELS.map((l) => {
          const lr = shown.filter((r) => r.level === l)
          if (!lr.length) return null
          const on = open === l
          return (
            <div key={l} className="level">
              <button type="button" className="level-head" aria-expanded={on} onClick={() => setOpen(on ? 0 : l)}>
                <span><b>{DIFFICULTY[l]}</b> <span className="small muted">{points(l)} points each</span></span>
                <span className="small muted num">{lr.filter(isDone).length}/{lr.length}</span>
                <span aria-hidden="true">{on ? '▾' : '›'}</span>
              </button>
              {on && <div className="list">{lr.map(row)}</div>}
            </div>
          )
        })}
      </div>
      {unrated.length > 0 && <><span className="label">Your own, no points yet</span><div className="list">{unrated.map(row)}</div></>}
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

function AchRow({ r, v, setV, onRemove, levelUp }: { levelUp: Level | null; r: Row; v: V; setV: (x: Partial<V>) => void; onRemove: () => void }) {
  const [open, setOpen] = useState(false)
  const col = TRAILS[r.trail].color
  const d = r.done
  const setDone = (x: ValleyDone | null) => {
    const done = { ...v.done }
    if (x) done[r.id] = x; else delete done[r.id]
    setV({ done })
  }
  const setText = (x: { title?: string; how?: string; level?: Level }) => {
    if (r.custom) setV({ custom: v.custom.map((c) => (c.id === r.id ? { ...c, ...x } : c)) })
    else setV({ edits: { ...v.edits, [r.id]: { title: r.title, how: r.how, ...x } } })
  }
  const toggle = () => {
    if (d) { setDone(null); toast(`${r.title} unmarked`) }
    else if (!r.autoDone) { setDone({ date: today(), place: '', note: '' }); toast(cheer(r, levelUp)); setOpen(true) }
    else setOpen(true)
  }
  return (
    <div className="item ach-row">
      <button type="button" className={`ach-dot${isDone(r) ? ' on' : ''}`} style={{ ['--trail' as string]: col }} aria-pressed={isDone(r)} aria-label={isDone(r) ? `${r.title}: done` : `Mark ${r.title} as done`} onClick={toggle}>{isDone(r) ? '✓' : ''}</button>
      <div className="ach-body" onClick={() => setOpen(!open)}>
        <div className="name">{r.title}{r.custom && <span className="tag" style={{ marginLeft: 6 }}>Yours</span>} <Diff level={r.level} /></div>
        <div className="sub">
          {d ? [d.date && fmtDate(d.date, { day: 'numeric', month: 'short', year: 'numeric' }), d.place, d.note].filter(Boolean).join(' · ') || 'Done'
            : r.autoDone ? 'Reached, from your ski log'
            : r.how}
          {r.auto && !isDone(r) && r.progress && <> · <b className="num">{r.progress}</b></>}
        </div>
      </div>
      <button type="button" className="link" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Done' : 'Edit'}</button>
      {!open && (d?.media?.length ?? 0) > 0 && <div className="ach-media" style={{ gridColumn: '2 / -1' }}><MediaStrip media={d!.media!} /></div>}
      {open && (
        <div className="stack" style={{ gridColumn: '1 / -1' }}>
          {(d || r.autoDone) && (
            <div className="fields">
              <div className="field"><label className="label" htmlFor={`vd-${r.id}`}>When</label><input id={`vd-${r.id}`} type="date" value={d?.date ?? ''} onChange={(e) => setDone({ ...d, date: e.target.value, place: d?.place ?? '', note: d?.note ?? '' })} /></div>
              <div className="field"><label className="label" htmlFor={`vp-${r.id}`}>Where</label><input id={`vp-${r.id}`} list="valley-resorts" value={d?.place ?? ''} onChange={(e) => setDone({ ...d, date: d?.date ?? today(), place: e.target.value, note: d?.note ?? '' })} /></div>
              <div className="field"><label className="label" htmlFor={`vn-${r.id}`}>Note</label><input id={`vn-${r.id}`} value={d?.note ?? ''} placeholder="How it went" onChange={(e) => setDone({ ...d, date: d?.date ?? today(), place: d?.place ?? '', note: e.target.value })} /></div>
            </div>
          )}
          {(d || r.autoDone) && (
            <MediaStrip media={d?.media ?? []} onChange={(media) => setDone({ date: d?.date ?? today(), place: d?.place ?? '', note: d?.note ?? '', media })} label="Photos and videos of it" />
          )}
          <div className="fields">
            <div className="field"><label className="label" htmlFor={`vt-${r.id}`}>Achievement</label><input id={`vt-${r.id}`} value={r.title} onChange={(e) => setText({ title: e.target.value })} /></div>
            <div className="field"><label className="label" htmlFor={`vh-${r.id}`}>What it takes</label><input id={`vh-${r.id}`} value={r.how} onChange={(e) => setText({ how: e.target.value })} /></div>
          </div>
          {r.custom && <LevelSelect id={`vl-${r.id}`} value={r.level} onChange={(level) => setText({ level })} />}
          <div className="row">
            {!r.autoDone && <button type="button" className="quiet" onClick={toggle}>{d ? 'Mark as not done' : 'Mark as done'}</button>}
            {r.edited && !r.custom && <button type="button" className="link" onClick={() => { const edits = { ...v.edits }; delete edits[r.id]; setV({ edits }) }}>Reset text</button>}
            <button type="button" className="danger" style={{ marginLeft: 'auto' }} onClick={onRemove}>{r.custom ? 'Delete' : 'Hide'}</button>
          </div>
          <datalist id="valley-resorts">{RESORTS.map((x) => <option key={x.id} value={x.name} />)}</datalist>
        </div>
      )}
    </div>
  )
}
