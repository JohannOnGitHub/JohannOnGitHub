// Pick your home town: search Open-Meteo's place list, choose one, and distances and
// travel options start from there.
import { useEffect, useState } from 'react'
import { findPlaces, type Place } from '../data/home'

export function HomePicker({ value, onPick, id = 'home-city', autoFocus }: { value: string; onPick: (p: Place) => void; id?: string; autoFocus?: boolean }) {
  const [q, setQ] = useState(value)
  const [res, setRes] = useState<Place[]>([])
  const [open, setOpen] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [hi, setHi] = useState(0)
  useEffect(() => setQ(value), [value])
  useEffect(() => {
    if (!open || q.trim().length < 2 || q === value) {
      setRes([])
      return
    }
    let alive = true
    const t = setTimeout(() => {
      findPlaces(q).then(
        (r) => { if (alive) { setRes(r); setErr(null); setHi(0) } },
        (e: unknown) => alive && setErr(e instanceof Error ? e.message : 'City search failed'),
      )
    }, 250)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [q, open, value])
  const pick = (p: Place) => {
    onPick(p)
    setQ(p.name)
    setOpen(false)
    setRes([])
  }
  return (
    <div className="combo">
      <input
        id={id}
        type="search"
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder="Your town or city, e.g. Stockholm"
        role="combobox"
        aria-expanded={res.length > 0}
        aria-controls={`${id}-list`}
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!res.length) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi((hi + 1) % res.length) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setHi((hi - 1 + res.length) % res.length) }
          if (e.key === 'Enter') { e.preventDefault(); pick(res[hi]) }
        }}
      />
      {err && <span className="small tone-bad">{err}</span>}
      {open && res.length > 0 && (
        <ul className="combo-list" id={`${id}-list`} role="listbox">
          {res.map((p, i) => (
            <li key={`${p.lat},${p.lon}`} role="option" aria-selected={i === hi} onMouseDown={(e) => { e.preventDefault(); pick(p) }}>
              <span>{p.name}</span>
              <span className="small muted">{[p.admin, p.countryName].filter(Boolean).join(', ')}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Profile fields for a picked place. */
export const homeFields = (p: Place) => ({ home: p.name, homeLat: p.lat, homeLon: p.lon, homeCountry: p.country })
