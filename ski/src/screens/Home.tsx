// Home: a greeting over the mountains, the next trip, quick actions, and a tile for each section.
import { useMemo } from 'react'
import { Scene, SECTION_SCENE } from '../components/Scene'
import { daysBetween, fmtDate, today } from '../components/ui'
import { FLAG, resortById, RESORTS } from '../data/resorts'
import { CONDITIONS } from '../data/templates'
import { live, useStore } from '../lib/store'
import { skiDayCount } from '../lib/tripDays'
import type { CondId } from '../lib/types'
import { readiness } from './Clothing'
import { coverage } from './Gear'
import { currentSeason, seasonOf } from './Log'
import { UpcomingDays } from './Profile'
import { visited } from '../lib/visited'
import { INTERESTS, tailored, wants } from '../lib/prefs'
import type { Interest } from '../lib/types'
import { careDue } from '../lib/careLog'
import { ACHIEVEMENTS, EMPTY_VALLEY, logStats, type Ach } from '../data/valley'

export default function Home({ go }: { go: (h: string) => void }) {
  const s = useStore((x) => x)
  const p = useMemo(() => live(s.profile)[0], [s.profile])
  const days = useMemo(() => live(s.days), [s.days])
  const gear = useMemo(() => live(s.gear), [s.gear])
  const clothing = useMemo(() => live(s.clothing), [s.clothing])
  const now = today()
  const trips = useMemo(() => live(s.trips).filter((t) => t.end >= now).sort((a, b) => a.start.localeCompare(b.start)), [s.trips, now])
  const season = currentSeason()
  const inSeason = days.filter((d) => seasonOf(d.date) === season).length
  const toBuy = [...gear, ...clothing].filter((x) => x.status === 'missing' || x.status === 'upgrade').length
  const g = coverage(gear)
  const c = (Object.keys(CONDITIONS) as CondId[]).map((k) => readiness(clothing, k)).reduce((a, r) => ({ have: a.have + r.have, total: a.total + r.total }), { have: 0, total: 0 })
  const next = trips[0]
  const nextR = next && resortById(next.resortId)
  const until = next ? daysBetween(now, next.start) : 0
  const hour = new Date().getHours()
  const hello = hour < 5 ? 'Good night' : hour < 11 ? 'Good morning' : hour < 18 ? 'Hi' : 'Good evening'
  const last = [...days].sort((a, b) => b.date.localeCompare(a.date))[0]
  const been = useMemo(() => visited(days, live(s.trips)), [days, s.trips])
  const careDueN = useMemo(() => careDue(gear, days).filter((x) => x.due).length, [gear, days])
  const valley = { ...EMPTY_VALLEY, ...p?.valley }
  const stats = logStats(days, p)
  const ach: Ach[] = [...ACHIEVEMENTS, ...valley.custom].filter((a) => !valley.hidden.includes(a.id))
  const valleyDone = ach.filter((a) => valley.done[a.id] || a.auto?.(stats).done).length
  const valleyTotal = ach.length

  const allTiles: { id: string; title: string; stat: string; sub: string; need: Interest }[] = [
    { id: 'trips', title: 'Trips', stat: String(trips.length), sub: trips.length === 1 ? 'trip coming up' : 'trips coming up', need: 'trips' },
    { id: 'log', title: 'Log', stat: String(inSeason), sub: `days in ${season}`, need: 'log' },
    { id: 'valley', title: 'Valley', stat: `${valleyDone}/${valleyTotal}`, sub: 'achievements', need: 'valley' },
    { id: 'log', title: 'Been to', stat: String(been.resorts.length), sub: `${been.resorts.length === 1 ? 'resort' : 'resorts'} in ${been.countries.length} ${been.countries.length === 1 ? 'country' : 'countries'}`, need: 'log' },
    { id: 'gear', title: 'Gear', stat: `${g.have}/${g.total}`, sub: 'items ready', need: 'gear' },
    { id: 'clothing', title: 'Clothing', stat: `${c.have}/${c.total}`, sub: 'layers ready', need: 'gear' },
    { id: 'shop', title: 'Shop', stat: String(toBuy), sub: toBuy === 1 ? 'thing to buy' : 'things to buy', need: 'gear' },
    { id: 'care', title: 'Care', stat: String(careDueN), sub: careDueN === 1 ? 'thing due' : careDueN ? 'things due' : '12 care guides', need: 'care' },
    { id: 'resorts', title: 'Resorts', stat: String(RESORTS.length), sub: 'resorts and glaciers', need: 'resorts' },
  ]
  const tiles = allTiles.filter((t) => wants(p, t.need))
  const QUICK: { go: string; ico: string; label: string; need: Interest }[] = [
    { go: 'log', ico: '✎', label: 'Log a day', need: 'log' },
    { go: 'trips', ico: '✈', label: 'Plan a trip', need: 'trips' },
    { go: 'valley', ico: '🏔', label: 'Next achievement', need: 'valley' },
    { go: 'resorts', ico: '❄', label: 'Snow depth', need: 'resorts' },
    { go: 'shop', ico: '◎', label: 'Shopping list', need: 'gear' },
    { go: 'care', ico: '🛠', label: 'Care guides', need: 'care' },
  ]
  const quick = QUICK.filter((q) => wants(p, q.need)).slice(0, 4)
  const others = (Object.keys(INTERESTS) as Interest[]).filter((i) => !wants(p, i))

  return (
    <>
      <div className="head home-head">
        <div>
          <div className="hero-eyebrow">Season {season}</div>
          <h1>{hello}{p?.name ? `, ${p.name}` : ''}</h1>
          <p>
            {inSeason ? `${inSeason} ${inSeason === 1 ? 'day' : 'days'} on snow this season.` : 'No days logged yet this season.'}
            {next ? ` ${until > 0 ? `${nextR?.name ?? next.place} in ${until} ${until === 1 ? 'day' : 'days'}.` : `You're on ${next.name} now.`}` : ''}
          </p>
        </div>
      </div>

      <nav className="quick" aria-label="Quick actions">
        {quick.map((q) => <button key={q.go} type="button" onClick={() => go(q.go)}><span aria-hidden="true">{q.ico}</span>{q.label}</button>)}
      </nav>

      {p && !tailored(p) && (
        <a className="guide-link personalise" href="#personalise">
          <span className="guide-link-ico" aria-hidden="true">✨</span>
          <span><b>Make Ski Base yours</b><span className="small muted" style={{ display: 'block' }}>Four quick questions, and the app puts what you care about first.</span></span>
          <span aria-hidden="true">›</span>
        </a>
      )}

      {wants(p, 'trips') && (next ? (
        <button type="button" className="next-trip" onClick={() => go(`trip-${next.id}`)}>
          <span className="next-count"><b className="num">{Math.max(0, until)}</b>{until > 0 ? (until === 1 ? 'day to go' : 'days to go') : 'on now'}</span>
          <span className="next-main">
            <span className="label">Next trip</span>
            <b>{next.name}</b>
            <span className="small">{nextR ? `${FLAG[nextR.country]} ${nextR.name}` : next.place} · {fmtDate(next.start)} – {fmtDate(next.end)} · {skiDayCount(next)} ski {skiDayCount(next) === 1 ? 'day' : 'days'}</span>
          </span>
          <span className="next-go" aria-hidden="true">›</span>
        </button>
      ) : (
        <div className="empty"><h3>No trip planned</h3><p>Plan one and the forecast, avalanche level and the way there show up here.</p><div><button type="button" onClick={() => go('trips')}>Plan a trip</button></div></div>
      ))}

      <section className="tiles" aria-label="Sections">
        {tiles.map((t) => (
          <a key={t.title} className="tile" href={`#${t.id}`}>
            <Scene place={t.title === 'Been to' ? 'are' : SECTION_SCENE[t.id]} caption={false} className="tile-scene" />
            <span className="tile-text">
              <span className="tile-title">{t.title}</span>
              <b className="num">{t.stat}</b>
              <span className="small">{t.sub}</span>
            </span>
          </a>
        ))}
      </section>

      {trips.length > 0 && (
        <section className="stack">
          <div className="between"><h2>Coming ski days</h2><button type="button" className="link" onClick={() => go('trips')}>All trips</button></div>
          <UpcomingDays trips={trips} go={go} limit={5} />
        </section>
      )}

      {last && (
        <a className="panel last-day" href="#log">
          <span className="label">Last day out</span>
          <b>{resortById(last.resortId)?.name ?? last.place}</b>
          <span className="small muted">{fmtDate(last.date, { weekday: 'long', day: 'numeric', month: 'long' })}{last.highlight ? ` · ${last.highlight}` : ''}</span>
        </a>
      )}
      {others.length > 0 && (
        <section className="stack" style={{ gap: 6 }}>
          <div className="between"><h2>Discover more</h2><a className="small" href="#more">All sections ›</a></div>
          <div className="chips">
            {others.map((i) => <a key={i} className="tag discover" href={`#${i === 'gear' ? 'gear' : i}`}>{INTERESTS[i].ico} {INTERESTS[i].title}</a>)}
          </div>
        </section>
      )}
    </>
  )
}
