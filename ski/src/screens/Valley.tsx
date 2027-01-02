// Log → Valley of Achievements: four trails (piste, freeride, freestyle, touring) with ten
// achievements each. Tick them off with date, place and a note; edit, hide, or add your own.
import { useMemo, useState } from 'react'
import { LOG_PAGES, SubNav } from '../components/SubNav'
import { Swipe } from '../components/Swipe'
import { MediaStrip } from '../components/Media'
import { fmtDate, toast } from '../components/ui'
import { RESORTS } from '../data/resorts'
import { ACHIEVEMENTS, EMPTY_VALLEY, logStats, TRAILS, type Ach, type LogStats } from '../data/valley'
import { live, newId, upsert, useStore } from '../lib/store'
import type { Profile, Trail, Valley as V, ValleyDone } from '../lib/types'
import { RecordsSection } from './Records'

type Row = Ach & { custom?: boolean; edited?: boolean; autoDone: boolean; progress?: string; done?: ValleyDone }
const TRAIL_IDS = Object.keys(TRAILS) as Trail[]
const today = () => new Date().toISOString().slice(0, 10)
/** The trail to open first: the user's main kind of skiing. */
const firstTrail = (styles: string[]): Trail => (styles[0] === 'park' ? 'freestyle' : styles[0] === 'freeride' ? 'freeride' : styles[0] === 'touring' ? 'touring' : 'piste')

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

export default function Valley() {
  const profiles = useStore((s) => s.profile)
  const p = useMemo(() => live(profiles)[0], [profiles])
  const daysAll = useStore((s) => s.days)
  const days = useMemo(() => live(daysAll), [daysAll])
  const [trail, setTrailState] = useState<Trail>(() => firstTrail(live(profiles)[0]?.styles ?? []))
  if (!p) return null
  const v: V = { ...EMPTY_VALLEY, ...p.valley }
  const setV = (x: Partial<V>) => upsert('profile', { ...p, valley: { ...v, ...x } })
  const stats = logStats(days, p)
  const rows = rowsFor(v, stats)
  const visible = rows.filter((r) => !v.hidden.includes(r.id))
  const done = visible.filter(isDone).length
  const next = visible.find((r) => r.trail === trail && !isDone(r))
  const setTrail = (t: Trail) => {
    setTrailState(t)
    // Keep the chosen trail's next step and list in sight, below the sticky sub-tabs.
    requestAnimationFrame(() => document.getElementById('valley-next')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
  }
  const markNext = () => {
    if (!next) return
    setV({ done: { ...v.done, [next.id]: { date: new Date().toISOString().slice(0, 10), place: '', note: '' } } })
    toast(`🏆 ${next.title}!`)
  }

  return (
    <>
      <div className="head head-compact">
        <div>
          <div className="label">Milestones</div>
          <h1>Valley of Achievements</h1>
          <p className="hide-phone">Four trails up the valley, ten milestones on each. Some tick themselves from your ski log; tap the rest when you've done them.</p>
        </div>
      </div>
      <SubNav label="Log" items={LOG_PAGES} current="valley" />

      <section className="panel valley-panel">
        <div className="valley-legend">
          {TRAIL_IDS.map((t) => {
            const tr = visible.filter((r) => r.trail === t)
            return (
              <button key={t} type="button" className="valley-trail-btn" aria-pressed={trail === t} onClick={() => setTrail(t)} style={{ ['--trail' as string]: TRAILS[t].color }}>
                <b>{TRAILS[t].name}</b>
                <span className="num">{tr.filter(isDone).length}/{tr.length}</span>
              </button>
            )
          })}
        </div>
        <div id="valley-next" className="valley-next" style={{ ['--trail' as string]: TRAILS[trail].color }}>
          {next ? (
            <>
              <span className="label">Next on the {TRAILS[trail].name.toLowerCase()} trail</span>
              <b>{next.title}</b>
              <span className="small">{next.how}{next.auto && next.progress ? ` · ${next.progress}` : ''}</span>
              <div className="row">
                {!next.auto && <button type="button" onClick={markNext}>I did it</button>}
                <a className="btn ghost" href="#valley-list" onClick={(e) => { e.preventDefault(); document.getElementById('valley-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>All {visible.filter((r) => r.trail === trail).length} on this trail ↓</a>
              </div>
            </>
          ) : (
            <><span className="label">{TRAILS[trail].name} trail</span><b>🏁 Summit reached: every achievement done</b><span className="small">Add your own below to keep climbing.</span></>
          )}
        </div>
        <ValleyArt rows={visible} trail={trail} onTrail={setTrail} />
        <p className="small muted" style={{ textAlign: 'center', margin: 0 }}>{done} of {visible.length} achievements reached</p>
      </section>

      <TrailList p={p} v={v} setV={setV} rows={rows} trail={trail} />

      <section className="panel">
        <RecordsSection p={p} />
      </section>
    </>
  )
}

/** The valley: four trails climbing to four peaks, a dot per achievement. */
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
        const n = Math.max(tr.length, 1)
        const d = Array.from({ length: 21 }, (_, i) => pt(t, i / 20)).map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' ')
        const col = TRAILS[t].color
        const all = tr.length > 0 && tr.every(isDone)
        const pk = peaks[t]
        return (
          <g key={t} onClick={() => onTrail(t)} style={{ cursor: 'pointer', opacity: trail === t ? 1 : 0.55 }}>
            <path d={d} fill="none" stroke={col} strokeWidth={trail === t ? 3 : 2} strokeDasharray="5 4" strokeLinecap="round" />
            {tr.map((r, i) => {
              const q = pt(t, (i + 1) / n)
              return <circle key={r.id} cx={q.x} cy={q.y} r={trail === t ? 5.5 : 4.5} fill={isDone(r) ? col : '#fff'} stroke={col} strokeWidth="2"><title>{r.title}</title></circle>
            })}
            {all && <g transform={`translate(${pk.x} ${pk.y - 8})`}><line x1="0" y1="0" x2="0" y2="-18" stroke="#16314f" strokeWidth="2" /><path d="M0 -18 L14 -13 L0 -8 Z" fill={col} /></g>}
          </g>
        )
      })}
      <circle cx={start.x} cy={start.y} r="6" fill="#16314f" />
    </svg>
  )
}

function TrailList({ p, v, setV, rows, trail }: { p: Profile; v: V; setV: (x: Partial<V>) => void; rows: Row[]; trail: Trail }) {
  const shown = rows.filter((r) => r.trail === trail && !v.hidden.includes(r.id))
  const hidden = rows.filter((r) => r.trail === trail && v.hidden.includes(r.id))
  const [title, setTitle] = useState('')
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
    <section className="panel" id="valley-list">
      <div className="between">
        <h2 style={{ color: TRAILS[trail].color }}>{TRAILS[trail].name} trail</h2>
        <span className="small muted">{TRAILS[trail].blurb}</span>
      </div>
      <div className="list">
        {shown.map((r) => (
          <Swipe key={r.id} label={r.custom ? 'Delete' : 'Hide'} onDelete={() => remove(r)}>
            <AchRow r={r} v={v} setV={setV} onRemove={() => remove(r)} />
          </Swipe>
        ))}
      </div>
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
    </section>
  )
}

function AchRow({ r, v, setV, onRemove }: { r: Row; v: V; setV: (x: Partial<V>) => void; onRemove: () => void }) {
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
    else if (!r.autoDone) { setDone({ date: today(), place: '', note: '' }); toast(`🏆 ${r.title}!`); setOpen(true) }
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
