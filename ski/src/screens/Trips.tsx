import { useMemo, useState } from 'react'
import { deleteWithUndo, Swipe } from '../components/Swipe'
import { PlacePicker } from './AddResort'
import { ARTIFACT } from '../lib/artifactDb'
import { Chips, DangerBadge, daysBetween, fmtDate, SKI_TYPE, toast, today, useAsync } from '../components/ui'
import { GENERAL_APPS, GENERAL_RULES, PRACTICAL } from '../data/practical'
import { COUNTRY_NAMES, FLAG, resortById, type Resort } from '../data/resorts'
import { CONDITIONS } from '../data/templates'
import { dateWarnings, MODE_LABEL, travelOptions } from '../data/travel'
import { getHome } from '../data/home'
import { avalanche, depthOn, forecast, history, verdict, weatherLabel, type Forecast } from '../lib/conditions'
import { live, newId, upsert, useStore } from '../lib/store'
import { DAY_KIND, setDayKind, skiDayCount, tripDays } from '../lib/tripDays'
import { listOf } from '../lib/careLog'
import { packConditions, tripExtras } from '../lib/packing'
import type { DayKind, Discipline, SkiType, Trip } from '../lib/types'

export default function Trips({ tripId, planResort = null, go }: { tripId: string | null; planResort?: string | null; go: (h: string) => void }) {
  const all = useStore((s) => s.trips)
  const trips = useMemo(() => live(all).sort((a, b) => a.start.localeCompare(b.start)), [all])
  const trip = trips.find((t) => t.id === tripId)
  if (trip) return <TripDetail trip={trip} go={go} />
  if (planResort) {
    const d = draftFor(planResort)
    if (d) return <DraftTrip key={d.key} init={d.trip} draftKey={d.key} go={go} />
  }

  const upcoming = trips.filter((t) => t.end >= today())
  const past = trips.filter((t) => t.end < today()).reverse()
  return (
    <>
      <div className="head">
        <div>
          <div className="label">Plans</div>
          <h1>Trips</h1>
          <p>Upcoming ski days with live conditions, how to get there from home, and what to pack.</p>
        </div>
      </div>
      <NewTrip initialResort={null} />
      <section className="stack">
        <h2>Upcoming</h2>
        {upcoming.length ? <div className="grid3">{upcoming.map((t) => <SwipeTrip key={t.id} t={t} go={go} />)}</div> : <div className="empty"><h3>No upcoming trips</h3><p>Add one above.</p></div>}
      </section>
      {past.length > 0 && (
        <section className="stack">
          <h2>Past</h2>
          <div className="grid3">{past.map((t) => <SwipeTrip key={t.id} t={t} go={go} />)}</div>
        </section>
      )}
    </>
  )
}

function SwipeTrip({ t, go }: { t: Trip; go: (h: string) => void }) {
  return <Swipe label="Delete trip" onDelete={() => deleteWithUndo('trips', t, `${t.name} deleted`)}><TripCard t={t} go={go} /></Swipe>
}

export function TripCard({ t, go }: { t: Trip; go: (h: string) => void }) {
  const r = resortById(t.resortId)
  const until = daysBetween(today(), t.start)
  return (
    <button type="button" className="resort" style={{ textAlign: 'left', cursor: 'pointer', color: 'var(--ink)', font: 'inherit' }} onClick={() => go(`trip-${t.id}`)}>
      <span className="between" style={{ width: '100%' }}>
        <h3>{t.name}</h3>
        <span className="tag num">{until > 0 ? `in ${until} d` : t.end >= today() ? 'now' : 'done'}</span>
      </span>
      <span className="small">{r ? `${FLAG[r.country]} ${r.name}` : t.place} · {fmtDate(t.start)} – {fmtDate(t.end)}</span>
      <span className="chips">{t.types.map((x) => <span key={x} className="tag">{SKI_TYPE[x]}</span>)}{ARTIFACT && t.source && <span className="tag">From {t.source}</span>}</span>
    </button>
  )
}

/** Pick a resort and dates; the next page shows everything about the trip before you save it. */
function NewTrip({ initialResort }: { initialResort?: string | null }) {
  useStore((s) => s.resorts)
  const [resortId, setResortId] = useState(initialResort && resortById(initialResort) ? initialResort : '')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault()
        if (!resortById(resortId)) {
          toast('Pick a resort first')
          return
        }
        const s = start || defaultStart()
        location.hash = `plan-${resortId}.${s}.${end && end >= s ? end : start ? s : addDays(s, 2)}`
      }}
    >
      <h2>Plan a trip</h2>
      <div className="fields">
        <div className="field"><label className="label" htmlFor="nt-resort">Resort</label>
          <PlacePicker id="nt-resort" value={resortId || null} onPick={setResortId} />
        </div>
        <div className="field"><label className="label" htmlFor="nt-start">First ski day</label><input id="nt-start" type="date" value={start} onChange={(e) => setStart(e.target.value)} /></div>
        <div className="field"><label className="label" htmlFor="nt-end">Last ski day</label><input id="nt-end" type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} /></div>
      </div>
      <div className="row"><button type="submit">See the trip</button><span className="small muted">Travel, forecast and packing first. You save it on the next page.</span></div>
    </form>
  )
}

const addDays = (d: string, n: number) => new Date(new Date(d + 'T12:00:00').getTime() + n * 864e5).toISOString().slice(0, 10)
const defaultStart = () => addDays(today(), 30)

// A trip being looked at before it is saved. Kept here (not in your data) so it survives
// going to another page and back; replaced when you plan another one.
let draft: { key: string; trip: Trip } | null = null
function draftFor(route: string) {
  if (draft?.key === route) return draft
  const [resortId, s, e] = route.split('.')
  const r = resortById(resortId)
  if (!r) return null
  const start = s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : defaultStart()
  const end = e && /^\d{4}-\d{2}-\d{2}$/.test(e) && e >= start ? e : addDays(start, 2)
  draft = { key: route, trip: { id: newId('trip'), updatedAt: 0, name: `${r.name}, ${fmtDate(start, { month: 'long' })}`, resortId: r.id, place: r.name, start, end, types: ['piste', 'freeride'], travelChoice: '', plan: '', checklist: {} } }
  return draft
}

function DraftTrip({ init, draftKey, go }: { init: Trip; draftKey: string; go: (h: string) => void }) {
  const [trip, setTrip] = useState(init)
  const change = (next: Trip) => {
    // The name follows the dates ("Vars, February") until you type your own.
    const auto = (x: Trip) => `${resortById(x.resortId)?.name ?? x.place}, ${fmtDate(x.start, { month: 'long' })}`
    const t = trip.name === auto(trip) && next.name === trip.name ? { ...next, name: auto(next) } : next
    setTrip(t)
    if (draft?.key === draftKey) draft.trip = t
  }
  return (
    <TripDetail trip={trip} go={go} draft={{
      onChange: change,
      onSave: () => { upsert('trips', trip); draft = null; toast('Trip saved'); go(`trip-${trip.id}`) },
      onDiscard: () => { draft = null; go('trips') },
    }} />
  )
}

// ---------------------------------------------------------------------------

type Draft = { onChange: (t: Trip) => void; onSave: () => void; onDiscard: () => void }
function TripDetail({ trip, go, draft }: { trip: Trip; go: (h: string) => void; draft?: Draft }) {
  const r = resortById(trip.resortId)
  const set = (p: Partial<Trip>) => (draft ? draft.onChange({ ...trip, ...p }) : upsert('trips', { ...trip, ...p }))
  const setKind = (date: string, kind: DayKind) => {
    if (!draft) return setDayKind(trip, date, kind)
    const dayTypes = { ...(trip.dayTypes ?? {}) }
    if (kind === 'ski') delete dayTypes[date]
    else dayTypes[date] = kind
    set({ dayTypes })
  }
  const [confirm, setConfirm] = useState(false)
  const until = daysBetween(today(), trip.start)
  const nDays = skiDayCount(trip)
  const nTravel = tripDays(trip).filter((d) => d.kind === 'travel').length

  return (
    <>
      <div className="head">
        <div>
          <button type="button" className="link" style={{ paddingLeft: 0 }} onClick={() => go('trips')}>← All trips</button>
          {draft && <div className="hero-eyebrow">Preview · not saved yet</div>}
          <h1>{trip.name}</h1>
          <p>
            {r ? `${FLAG[r.country]} ${r.name}, ${r.region}` : trip.place} · {fmtDate(trip.start, { weekday: 'short', day: 'numeric', month: 'long' })} – {fmtDate(trip.end, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })} · {nDays} ski {nDays === 1 ? 'day' : 'days'}{nTravel ? ` + ${nTravel} travel` : ''}
            {until > 0 && ` · starts in ${until} days`}
          </p>
        </div>
      </div>

      {draft && (
        <div className="draft-bar" role="region" aria-label="Save this trip">
          <span>Check the dates, travel and forecast below, then save.</span>
          <span className="row" style={{ gap: 8 }}>
            <button type="button" className="quiet" onClick={draft.onDiscard}>Discard</button>
            <button type="button" onClick={draft.onSave}>Save trip</button>
          </span>
        </div>
      )}

      <section className="panel">
        <div className="fields">
          <div className="field"><label className="label" htmlFor="t-name">Name</label><input id="t-name" value={trip.name} onChange={(e) => set({ name: e.target.value })} /></div>
          <div className="field"><label className="label" htmlFor="t-start">First ski day</label><input id="t-start" type="date" value={trip.start} onChange={(e) => set({ start: e.target.value, end: trip.end < e.target.value ? e.target.value : trip.end })} /></div>
          <div className="field"><label className="label" htmlFor="t-end">Last ski day</label><input id="t-end" type="date" min={trip.start} value={trip.end} onChange={(e) => set({ end: e.target.value })} /></div>
        </div>
        <div className="field"><span className="label">Planned skiing</span>
          <Chips label="Planned skiing" options={SKI_TYPE} value={trip.types} onToggle={(t) => set({ types: trip.types.includes(t) ? trip.types.filter((x) => x !== t) : [...trip.types, t] })} />
        </div>
      </section>

      <section className="panel">
        <div className="between"><h2>Days</h2><span className="small muted">Travel, rest and removed days don't count as ski days</span></div>
        <div className="daygrid">
          {tripDays(trip).map(({ date, kind }) => (
            <label key={date} className={`dayk k-${kind}`}>
              <span className="small"><b>{fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short' })}</b></span>
              <select id={`td-${date}`} className="status-select" value={kind} onChange={(e) => setKind(date, e.target.value as DayKind)}>
                {(Object.keys(DAY_KIND) as DayKind[]).map((k) => <option key={k} value={k}>{DAY_KIND[k]}</option>)}
              </select>
            </label>
          ))}
        </div>
      </section>
      {ARTIFACT ? trip.source && (
        <section className="panel">
          <div className="between"><h2>Bookings</h2><span className="tag">From {trip.source}</span></div>
          {trip.bookings?.length ? (
            <ul className="small" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 4 }}>{trip.bookings.map((b) => <li key={b}>{b}</li>)}</ul>
          ) : <p className="small muted">Nothing booked yet in {trip.source}.</p>}
          <p className="note">Copied from {trip.source}. Change bookings there and ask Claude to sync again.</p>
        </section>
      ) : <Bookings trip={trip} set={set} />}
      {r && <Conditions r={r} trip={trip} />}
      {r && <Travel r={r} trip={trip} set={set} />}
      {r && <PracticalInfo r={r} />}
      <Packing trip={trip} set={set} />

      <section className="panel">
        <h2>Notes</h2>
        <textarea id="t-plan" aria-label="Notes" style={{ minHeight: 140 }} value={trip.plan} onChange={(e) => set({ plan: e.target.value })}
          placeholder={'Who is coming, what to sort out, ideas…'} />
      </section>

      {draft ? (
        <div className="row">
          <button type="button" onClick={draft.onSave}>Save trip</button>
          <button type="button" className="quiet" onClick={draft.onDiscard}>Discard</button>
        </div>
      ) : (
      <div className="row">
        {confirm ? (
          <>
            <button type="button" className="danger" onClick={() => { go('trips'); deleteWithUndo('trips', trip, `${trip.name} deleted`) }}>Delete this trip</button>
            <button type="button" className="quiet" onClick={() => setConfirm(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="quiet" onClick={() => setConfirm(true)}>Delete trip…</button>
        )}
      </div>
      )}
    </>
  )
}

// ---------------- Conditions ----------------

function Conditions({ r, trip }: { r: Resort; trip: Trip }) {
  const fc = useAsync(`fc:${r.id}`, () => forecast(r))
  const ava = useAsync(r.avalanche.kind === 'link' ? null : `ava:${r.id}`, () => avalanche(r))
  const md = trip.start.slice(5)
  const hist = useAsync(`hist:${r.id}`, () => history(r))
  const until = daysBetween(today(), trip.start)
  const tripDays = fc.data?.days.filter((d) => d.date >= trip.start && d.date <= trip.end) ?? []
  const opens = new Date(new Date(trip.start + 'T12:00:00').getTime() - 15 * 864e5).toISOString().slice(0, 10)

  return (
    <section className="panel">
      <div className="between">
        <h2>Conditions</h2>
        {fc.data && <span className="small muted">Updated {new Date(fc.data.fetchedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · Open-Meteo</span>}
      </div>

      {fc.loading && <p className="muted">Loading the forecast…</p>}
      {fc.error && <p className="tone-bad">The forecast didn't load ({fc.error}). Check your connection and reopen the trip.</p>}
      {fc.data && (
        <>
          <div className="row small">
            <span>Modelled snow depth now: <b className="num">{fc.data.snowDepth ?? '–'} cm</b></span>
            <span className="muted">· Top {r.top} m · base {r.base} m</span>
          </div>
          {tripDays.length ? (
            <p className="small">The forecast covers {tripDays.length} of your ski days (highlighted). Forecasts beyond 5–7 days are rough.</p>
          ) : until > 0 ? (
            <p className="small">Your first ski day is {until} days away. The forecast for it appears around <b>{fmtDate(opens, { day: 'numeric', month: 'long' })}</b>. Here is the next 16 days at the resort:</p>
          ) : null}
          <ForecastStrip fc={fc.data} trip={trip} />
        </>
      )}

      <div className="stack">
        <h3>Avalanche danger</h3>
        {r.avalanche.kind === 'link' ? (
          <p className="small">No open data for this area: read the <a href={r.avalanche.url} target="_blank" rel="noreferrer">{r.avalanche.label}</a>. It is published every afternoon for the next day.</p>
        ) : ava.loading ? <p className="muted small">Loading the bulletin…</p> : ava.error ? (
          <p className="small tone-bad">The bulletin didn't load ({ava.error}).</p>
        ) : ava.data && ava.data.days.length ? (
          <div className="stack">
            {ava.data.days.slice(0, 3).map((d) => (
              <div key={d.date} className="stack" style={{ gap: 4 }}>
                <div className="row"><b className="small">{fmtDate(d.date)}</b><DangerBadge level={d.level} high={d.levelHigh} split={d.split} /><span className="small muted">{d.region}</span></div>
                {d.problems.length > 0 && <div className="chips">{d.problems.map((p) => <span key={p} className="tag">{p}</span>)}</div>}
                {d.text && <p className="small">{d.text}</p>}
              </div>
            ))}
            <p className="note">Current bulletin from <a href={ava.data.url} target="_blank" rel="noreferrer">{ava.data.source}</a>. It only says something about your trip once you are 1–2 days out. Read the full bulletin before going off-piste.</p>
          </div>
        ) : <p className="small muted">No bulletin is published for this area today (often the case outside the season).</p>}
      </div>

      <div className="stack">
        <h3>Snow on {fmtDate(trip.start, { day: 'numeric', month: 'long' })} in past seasons</h3>
        {hist.loading && <p className="muted small">Loading five seasons of snow history…</p>}
        {hist.error && <p className="small tone-bad">History didn't load ({hist.error}).</p>}
        {hist.data && (
          <>
            <div className="scroll-x">
              <table>
                <thead><tr><th>Season</th><th className="num">Depth that day</th><th className="num">Season snowfall</th><th className="num">Avg depth Dec–Mar</th></tr></thead>
                <tbody>{depthOn(hist.data, md).map((s) => <tr key={s.label}><td>{s.label}</td><td className="num">{s.cm ?? '–'} cm</td><td className="num">{s.snowfall} cm</td><td className="num">{s.meanDepth} cm</td></tr>)}</tbody>
              </table>
            </div>
            <p className="note">Modelled at {hist.data.elevation} m (ERA5 reanalysis via Open-Meteo). Good for comparing years, not an exact on-piste depth.</p>
          </>
        )}
      </div>
    </section>
  )
}

function ForecastStrip({ fc, trip }: { fc: Forecast; trip: Trip }) {
  return (
    <div className="scroll-x">
      <div className="fc">
        {fc.days.map((d) => {
          const w = weatherLabel(d.code)
          const v = verdict(d)
          const kind = d.date >= trip.start && d.date <= trip.end ? (trip.dayTypes?.[d.date] ?? 'ski') : null
          const on = kind === 'ski'
          return (
            <div key={d.date} className={`fc-day${on ? ' on' : ''}`}>
              <span className="d">{fmtDate(d.date)}{kind && kind !== 'ski' && kind !== 'off' && <span className={`kind kind-${kind}`}>{DAY_KIND[kind]}</span>}</span>
              <span className="big" aria-label={w.text}>{w.icon}</span>
              <span className={`small tone-${v.tone}`}>{v.label}</span>
              <span className="num">❄ {d.snowTop.toFixed(0)} cm</span>
              <span className="num muted">Top {Math.round(d.tMinTop)}/{Math.round(d.tMaxTop)}°</span>
              <span className="num muted">Base {Math.round(d.tMinBase)}/{Math.round(d.tMaxBase)}°</span>
              <span className="num muted">Wind {Math.round(d.windTop)} ({Math.round(d.gustTop)})</span>
              {d.freezing != null && <span className="num muted">0° at {d.freezing} m</span>}
              {d.precip > 0 && <span className="num muted">{d.precip.toFixed(1)} mm{d.rainBase >= 1 ? ' (rain)' : ''}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ---------------- Travel ----------------

function Travel({ r, trip, set }: { r: Resort; trip: Trip; set: (p: Partial<Trip>) => void }) {
  const opts = travelOptions(r, trip.start, trip.end)
  const warnings = dateWarnings(r, trip.start, trip.end)
  const fastest = opts[0]
  return (
    <section className="panel">
      <div className="between"><h2>Getting there from {getHome().name}</h2><span className="small muted">Sorted fastest first · times are one way, door to door</span></div>
      {warnings.map((w) => <div key={w} className="warn">{w}</div>)}
      {r.transfer && <p className="small"><b>Last leg:</b> {r.transfer}</p>}
      <div className="stack">
        {opts.map((o) => {
          const chosen = trip.travelChoice === o.id
          return (
            <article key={o.id} className={`opt${chosen ? ' chosen' : ''}`}>
              <div className="between">
                <div className="row">
                  <span className="mode">{MODE_LABEL[o.mode]}</span>
                  {o === fastest && <span className="mode fastest">Fastest</span>}
                  <b>{o.title}</b>
                </div>
                <span className="num">{o.time}</span>
              </div>
              <ol className="small">{o.legs.map((l) => <li key={l}>{l}</li>)}</ol>
              {(o.good.length > 0 || o.watch.length > 0) && (
                <ul>
                  {o.good.map((g) => <li key={g}><span className="tone-good">+</span> {g}</li>)}
                  {o.watch.map((g) => <li key={g}><span className="tone-ok">!</span> {g}</li>)}
                </ul>
              )}
              <div className="row">
                {o.links.map((l) => <a key={l.url} className="btn ghost" href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>)}
                <button type="button" className={chosen ? '' : 'quiet'} style={{ marginLeft: 'auto' }} onClick={() => set({ travelChoice: chosen ? '' : o.id })}>{chosen ? '✓ Chosen' : 'Choose this'}</button>
              </div>
            </article>
          )
        })}
      </div>
      <p className="note">Schedules change every season. The links search your exact dates; confirm times and prices there before booking.</p>
    </section>
  )
}

// ---------------- Practical ----------------

function PracticalInfo({ r }: { r: Resort }) {
  const p = PRACTICAL[r.country]
  return (
    <section className="panel">
      <h2>Practical info</h2>
      <div className="grid2">
        <div className="stack">
          <h3>Emergency in {COUNTRY_NAMES[r.country]}</h3>
          <div className="phones">{p.phones.map((x) => <FragmentRow key={x.number} a={<b>{x.number}</b>} b={x.what} />)}</div>
          <h3>Ski pass</h3>
          {r.pass ? <p className="small">{r.pass.text} <span className="muted">(source: {r.pass.source}, {r.pass.asOf})</span></p> : <p className="small muted">No price saved yet.</p>}
          <p className="small"><a href={r.passUrl} target="_blank" rel="noreferrer">Official prices and online booking ↗</a> · Currency: {p.currency}</p>
          <p className="small"><a href={r.web} target="_blank" rel="noreferrer">Resort website, piste map and lift status ↗</a></p>
        </div>
        <div className="stack">
          <h3>Useful apps</h3>
          <div className="list">
            {[...p.apps, ...GENERAL_APPS].map((a) => (
              <div key={a.name} className="item" style={{ gridTemplateColumns: '1fr' }}>
                <div><a className="name" href={a.url} target="_blank" rel="noreferrer">{a.name}</a><div className="sub">{a.what}</div></div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="stack">
        <h3>Good to know</h3>
        <ul className="small" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 4 }}>{[...p.rules, ...GENERAL_RULES].map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
    </section>
  )
}
const FragmentRow = ({ a, b }: { a: React.ReactNode; b: string }) => (<>{a}<span className="small">{b}</span></>)

// ---------------- Packing ----------------

const COVERS: Record<string, RegExp> = { 'auto-warmers': /warmer/i, 'auto-sun': /sunscreen|lip balm|spf/i, 'auto-glacier': /category 4|glacier glass/i, 'auto-charger': /charger|power ?bank/i }
const covered = (id: string, rows: { name: string; model?: string }[]) => !!COVERS[id] && rows.some((x) => COVERS[id].test(`${x.name} ${x.model ?? ''}`))

const NEEDS: Record<SkiType, Discipline[]> = { piste: ['allmountain'], freeride: ['allmountain'], park: ['park'], touring: ['touring', 'allmountain'] }

function Packing({ trip, set }: { trip: Trip; set: (p: Partial<Trip>) => void }) {
  const gearAll = useStore((s) => s.gear)
  const clothesAll = useStore((s) => s.clothing)
  const r = resortById(trip.resortId)
  const fc = useAsync(r && isFinite(r.lat) ? `fc:${r.id}` : null, () => forecast(r!))
  const plan = packConditions(trip, r, fc.data)
  const inForecastRange = daysBetween(today(), trip.start) <= 14 && trip.end >= today()
  const hidden = new Set(trip.packHidden ?? [])
  const disciplines = new Set(trip.types.flatMap((t) => NEEDS[t]))
  type Row = { id: string; name: string; model?: string; status?: string; why?: string; custom?: boolean }
  const gear: Row[] = live(gearAll)
    .filter((g) => listOf(g) !== 'care' && (g.discipline === 'shared' || disciplines.has(g.discipline as Discipline)) && (g.essential || g.status === 'have') && g.status !== 'na')
    .map((g) => ({ id: g.id, name: g.slot, model: g.model, status: g.status }))
  const clothes: Row[] = live(clothesAll)
    .filter((c) => c.conditions.some((x) => plan.conds.has(x)) && c.status !== 'na')
    .map((c) => ({ id: c.id, name: c.name, model: c.model, status: c.status }))
  const extras: Row[] = [
    // Skip a suggestion your own gear or clothing list already covers (e.g. hand warmers, sunscreen).
    ...tripExtras(trip, r, plan).filter((x) => !covered(x.id, [...gear, ...clothes])).map((x) => ({ id: x.id, name: x.name, why: x.why })),
    ...(trip.packExtra ?? []).map((x) => ({ id: x.id, name: x.name, custom: true })),
  ]
  const cols = [{ title: 'Gear', rows: gear }, { title: 'Clothing', rows: clothes }, { title: 'For this trip', rows: extras }].map((c) => ({ ...c, rows: c.rows.filter((x) => !hidden.has(x.id)) }))
  const all = cols.flatMap((c) => c.rows)
  const missing = [...gear, ...clothes].filter((x) => !hidden.has(x.id) && (x.status === 'missing' || x.status === 'ordered' || x.status === 'unknown'))
  const packed = all.filter((x) => trip.checklist[x.id]).length
  const removed = [...gear, ...clothes, ...extras].filter((x) => hidden.has(x.id))
  const [adding, setAdding] = useState('')

  const check = (id: string) => set({ checklist: { ...trip.checklist, [id]: !trip.checklist[id] } })
  const drop = (x: Row) => (x.custom
    ? set({ packExtra: (trip.packExtra ?? []).filter((e) => e.id !== x.id) })
    : set({ packHidden: [...(trip.packHidden ?? []), x.id] }))
  const putBack = (id: string) => set({ packHidden: (trip.packHidden ?? []).filter((h) => h !== id) })
  // Undo: the trip as it was before this removal (set() works on the trip it was given).
  const restore = (x: Row) => (x.custom
    ? set({ packExtra: trip.packExtra ?? [] })
    : set({ packHidden: trip.packHidden ?? [] }))
  const add = () => {
    const name = adding.trim()
    if (!name) return
    set({ packExtra: [...(trip.packExtra ?? []), { id: newId('pk'), name }] })
    setAdding('')
  }

  return (
    <section className="panel">
      <div className="between"><h2>Packing</h2>{!(inForecastRange && fc.loading) && <span className="num small">{packed}/{all.length} packed</span>}</div>
      <p className="small muted">
        {plan.fromForecast ? 'Forecast for your days' : inForecastRange && fc.loading ? 'Checking the forecast…' : inForecastRange && fc.error ? `The forecast didn’t load, so this is typical for ${r?.name ?? 'the resort'} at this time of year` : `Typical for ${r?.name ?? 'the resort'} at this time of year`}
        {!(inForecastRange && fc.loading) && <>{plan.reasons.length ? `: ${plan.reasons.join(', ')}` : ''}. Clothes for {[...plan.conds].map((c) => CONDITIONS[c].name.toLowerCase()).join(', ')}.</>}
        {!plan.fromForecast && !inForecastRange && ' It switches to the real forecast about two weeks before.'}
      </p>
      {missing.length > 0 && !(inForecastRange && fc.loading) && (
        <div className="warn">
          <b>Sort out before you go:</b> {missing.slice(0, 8).map((x) => x.name + (x.status === 'unknown' ? ' (not checked)' : x.status === 'ordered' ? ' (ordered)' : '')).join(', ')}
          {missing.length > 8 && ` and ${missing.length - 8} more`}.
        </div>
      )}
      {inForecastRange && fc.loading ? (
        <p className="small muted" role="status">Checking the forecast for {r?.name ?? 'the resort'}, then building your list…</p>
      ) : (
      <div className="pack-cols">
        {cols.map((col) => (
          <div key={col.title} className="stack" style={{ gap: 0 }}>
            <h3>{col.title}</h3>
            {col.rows.length === 0 && <p className="small muted" style={{ padding: '8px 0' }}>Nothing here.</p>}
            {col.rows.map((x) => (
              <Swipe key={x.id} label="Not this trip" onDelete={() => { drop(x); toast(`${x.name} removed from this trip`, () => restore(x)) }}>
              <div className="item pack-row">
                <label className="pack-check">
                  <input type="checkbox" style={{ width: 18, height: 18 }} checked={!!trip.checklist[x.id]} onChange={() => check(x.id)} />
                  <span>
                    <span className="name">{x.name}</span>{x.model && <span className="sub"> · {x.model}</span>}
                    {x.why && <span className="sub" style={{ display: 'block' }}>{x.why}</span>}
                  </span>
                </label>
                <span className="controls">
                  {x.status && x.status !== 'have' && <span className={`status st-${x.status}`}>{x.status === 'unknown' ? '?' : x.status === 'upgrade' ? 'Replace' : x.status === 'ordered' ? 'Ordered' : 'Missing'}</span>}
                  <button type="button" className="icon-x pack-x" aria-label={`Remove ${x.name} from this trip`} title="Not needed on this trip" onClick={() => { drop(x); toast(`${x.name} removed from this trip`, () => restore(x)) }}>×</button>
                </span>
              </div>
              </Swipe>
            ))}
            {col.title === 'For this trip' && (
              <form className="row" style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); add() }}>
                <input id="pack-add" aria-label="Add an item for this trip" placeholder="Add an item, e.g. camera, slippers" value={adding} onChange={(e) => setAdding(e.target.value)} style={{ flex: '1 1 160px' }} />
                <button type="submit" className="quiet">Add</button>
              </form>
            )}
          </div>
        ))}
      </div>
      )}
      {removed.length > 0 && (
        <p className="small muted">
          Not packing for this trip: {removed.map((x, i) => (
            <span key={x.id}>{i > 0 && ', '}{x.name} <button type="button" className="link" style={{ padding: 0 }} onClick={() => putBack(x.id)}>put back</button></span>
          ))}
        </p>
      )}
    </section>
  )
}

/** Grow a text box to fit what's in it. */
const fit = (el: HTMLTextAreaElement | null) => {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight + 2}px`
}

/** Flights, lodging, passes: one line each, edited right here. */
function Bookings({ trip, set }: { trip: Trip; set: (p: Partial<Trip>) => void }) {
  const list = trip.bookings ?? []
  const [adding, setAdding] = useState('')
  const put = (i: number, v: string) => set({ bookings: list.map((b, j) => (j === i ? v : b)) })
  const drop = (i: number) => set({ bookings: list.filter((_, j) => j !== i) })
  return (
    <section className="panel">
      <div className="between"><h2>Bookings</h2><span className="small muted">Flights, lodging, passes, rental…</span></div>
      {list.length > 0 && (
        <div className="stack" style={{ gap: 6 }}>
          {list.map((b, i) => (
            <div key={i} className="booking">
              <textarea aria-label={`Booking ${i + 1}`} value={b} rows={1} ref={fit} onInput={(e) => fit(e.currentTarget)} onChange={(e) => put(i, e.target.value)} onBlur={(e) => { if (!e.target.value.trim()) drop(i) }} />
              <button type="button" className="icon-x" aria-label={`Remove booking ${i + 1}`} onClick={() => drop(i)}>×</button>
            </div>
          ))}
        </div>
      )}
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (!adding.trim()) return; set({ bookings: [...list, adding.trim()] }); setAdding('') }}>
        <input id="t-booking-add" aria-label="Add a booking" placeholder="e.g. Flight SK 2615 ARN 08:45 → GVA, booking YX6N87" value={adding} onChange={(e) => setAdding(e.target.value)} style={{ flex: '1 1 220px' }} />
        <button type="submit" className="quiet">Add</button>
      </form>
    </section>
  )
}
