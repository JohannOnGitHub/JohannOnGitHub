// Log → Valley of Achievements: pick one of four trails (piste, freeride, freestyle, touring), then
// see its progress. Each trail has five levels of five achievements, and its own log of ski days and
// achievements. Tick them off with date, place and a note; edit, hide, or add your own.
import { useMemo, useState } from 'react'
import { LOG_PAGES, SubNav } from '../components/SubNav'
import { Swipe } from '../components/Swipe'
import { MediaStrip } from '../components/Media'
import { fmtDate, Seg, toast } from '../components/ui'
import { resortById, RESORTS } from '../data/resorts'
import { ACHIEVEMENTS, EMPTY_VALLEY, LEVEL_NAMES, levelReached, LEVELS, logStats, TRAIL_TYPE, TRAILS, type Ach, type Level, type LogStats } from '../data/valley'
import { live, newId, upsert, useStore } from '../lib/store'
import type { Profile, SkiDay, Trail, Valley as V, ValleyDone } from '../lib/types'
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
const reached = (rows: Row[]) => levelReached(rows.map((r) => ({ level: r.level, done: isDone(r) })))
/** Where you stand on one trail: the level reached, the one you're working on, and how far into it. */
function standing(rows: Row[]) {
  const level = reached(rows)
  const next = level < 5 ? ((level + 1) as Level) : null
  const inNext = next ? rows.filter((r) => r.level === next) : []
  return { level, next, name: level ? LEVEL_NAMES[level as Level] : 'Not started', got: inNext.filter(isDone).length, need: inNext.length }
}

export default function Valley() {
  const profiles = useStore((s) => s.profile)
  const p = useMemo(() => live(profiles)[0], [profiles])
  const daysAll = useStore((s) => s.days)
  const days = useMemo(() => live(daysAll), [daysAll])
  const [trail, setTrail] = useState<Trail>('piste')
  const [view, setView] = useState<'levels' | 'log'>('levels')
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
          <p>Pick a kind of skiing to follow your progress. Each has five levels: complete all five achievements to reach a level. Some tick themselves from your ski log.</p>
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
              <Pips got={st.next ? st.got : 5} need={st.next ? st.need : 5} />
              <span className="small muted num">{st.next ? `${st.got}/${st.need} to level ${st.next}` : 'All levels done'}</span>
            </button>
          )
        })}
      </div>

      <section className="panel valley-panel">
        <ValleyArt rows={visible} trail={trail} onTrail={setTrail} />
        <p className="small muted" style={{ textAlign: 'center', margin: 0 }}>{done} of {visible.length} achievements reached</p>
      </section>

      <section className="panel" aria-label={`${TRAILS[trail].name} progress`}>
        <div className="between">
          <h2 style={{ color: TRAILS[trail].color }}>{TRAILS[trail].name}</h2>
          <Seg label="Show" options={{ levels: 'Levels', log: 'Log' }} value={view} onChange={setView} />
        </div>
        <span className="small muted">{TRAILS[trail].blurb}</span>
        {view === 'levels'
          ? <TrailLevels key={trail} p={p} v={v} setV={setV} rows={rows} trail={trail} />
          : <TrailLog rows={visible.filter((r) => r.trail === trail)} days={days} trail={trail} />}
      </section>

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

function Pips({ got, need }: { got: number; need: number }) {
  return <span className="pips" aria-hidden="true">{Array.from({ length: need }, (_, i) => <i key={i} className={i < got ? 'on' : ''} />)}</span>
}

/** One trail's log: its ski days and the achievements reached, newest first. */
function TrailLog({ rows, days, trail }: { rows: Row[]; days: SkiDay[]; trail: Trail }) {
  const [all, setAll] = useState(false)
  const mine = days.filter((d) => d.types.includes(TRAIL_TYPE[trail]))
  const got = rows.filter((r) => r.done?.date)
  const undated = rows.filter((r) => isDone(r) && !r.done?.date).length
  const entries = [
    ...mine.map((d) => ({ id: `d-${d.id}`, date: d.date, icon: '⛷', title: resortById(d.resortId)?.name ?? (d.place || 'Ski day'), sub: d.highlight || d.notes })),
    ...got.map((r) => ({ id: `a-${r.id}`, date: r.done!.date, icon: '🏆', title: r.title, sub: [r.level && `Level ${r.level}`, r.done!.place, r.done!.note].filter(Boolean).join(' · ') })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  const last = mine.reduce((m, d) => (d.date > m ? d.date : m), '')
  return (
    <>
      <div className="row">
        <div className="stat"><span className="label">Ski days</span><b className="num">{mine.length}</b></div>
        <div className="stat"><span className="label">Achievements</span><b className="num">{rows.filter(isDone).length}/{rows.length}</b></div>
        {last && <div className="stat"><span className="label">Last day</span><b className="num">{fmtDate(last, { day: 'numeric', month: 'short' })}</b></div>}
      </div>
      {entries.length ? (
        <div className="list">
          {(all ? entries : entries.slice(0, 15)).map((e) => (
            <div key={e.id} className="item trail-entry">
              <span aria-hidden="true">{e.icon}</span>
              <div><div className="name">{e.title}</div>{e.sub && <div className="sub trail-sub">{e.sub}</div>}</div>
              <span className="small muted">{fmtDate(e.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </div>
          ))}
        </div>
      ) : <p className="small muted">Nothing here yet. Log a {TRAILS[trail].name.toLowerCase()} day, or mark an achievement as done.</p>}
      {entries.length > 15 && <button type="button" className="quiet" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${entries.length}`}</button>}
      {undated > 0 && <p className="small muted">{undated} more without a date. Tap Edit on an achievement to add when you did it.</p>}
      <a className="small" href="#log">Log a ski day ›</a>
    </>
  )
}

function TrailLevels({ p, v, setV, rows, trail }: { p: Profile; v: V; setV: (x: Partial<V>) => void; rows: Row[]; trail: Trail }) {
  const shown = rows.filter((r) => r.trail === trail && !v.hidden.includes(r.id))
  const hidden = rows.filter((r) => r.trail === trail && v.hidden.includes(r.id))
  const own = shown.filter((r) => r.custom)
  const built = shown.filter((r) => !r.custom)
  const st = standing(built)
  const [open, setOpen] = useState<number>(st.next ?? 5)
  const [title, setTitle] = useState('')
  // What the trail's level becomes once these are done, if that's a step up.
  const levelUp = (ids: string[]) => {
    const n = levelReached(built.map((r) => ({ level: r.level, done: isDone(r) || ids.includes(r.id) })))
    return n > st.level ? (n as Level) : null
  }
  const markLevel = (l: Level) => {
    const left = built.filter((r) => r.level === l && !isDone(r))
    const up = levelUp(left.map((r) => r.id))
    setV({ done: { ...v.done, ...Object.fromEntries(left.map((r) => [r.id, { date: '', place: '', note: '' }])) } })
    toast(up ? `🏆 ${TRAILS[trail].name} level ${up}: ${LEVEL_NAMES[up]}!` : `Level ${l} marked as done`, () => upsert('profile', { ...p, valley: v }))
  }
  const row = (r: Row) => (
    <Swipe key={r.id} label={r.custom ? 'Delete' : 'Hide'} onDelete={() => remove(r)}>
      <AchRow r={r} v={v} setV={setV} onRemove={() => remove(r)} levelUp={levelUp([r.id])} />
    </Swipe>
  )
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
  return (
    <>
      <div className="levels" style={{ ['--trail' as string]: TRAILS[trail].color }}>
        {LEVELS.map((l) => {
          const lr = built.filter((r) => r.level === l)
          if (!lr.length) return null
          const got = lr.filter(isDone).length
          const on = open === l
          return (
            <div key={l} className="level">
              <button type="button" className="level-head" aria-expanded={on} onClick={() => setOpen(on ? 0 : l)}>
                <span className={`level-no${st.level >= l ? ' on' : ''}`}>{l}</span>
                <span className="level-name"><b>{LEVEL_NAMES[l]}</b><Pips got={got} need={lr.length} /></span>
                <span className="small muted num">{got === lr.length ? '✓ Done' : `${got}/${lr.length}`}</span>
                <span aria-hidden="true">{on ? '▾' : '›'}</span>
              </button>
              {on && (
                <>
                  <div className="list">{lr.map(row)}</div>
                  {got < lr.length && <button type="button" className="quiet" onClick={() => markLevel(l)}>I've done all of level {l}</button>}
                </>
              )}
            </div>
          )
        })}
      </div>
      {own.length > 0 && <><span className="label">Your own</span><div className="list">{own.map(row)}</div></>}
      <form className="row" onSubmit={(e) => {
        e.preventDefault(); if (!title.trim()) return
        setV({ custom: [...v.custom, { id: newId('va'), trail, title: title.trim(), how: '' }] })
        setTitle(''); toast('Achievement added')
      }}>
        <input aria-label={`New ${TRAILS[trail].name.toLowerCase()} achievement`} placeholder={`Add your own ${TRAILS[trail].name.toLowerCase()} achievement`} value={title} onChange={(e) => setTitle(e.target.value)} style={{ flex: '1 1 220px', width: 'auto' }} />
        <button type="submit">Add</button>
      </form>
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
  const setText = (x: { title?: string; how?: string }) => {
    if (r.custom) setV({ custom: v.custom.map((c) => (c.id === r.id ? { ...c, ...x } : c)) })
    else setV({ edits: { ...v.edits, [r.id]: { title: r.title, how: r.how, ...x } } })
  }
  const toggle = () => {
    if (d) { setDone(null); toast(`${r.title} unmarked`) }
    else if (!r.autoDone) { setDone({ date: today(), place: '', note: '' }); toast(levelUp ? `🏆 ${TRAILS[r.trail].name} level ${levelUp}: ${LEVEL_NAMES[levelUp]}!` : `🏆 ${r.title}!`); setOpen(true) }
    else setOpen(true)
  }
  return (
    <div className="item ach-row">
      <button type="button" className={`ach-dot${isDone(r) ? ' on' : ''}`} style={{ ['--trail' as string]: col }} aria-pressed={isDone(r)} aria-label={isDone(r) ? `${r.title}: done` : `Mark ${r.title} as done`} onClick={toggle}>{isDone(r) ? '✓' : ''}</button>
      <div className="ach-body" onClick={() => setOpen(!open)}>
        <div className="name">{r.title}{r.custom && <span className="tag" style={{ marginLeft: 6 }}>Yours</span>}</div>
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
