import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type TextareaHTMLAttributes } from 'react'
import { ShareButton } from '../components/ShareButton'
import { createPortal } from 'react-dom'
import { Chips, fmtDate, SKI_TYPE, SNOW, toast, today, TYPE_COLOR, VIS } from '../components/ui'
import { resortById } from '../data/resorts'
import { live, newId, upsert, useStore } from '../lib/store'
import { deleteWithUndo, Swipe } from '../components/Swipe'
import { addPhoto, isGooglePhotos, useLinkedPhotos, usePhotoSrc, type Photo } from '../lib/photos'
import type { SkiDay, SkiType, SnowType, Visibility } from '../lib/types'
import { countryName, flagOf, visited } from '../lib/visited'
import { PlacePicker } from './AddResort'

/** Ski seasons run July–June: 2026-12-03 is in "2026/27". */
export const seasonOf = (date: string) => {
  const y = Number(date.slice(0, 4))
  const s = Number(date.slice(5, 7)) >= 7 ? y : y - 1
  return `${s}/${String(s + 1).slice(2)}`
}
export const currentSeason = () => seasonOf(today())

const blank = (): Omit<SkiDay, 'id' | 'updatedAt'> => ({
  date: today(), resortId: null, place: '', types: [], snow: 'packed', visibility: 'mixed', newSnow: null, temp: null, rating: null, highlight: '', notes: '', photos: [],
})

export default function Log() {
  const all = useStore((s) => s.days)
  const days = useMemo(() => live(all).sort((a, b) => b.date.localeCompare(a.date)), [all])
  const seasons = useMemo(() => [...new Set([currentSeason(), ...days.map((d) => seasonOf(d.date))])].sort().reverse(), [days])
  const [season, setSeason] = useState(currentSeason())
  const [type, setType] = useState<SkiType | 'all'>('all')
  const [edit, setEdit] = useState<string | null>(null) // id of the day being edited, in its own place in the list

  const inSeason = days.filter((d) => season === 'all' || seasonOf(d.date) === season)
  const shown = inSeason.filter((d) => type === 'all' || d.types.includes(type))
  const places = new Set(inSeason.map((d) => d.resortId ?? d.place))
  const rated = inSeason.filter((d) => d.rating)

  return (
    <>
      <div className="head">
        <div>
          <div className="label">Days on snow</div>
          <h1>Ski log</h1>
          <p>Every day: where, what kind of skiing, and what the snow was like.</p>
        </div>
        <select id="season" aria-label="Season" value={season} onChange={(e) => setSeason(e.target.value)} style={{ width: 'auto' }}>
          {seasons.map((s) => <option key={s} value={s}>Season {s}</option>)}
          <option value="all">All seasons</option>
        </select>
      </div>

      <div className="stats">
        <div className="stat"><span className="label">Days</span><b className="num">{inSeason.length}</b></div>
        <div className="stat"><span className="label">Places</span><b className="num">{places.size}</b></div>
        <div className="stat"><span className="label">Powder days</span><b className="num">{inSeason.filter((d) => d.snow === 'powder').length}</b></div>
        <div className="stat"><span className="label">Avg rating</span><b className="num">{rated.length ? (rated.reduce((a, d) => a + (d.rating ?? 0), 0) / rated.length).toFixed(1) : '–'}</b></div>
        {(Object.keys(SKI_TYPE) as SkiType[]).map((t) => {
          const n = inSeason.filter((d) => d.types.includes(t)).length
          return n ? <div className="stat" key={t}><span className="label" style={{ color: TYPE_COLOR[t] }}>{SKI_TYPE[t]}</span><b className="num">{n}</b></div> : null
        })}
      </div>

      <Visited days={days} />

      <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))' }}>
        <DayForm initial={null} onDone={() => {}} />
        <section className="stack">
          <div className="between">
            <h2>Days</h2>
            <div className="chips" role="group" aria-label="Filter by type">
              <button type="button" className="chip" aria-pressed={type === 'all'} onClick={() => setType('all')}>All</button>
              {(Object.keys(SKI_TYPE) as SkiType[]).map((t) => <button type="button" key={t} className="chip" aria-pressed={type === t} onClick={() => setType(t)}>{SKI_TYPE[t]}</button>)}
            </div>
          </div>
          {shown.length ? shown.map((d) => <DayItem key={d.id} d={d} editing={edit === d.id} onEdit={() => setEdit(d.id)} onDone={() => setEdit(null)} />) : (
            <div className="empty">
              <h3>{inSeason.length ? 'No days of this type' : 'No days logged this season'}</h3>
              <p>{inSeason.length ? 'Pick another filter.' : 'Use the form to log your first day out.'}</p>
            </div>
          )}
        </section>
      </div>
    </>
  )
}

/** A day in the list. Editing opens the form right where the day is, and closes back to it. */
function DayItem({ d, editing, onEdit, onDone }: { d: SkiDay; editing: boolean; onEdit: () => void; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const was = useRef(editing)
  useEffect(() => {
    if (was.current === editing) return
    was.current = editing
    box.current?.scrollIntoView({ block: editing ? 'start' : 'nearest' })
  }, [editing])
  return <div ref={box} className="day-item">{editing ? <DayForm initial={d} onDone={onDone} /> : <DayCard d={d} onEdit={onEdit} />}</div>
}

/** A text box that grows with what you write. */
function GrowingText(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const el = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const t = el.current
    if (!t) return
    t.style.height = 'auto'
    t.style.height = `${t.scrollHeight + 2}px`
  }, [props.value])
  return <textarea ref={el} {...props} className="grow" />
}

const linkName = (u: string) => {
  try {
    const h = new URL(u).hostname.replace(/^www\./, '')
    return h === 'photos.app.goo.gl' || h === 'photos.google.com' ? 'Google Photos' : h
  } catch { return 'Link' }
}
/** The pictures behind a Google Photos link. Falls back to a tile that opens the link. */
function LinkedPhotos({ url, max, onOpen }: { url: string; max: number; onOpen?: (src: string) => void }) {
  const found = useLinkedPhotos(url)
  const [broken, setBroken] = useState(false)
  if (!found) return <span className="thumb" aria-label="Loading photo">…</span>
  if (!found.length || broken) return <LinkTile url={url} />
  const img = (a: string) => <img src={`${a}=w400-h400-c`} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
  return (
    <>
      {found.slice(0, max).map((a) => onOpen
        ? <button key={a} type="button" className="thumb" aria-label="Open photo" onClick={() => onOpen(a)}>{img(a)}</button>
        : <span key={a} className="thumb">{img(a)}</span>)}
      {onOpen && found.length > max && <a className="thumb is-link" href={url} target="_blank" rel="noopener noreferrer" aria-label="Open the whole album in Google Photos"><span className="thumb-link">+{found.length - max}<small>Open album</small></span></a>}
    </>
  )
}
const LinkTile = ({ url }: { url: string }) => (
  <a className="thumb is-link" href={url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${linkName(url)}`}>
    <span className="thumb-link">↗<small>{linkName(url)}</small></span>
  </a>
)

function DayCard({ d, onEdit }: { d: SkiDay; onEdit: () => void }) {
  const [confirm, setConfirm] = useState(false)
  const r = resortById(d.resortId)
  const [y, m, dd] = d.date.split('-')
  const meta = [d.maxSpeed != null && `${d.maxSpeed} km/h top`, d.newSnow != null && `${d.newSnow} cm new`, d.temp != null && `${d.temp} °C`, VIS[d.visibility]].filter(Boolean)
  const del = () => deleteWithUndo('days', d, 'Day deleted')
  return (
    <Swipe onDelete={del}>
    <article className="day" style={{ ['--c' as string]: d.types[0] ? TYPE_COLOR[d.types[0]] : 'var(--line)' }}>
      <div className="date"><b className="num">{Number(dd)}</b><span>{new Date(`${y}-${m}-15`).toLocaleString('en', { month: 'short' })} {y}</span></div>
      <div className="main">
        <div className="row">
          <b>{r?.name ?? (d.place || 'Somewhere')}</b>
          {d.types.map((t) => <span key={t} className="tag" style={{ color: TYPE_COLOR[t], fontWeight: 600 }}>{SKI_TYPE[t]}</span>)}
          <span className="tag">{SNOW[d.snow]}</span>
        </div>
        {d.fromTrip && !d.rating && !d.highlight && !d.notes && <p className="small muted">Logged from your trip. Tap Edit to add snow, a rating and photos.</p>}
        {d.highlight && <p style={{ fontWeight: 500 }}>{d.highlight}</p>}
        {d.notes && <p className="small day-notes">{d.notes}</p>}
        <p className="small muted num">{meta.join('  ·  ')}</p>
        {(d.photos?.length ?? 0) > 0 && <PhotoStrip photos={d.photos!} />}
        <ShareButton make={() => ({
          kind: 'day', ref: d.id, title: d.highlight || `A day at ${r?.name ?? (d.place || 'the mountain')}`, body: d.notes, place: r?.name ?? d.place, date: d.date,
          tags: [...d.types.map((t) => SKI_TYPE[t]), SNOW[d.snow], ...(d.rating ? ['★'.repeat(d.rating)] : []), ...(d.maxSpeed ? [`${d.maxSpeed} km/h`] : [])],
          media: (d.photos ?? []).map((x) => ({ id: x.id, url: x.url, kind: x.kind === 'link' ? 'link' : 'photo' })),
        })} />
      </div>
      <div className="side stack" style={{ justifyItems: 'end', gap: 4 }}>
        <span className="stars" aria-label={d.rating ? `${d.rating} of 5` : 'Not rated'}>{d.rating ? '★'.repeat(d.rating) + '☆'.repeat(5 - d.rating) : '–'}</span>
        {confirm ? (
          <div className="row">
            <button type="button" className="danger" onClick={del}>Delete</button>
            <button type="button" className="quiet" onClick={() => setConfirm(false)}>Keep</button>
          </div>
        ) : (
          <div className="row" style={{ gap: 0 }}>
            <button type="button" className="link" onClick={onEdit}>Edit</button>
            <button type="button" className="link" onClick={() => setConfirm(true)}>Delete</button>
          </div>
        )}
      </div>
    </article>
    </Swipe>
  )
}

function PhotoStrip({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState<Photo | null>(null)
  const [linked, setLinked] = useState<{ src: string; url: string } | null>(null)
  return (
    <>
      <div className="photos">
        {photos.map((p) => p.kind === 'link' ? <LinkedPhotos key={p.id} url={p.url} max={5} onOpen={(src) => setLinked({ src, url: p.url })} /> : (
          <button key={p.id} type="button" className="thumb" onClick={() => setOpen(p)} aria-label="Open photo">
            <Img url={p.url} lazy />
          </button>
        ))}
      </div>
      {/* On the page itself: inside a day card the full-screen view would be cut off. */}
      {linked && createPortal(
        <div className="lightbox" role="dialog" aria-label="Photo" onClick={() => setLinked(null)}>
          <img src={`${linked.src}=w1600`} alt="" referrerPolicy="no-referrer" />
          <div className="row">
            <a className="btn" href={linked.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>Google Photos ↗</a>
            <button type="button" className="quiet" onClick={() => setLinked(null)}>Close</button>
          </div>
        </div>, document.body)}
      {open && createPortal(
        <div className="lightbox" role="dialog" aria-label="Photo" onClick={() => setOpen(null)}>
          <Img url={open.url} />
          <button type="button" className="quiet" onClick={() => setOpen(null)}>Close</button>
        </div>, document.body)}
    </>
  )
}

function DayForm({ initial, onDone }: { initial: SkiDay | null; onDone: () => void }) {
  useStore((s) => s.resorts)
  const [f, setF] = useState(() => (initial ? { ...initial } : blank()))
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState('')
  const uid = useId() // the new-day form and an edit form can be open at the same time
  const addLink = () => {
    const u = link.trim()
    if (!/^https:\/\/\S+\.\S+$/.test(u)) { toast('Paste a full link starting with https://'); return }
    setF((cur) => ({ ...cur, photos: [...(cur.photos ?? []), { id: `l-${Date.now().toString(36)}`, url: u, kind: 'link' }] }))
    setLink('')
    if (!isGooglePhotos(u)) toast('Link added. Only Google Photos links show the picture.')
  }
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p })
  const num = (v: string) => (v.trim() === '' || !isFinite(Number(v)) ? null : Number(v))
  const toggle = (t: SkiType) => set({ types: f.types.includes(t) ? f.types.filter((x) => x !== t) : [...f.types, t] })
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault()
        if (!f.date || !f.resortId) {
          toast('Add a date and pick where you skied')
          return
        }
        if (link.trim()) { toast('Tap Add link first, or clear the link'); return }
        const resort = resortById(f.resortId)
        upsert('days', { ...f, place: resort ? resort.name : f.place.trim(), id: initial?.id ?? newId('d'), updatedAt: 0 } as SkiDay)
        toast(initial ? 'Changes saved' : 'Day saved')
        setF(blank())
        onDone()
      }}
    >
      <h2>{initial ? 'Edit day' : 'Log a day'}</h2>
      <div className="fields">
        <div className="field"><label className="label" htmlFor={`${uid}f-date`}>Date</label><input id={`${uid}f-date`} type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} required /></div>
        <div className="field"><label className="label" htmlFor={`${uid}f-where`}>Where</label>
          <PlacePicker id={`${uid}f-where`} value={f.resortId} onPick={(id) => set({ resortId: id })} />
        </div>
      </div>
      <div className="field"><span className="label">Type of skiing</span><Chips label="Type of skiing" options={SKI_TYPE} value={f.types} onToggle={toggle} /></div>
      <div className="fields">
        <div className="field"><label className="label" htmlFor={`${uid}f-snow`}>Snow</label>
          <select id={`${uid}f-snow`} value={f.snow} onChange={(e) => set({ snow: e.target.value as SnowType })}>{(Object.keys(SNOW) as SnowType[]).map((s) => <option key={s} value={s}>{SNOW[s]}</option>)}</select>
        </div>
        <div className="field"><label className="label" htmlFor={`${uid}f-vis`}>Weather</label>
          <select id={`${uid}f-vis`} value={f.visibility} onChange={(e) => set({ visibility: e.target.value as Visibility })}>{(Object.keys(VIS) as Visibility[]).map((s) => <option key={s} value={s}>{VIS[s]}</option>)}</select>
        </div>
        <div className="field"><label className="label" htmlFor={`${uid}f-new`}>New snow (cm)</label><input id={`${uid}f-new`} type="number" inputMode="numeric" min={0} value={f.newSnow ?? ''} onChange={(e) => set({ newSnow: num(e.target.value) })} /></div>
        <div className="field"><label className="label" htmlFor={`${uid}f-temp`}>Temp (°C)</label><input id={`${uid}f-temp`} type="number" inputMode="numeric" value={f.temp ?? ''} onChange={(e) => set({ temp: num(e.target.value) })} /></div>
        <div className="field"><label className="label" htmlFor={`${uid}f-speed`}>Top speed (km/h)</label><input id={`${uid}f-speed`} type="number" inputMode="decimal" min={0} max={250} value={f.maxSpeed ?? ''} onChange={(e) => set({ maxSpeed: num(e.target.value) })} placeholder="from Slopes" /></div>
      </div>
      <div className="field"><label className="label" htmlFor={`${uid}f-hl`}>Best hit or line</label><GrowingText id={`${uid}f-hl`} rows={2} value={f.highlight} maxLength={300} onChange={(e) => set({ highlight: e.target.value })} placeholder="Cliff off the ridge, ~4 m, stomped" /></div>
      <div className="field"><label className="label" htmlFor={`${uid}f-notes`}>Notes</label><GrowingText id={`${uid}f-notes`} rows={7} value={f.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Boots, wax, crowds, what to try next time" /></div>
      <div className="field">
        <span className="label">Photos</span>
        <div className="photos">
          {(f.photos ?? []).map((p) => (
            <span key={p.id} className="thumb-wrap">
              {p.kind === 'link' ? <LinkedPhotos url={p.url} max={1} /> : <span className="thumb"><Img url={p.url} /></span>}
              <button type="button" className="thumb-x" aria-label="Remove photo" onClick={() => set({ photos: (f.photos ?? []).filter((x) => x.id !== p.id) })}>×</button>
            </span>
          ))}
          <label className="thumb add" aria-label="Add photos">
            {busy ? '…' : '+'}
            <input id={`${uid}f-photos`} type="file" accept="image/*" multiple hidden disabled={busy} onChange={async (e) => {
              const files = [...(e.target.files ?? [])]
              e.target.value = ''
              if (!files.length) return
              setBusy(true)
              const added: Photo[] = []
              for (const file of files) {
                try { added.push(await addPhoto(file)) } catch (err) { toast(err instanceof Error ? err.message : 'A photo could not be added') }
              }
              setF((cur) => ({ ...cur, photos: [...(cur.photos ?? []), ...added] }))
              setBusy(false)
            }} />
          </label>
        </div>
        <div className="row">
          <input aria-label="Google Photos link" type="url" inputMode="url" placeholder="Or paste a Google Photos link" value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLink() } }} style={{ flex: '1 1 180px', width: 'auto' }} />
          <button type="button" className="quiet" onClick={addLink}>Add link</button>
        </div>
        <p className="note">In Google Photos, tap Share, then create or copy a link. The photos show in your log and use no space here. They disappear if you stop sharing the link, and anyone with the link can see them.</p>
      </div>
      <div className="field"><span className="label">Rating</span>
        <div className="rating" role="group" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-pressed={(f.rating ?? 0) >= n} aria-label={`${n} of 5`} onClick={() => set({ rating: f.rating === n ? null : n })}>{n}</button>)}
        </div>
      </div>
      <div className="row">
        <button type="submit" disabled={busy}>{busy ? 'Uploading photos…' : initial ? 'Save changes' : 'Save day'}</button>
        {initial && <button type="button" className="quiet" onClick={onDone}>Cancel</button>}
        {!initial && f.date && <span className="small muted">{fmtDate(f.date, { weekday: 'long', day: 'numeric', month: 'long' })}</span>}
      </div>
    </form>
  )
}

function Img({ url, lazy }: { url: string; lazy?: boolean }) {
  const src = usePhotoSrc(url)
  return src ? <img src={src} alt="" loading={lazy ? 'lazy' : undefined} /> : null
}

/** Every resort you've skied, by country, all seasons. */
function Visited({ days }: { days: SkiDay[] }) {
  const trips = useStore((s) => s.trips)
  const v = useMemo(() => visited(days, live(trips)), [days, trips])
  if (!v.resorts.length) return null
  return (
    <section className="panel visited">
      <div className="between">
        <h2>Where you've skied</h2>
        <span className="visited-count"><b className="num">{v.resorts.length}</b> {v.resorts.length === 1 ? 'resort' : 'resorts'} · <b className="num">{v.countries.length}</b> {v.countries.length === 1 ? 'country' : 'countries'}</span>
      </div>
      <div className="visited-list">
        {v.countries.map((c) => (
          <div key={c.code} className="visited-country">
            <span className="visited-flag" aria-hidden="true">{flagOf(c.code)}</span>
            <div>
              <b>{countryName(c.code)}</b> <span className="small muted">{c.resorts.length} {c.resorts.length === 1 ? 'resort' : 'resorts'}</span>
              <div className="chips">{c.resorts.map((r) => <span key={r.key} className="tag">{r.name} <span className="muted num">{r.days}d</span></span>)}</div>
            </div>
          </div>
        ))}
        {v.unknown.length > 0 && <p className="small muted">Without a country: {v.unknown.map((r) => r.name).join(', ')}. Edit the day and pick its country.</p>}
      </div>
      <p className="note">From your log, all seasons, plus the ski days of trips that are over.</p>
    </section>
  )
}
