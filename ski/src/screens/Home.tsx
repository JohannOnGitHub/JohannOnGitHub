// Home: a greeting over the mountains, the next trip, four ways to start, and a tile for each section.
import { useMemo, type ReactNode } from 'react'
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
import { careDue, listOf } from '../lib/careLog'
import { EMPTY_VALLEY, logStats, onTrail, rowsFor, standing, TRAIL_IDS } from '../data/valley'

/** The four things Ski Base is for, in the same order as the welcome screens. */
const START: { to: string; title: string; sub: string; icon: ReactNode; need: Interest[] }[] = [
  { to: 'trips', title: 'Plan a trip', sub: 'Find your next mountain and look forward to it', icon: <path d="M2.500 20 9 8l4 7 2.500-4 6 9zM17 2.500c-1.700 0-3 1.300-3 2.900 0 2 3 4.600 3 4.600s3-2.600 3-4.600c0-1.600-1.300-2.900-3-2.900z" />, need: ['trips'] },
  { to: 'log', title: 'Log a day', sub: 'Keep the days you never want to forget', icon: <path d="M4 5.500h16V20H4zM4 10h16M8 3v4M16 3v4M8.500 15l2.500 2.300 4.500-4.600" />, need: ['log'] },
  { to: 'valley', title: 'Level up', sub: 'Develop your skiing and keep track of your progress', icon: <path d="M7.500 3.500h9V10a4.500 4.500 0 0 1-9 0zM7.500 5.500H4c0 3 1.300 5 3.800 5.300M16.500 5.500H20c0 3-1.300 5-3.800 5.300M12 14.500V18M8 20.500h8M9.500 18h5" />, need: ['valley'] },
  { to: 'gear', title: 'Check your kit', sub: 'Have everything ready when the snow is good', icon: <path d="M6.500 21V7c0-2.400 1-4 2.200-4.500C10 3 11 4.600 11 7v14zM13 21V7c0-2.400 1-4 2.200-4.500 1.300.5 2.300 2.100 2.300 4.500v14zM6.500 12.500H11M6.500 16H11M13 12.500h4.500M13 16h4.500" />, need: ['gear', 'care'] },
]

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
  const g = coverage(gear.filter((x) => listOf(x) !== 'care'))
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
  const mastery = rowsFor(valley, logStats(days, p, gear)).filter((r) => !valley.hidden.includes(r.id))
  const levels = TRAIL_IDS.reduce((n, t) => n + standing(onTrail(mastery, t)).level, 0)

  const allTiles: { id: string; title: string; stat: string; sub: string; need: Interest }[] = [
    { id: 'trips', title: 'Trips', stat: String(trips.length), sub: trips.length === 1 ? 'trip coming up' : 'trips coming up', need: 'trips' },
    { id: 'log', title: 'Log', stat: String(inSeason), sub: `days in ${season}`, need: 'log' },
    { id: 'valley', title: 'Masteries', stat: `${levels}/${TRAIL_IDS.length * 5}`, sub: 'levels reached', need: 'valley' },
    { id: 'log', title: 'Been to', stat: String(been.resorts.length), sub: `${been.resorts.length === 1 ? 'resort' : 'resorts'} in ${been.countries.length} ${been.countries.length === 1 ? 'country' : 'countries'}`, need: 'log' },
    { id: 'gear', title: 'Gear', stat: `${g.have}/${g.total}`, sub: 'items ready', need: 'gear' },
    { id: 'clothing', title: 'Clothing', stat: `${c.have}/${c.total}`, sub: 'layers ready', need: 'gear' },
    { id: 'care', title: 'Care', stat: String(careDueN), sub: careDueN === 1 ? 'thing due' : careDueN ? 'things due' : '12 care guides', need: 'care' },
    { id: 'shop', title: 'Shop', stat: String(toBuy), sub: toBuy === 1 ? 'thing to buy' : 'things to buy', need: 'gear' },
    { id: 'resorts', title: 'Resorts', stat: String(RESORTS.length), sub: 'resorts and glaciers', need: 'resorts' },
  ]
  // Tailored: only what they chose up front; the rest is under Discover and More.
  const tiles = allTiles.filter((t) => wants(p, t.need))
  const start = START.filter((x) => x.need.some((n) => wants(p, n)))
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

      <nav className="quick" aria-label="Start here">
        {start.map((x) => (
          <a key={x.to} href={`#${x.to}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{x.icon}</svg>
            <b>{x.title}</b>
            <span>{x.sub}</span>
          </a>
        ))}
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
            {others.map((i) => <a key={i} className="tag discover" href={`#${i}`}>{INTERESTS[i].ico} {INTERESTS[i].title}</a>)}
          </div>
        </section>
      )}
    </>
  )
}
