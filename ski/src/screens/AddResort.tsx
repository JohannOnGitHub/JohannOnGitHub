import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from '../components/ui'
import { COUNTRY_NAMES, FLAG, RESORTS, TAGS, type Tag } from '../data/resorts'
import { getHome } from '../data/home'
import { SKI_COUNTRIES } from '../lib/visited'
import { findSkiAreas, resortFor, type SkiArea } from '../lib/places'
import { matchResort, sameness } from '../lib/canonical'
import { getState, live, newId, upsert, useStore } from '../lib/store'
import type { CustomResort } from '../lib/types'

const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const numOrNull = (v: string) => (v.trim() === '' || !isFinite(Number(v)) ? null : Number(v))

const str = (n: number | null | undefined) => (n == null ? '' : String(n))

/** Form to add your own resort, or edit one you added (`initial`). It shows on the Resorts tab. */
export function AddResortForm({ initialName = '', initial, onDone }: { initialName?: string; initial?: CustomResort; onDone: (id: string | null) => void }) {
  const [f, setF] = useState(() => initial
    ? { name: initial.name, country: initial.country, region: initial.region, base: str(initial.base), top: str(initial.top), km: str(initial.km), lat: str(initial.lat), lon: str(initial.lon), web: initial.web, notes: initial.notes, tags: initial.tags.filter((t): t is Tag => t in TAGS) }
    : { name: initialName, country: getHome().country || 'SE', region: '', base: '', top: '', km: '', lat: '', lon: '', web: '', notes: '', tags: [] as Tag[] })
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p })
  return (
    <form
      className="stack"
      style={{ background: 'var(--sunken)', borderRadius: 8, padding: 12 }}
      onSubmit={(e) => {
        e.preventDefault()
        if (!f.name.trim()) {
          toast('Give the resort a name')
          return
        }
        const exists = matchResort(f.name.trim(), initial?.id)
        if (exists && !(initial && exists.id === initial.id)) {
          toast(`${exists.name} is already in the list`)
          if (!initial) onDone(exists.id)
          return
        }
        const id = initial?.id ?? newId('custom')
        upsert('resorts', {
          id, updatedAt: 0, name: f.name.trim(), country: f.country, region: f.region.trim(),
          base: numOrNull(f.base), top: numOrNull(f.top), km: numOrNull(f.km), lat: numOrNull(f.lat), lon: numOrNull(f.lon),
          web: /^https:\/\//.test(f.web.trim()) ? f.web.trim() : '', notes: f.notes.trim(), tags: f.tags,
        })
        toast(initial ? `${f.name.trim()} saved` : `${f.name.trim()} added to your resorts`)
        if (initial) for (const d of live(getState().days)) if (d.resortId === id && d.place !== f.name.trim()) upsert('days', { ...d, place: f.name.trim() })
        onDone(id)
      }}
    >
      <h3>{initial ? `Edit ${initial.name}` : 'Add a resort'}</h3>
      <div className="fields">
        <div className="field"><label className="label" htmlFor="ar-name">Name</label><input id="ar-name" value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Orsa Grönklitt" /></div>
        <div className="field"><label className="label" htmlFor="ar-country">Country</label>
          <select id="ar-country" value={f.country} onChange={(e) => set({ country: e.target.value })}>
            {[...new Set([...SKI_COUNTRIES, f.country])].map((c) => <option key={c} value={c}>{FLAG[c as never]} {COUNTRY_NAMES[c as never]}</option>)}
          </select>
        </div>
        <div className="field"><label className="label" htmlFor="ar-region">Region</label><input id="ar-region" value={f.region} onChange={(e) => set({ region: e.target.value })} placeholder="Dalarna" /></div>
      </div>
      <div className="fields">
        <div className="field"><label className="label" htmlFor="ar-base">Base (m)</label><input id="ar-base" type="number" inputMode="numeric" value={f.base} onChange={(e) => set({ base: e.target.value })} /></div>
        <div className="field"><label className="label" htmlFor="ar-top">Top (m)</label><input id="ar-top" type="number" inputMode="numeric" value={f.top} onChange={(e) => set({ top: e.target.value })} /></div>
        <div className="field"><label className="label" htmlFor="ar-km">Km of pistes</label><input id="ar-km" type="number" inputMode="decimal" value={f.km} onChange={(e) => set({ km: e.target.value })} /></div>
      </div>
      <div className="fields">
        <div className="field"><label className="label" htmlFor="ar-lat">Latitude (optional)</label><input id="ar-lat" type="number" step="any" inputMode="decimal" value={f.lat} onChange={(e) => set({ lat: e.target.value })} placeholder="61.07" /></div>
        <div className="field"><label className="label" htmlFor="ar-lon">Longitude (optional)</label><input id="ar-lon" type="number" step="any" inputMode="decimal" value={f.lon} onChange={(e) => set({ lon: e.target.value })} placeholder="14.65" /></div>
        <div className="field"><label className="label" htmlFor="ar-web">Website</label><input id="ar-web" type="url" value={f.web} onChange={(e) => set({ web: e.target.value })} placeholder="https://…" /></div>
      </div>
      <div className="field"><span className="label">Good for</span>
        <div className="chips">{(Object.keys(TAGS) as Tag[]).map((t) => <button type="button" key={t} className="chip" aria-pressed={f.tags.includes(t)} onClick={() => set({ tags: f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t] })}>{TAGS[t]}</button>)}</div>
      </div>
      <div className="field"><label className="label" htmlFor="ar-notes">Notes</label><input id="ar-notes" value={f.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="What it's like, who you go with…" /></div>
      <p className="note">Leave out what you don't know. With a position, the resort gets distances, a lift map, forecasts and snow history.</p>
      <div className="row"><button type="submit">{initial ? 'Save' : 'Add resort'}</button><button type="button" className="quiet" onClick={() => onDone(null)}>Cancel</button></div>
    </form>
  )
}

/** Search-as-you-type picker for resorts, with an option to add a new one. */
export function ResortPicker({ selected, onPick, label }: { selected: string[]; onPick: (id: string) => void; label: string }) {
  useStore((s) => s.resorts)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [adding, setAdding] = useState<string | null>(null)
  const [hi, setHi] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const matches = useMemo(() => {
    const n = norm(q.trim())
    const fuzzy = n ? matchResort(q.trim()) : undefined
    const list = RESORTS.filter((r) => !selected.includes(r.id) && r.id !== fuzzy?.id && (!n || norm(`${r.name} ${r.area ?? ''} ${r.region} ${COUNTRY_NAMES[r.country]}`).includes(n)))
    return [...(fuzzy && !selected.includes(fuzzy.id) ? [fuzzy] : []), ...list].slice(0, 8)
  }, [q, selected])
  const options = [...matches.map((r) => ({ id: r.id, text: `${FLAG[r.country]} ${r.name}`, sub: r.region })), ...(q.trim() ? [{ id: '__add', text: `+ Add “${q.trim()}” as a new resort`, sub: '' }] : [])]
  const choose = (id: string) => {
    if (id === '__add') {
      setAdding(q.trim())
      setOpen(false)
      return
    }
    onPick(id)
    setQ('')
    setHi(0)
  }

  if (adding !== null) return <AddResortForm initialName={adding} onDone={(id) => { setAdding(null); setQ(''); if (id) onPick(id) }} />
  return (
    <div className="combo" ref={box} onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) setOpen(false) }}>
      <input
        id="resort-picker"
        type="search"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls="resort-picker-list"
        aria-activedescendant={open && options[hi] ? `rp-${hi}` : undefined}
        placeholder="Search resorts or type a new one…"
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(0) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi(Math.min(hi + 1, options.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(Math.max(hi - 1, 0)) }
          else if (e.key === 'Enter' && open && options[hi]) { e.preventDefault(); choose(options[hi].id) }
          else if (e.key === 'Escape') setOpen(false)
        }}
      />
      {open && options.length > 0 && (
        <ul className="combo-list" id="resort-picker-list" role="listbox">
          {options.map((o, i) => (
            <li key={o.id} id={`rp-${i}`} role="option" aria-selected={i === hi} className={o.id === '__add' ? 'add' : ''}
              onMouseDown={(e) => { e.preventDefault(); choose(o.id) }} onMouseEnter={() => setHi(i)}>
              <span>{o.text}</span>{o.sub && <span className="muted small">{o.sub}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * Where you skied: search the resorts, or type a new place. Other spellings find the resort we
 * know ("Les 2 Alps" → Les Deux Alpes); a new place is looked up in OpenStreetMap's ski areas
 * and added to your resorts under its official name.
 */
export function PlacePicker({ value, onPick, id = 'place-picker' }: { value: string | null; onPick: (resortId: string) => void; id?: string }) {
  useStore((s) => s.resorts)
  const current = RESORTS.find((r) => r.id === value)
  const [q, setQ] = useState(current?.name ?? '')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const [found, setFound] = useState<{ q: string; areas: SkiArea[] | null }>({ q: '', areas: null })
  const box = useRef<HTMLDivElement>(null)
  const name = q.trim()
  const n = norm(name)
  const matches = useMemo(() => {
    // Empty box: every resort, A to Z. Typing: the resort it is (any spelling) first, then the rest A to Z.
    const az = (list: typeof RESORTS) => [...list].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))
    if (!n) return az(RESORTS)
    const fuzzy = matchResort(name)
    const sub = az(RESORTS.filter((r) => norm(`${r.name} ${r.area ?? ''} ${r.region}`).includes(n)))
    return [...(fuzzy ? [fuzzy] : []), ...sub.filter((r) => r.id !== fuzzy?.id)].slice(0, 8)
  }, [n, name])
  const known = matches.length > 0 && sameness(name, matches[0].name) >= 0.85
  useEffect(() => {
    if (!open || n.length < 3 || current?.name === q) return
    let alive = true
    const t = setTimeout(() => void findSkiAreas(name).then((areas) => alive && setFound({ q: name, areas })), 300)
    return () => { alive = false; clearTimeout(t) }
  }, [q, n, name, open, current?.name])
  const areas = known ? [] : (found.q === name ? found.areas : null)?.filter((a) => !matchResort(a.name)) ?? null
  type Opt = { key: string; text: string; sub: string; add?: boolean; pick: () => void }
  const options: Opt[] = [
    ...matches.map((r, i) => ({ key: r.id, text: `${FLAG[r.country]} ${r.name}`, sub: i === 0 && known && norm(r.name) !== n ? `Same resort as “${name}”` : r.custom ? 'Your resort' : r.region, pick: () => choose(r.id, r.name) })),
    ...(areas ?? []).slice(0, 4).map((a) => ({ key: `${a.name}|${a.lat}`, text: `⛷ ${a.name}`, sub: `Ski area · ${[a.town, a.region, COUNTRY_NAMES[a.country as never]].filter(Boolean).join(', ')}`, add: true, pick: () => pickNew(name, a) })),
    ...(name && !known ? [{ key: '__typed', text: `+ Add “${name}” as typed`, sub: areas === null ? 'Looking for it on the map…' : areas.length ? 'If it is none of the above' : 'Not found as a ski area on the map', add: true, pick: () => pickNew(name, null) }] : []),
  ]
  function pickNew(typed: string, area: SkiArea | null) {
    const r = resortFor(typed, area)
    choose(r.id, r.name)
    toast(r.isNew ? `${r.name} added to your resorts` : `That's ${r.name}`)
  }
  function choose(rid: string, label: string) {
    onPick(rid)
    setQ(label)
    setOpen(false)
    setHi(0)
  }
  return (
    <div className="combo" ref={box} onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) setOpen(false) }}>
      <input
        id={id}
        type="search"
        role="combobox"
        autoComplete="off"
        aria-expanded={open && options.length > 0}
        aria-controls={`${id}-list`}
        placeholder="Search resorts, or type a new one"
        value={q}
        onFocus={(e) => { setOpen(true); if (current && q === current.name) e.currentTarget.select() }}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(0) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi(Math.min(hi + 1, options.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(Math.max(hi - 1, 0)) }
          else if (e.key === 'Enter' && open && options[hi]) { e.preventDefault(); options[hi].pick() }
          else if (e.key === 'Escape') setOpen(false)
        }}
      />
      {open && options.length > 0 && (
        <ul className="combo-list" id={`${id}-list`} role="listbox">
          {options.map((o, i) => (
            <li key={o.key} role="option" aria-selected={i === hi} className={o.add ? 'add' : ''}
              onMouseDown={(e) => { e.preventDefault(); o.pick() }} onMouseEnter={() => setHi(i)}>
              <span>{o.text}</span><span className="muted small">{o.sub}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
