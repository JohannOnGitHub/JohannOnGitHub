// Home: a greeting over the mountains, the ways to start, and the feed of what other skiers share.
import { useMemo, type ReactNode } from 'react'
import { daysBetween, today } from '../components/ui'
import { resortById } from '../data/resorts'
import { live, useStore } from '../lib/store'
import { visibleTabs } from '../lib/prefs'
import { currentSeason, seasonOf } from './Log'
import { FeedSection } from './Feed'

/** The four things Ski Base is for, in the same order as the welcome screens. */
const START: { to: string; tab: string; title: string; sub: string; icon: ReactNode }[] = [
  { to: 'trips', tab: 'trips', title: 'Plan a trip', sub: 'Find your next mountain and look forward to it', icon: <path d="M2.500 20 9 8l4 7 2.500-4 6 9zM17 2.500c-1.700 0-3 1.300-3 2.900 0 2 3 4.600 3 4.600s3-2.600 3-4.600c0-1.600-1.300-2.900-3-2.900z" /> },
  { to: 'log', tab: 'log', title: 'Log a day', sub: 'Keep the days you never want to forget', icon: <path d="M4 5.500h16V20H4zM4 10h16M8 3v4M16 3v4M8.500 15l2.500 2.300 4.500-4.600" /> },
  { to: 'valley', tab: 'valley', title: 'Level up', sub: 'Develop your skiing and keep track of your progress', icon: <path d="M7.500 3.500h9V10a4.500 4.500 0 0 1-9 0zM7.500 5.500H4c0 3 1.300 5 3.800 5.300M16.500 5.500H20c0 3-1.300 5-3.800 5.300M12 14.500V18M8 20.500h8M9.500 18h5" /> },
  { to: 'gear', tab: 'kit', title: 'Check your kit', sub: 'Have everything ready when the snow is good', icon: <path d="M6.500 21V7c0-2.400 1-4 2.200-4.500C10 3 11 4.600 11 7v14zM13 21V7c0-2.400 1-4 2.200-4.500 1.300.5 2.300 2.100 2.300 4.500v14zM6.500 12.500H11M6.500 16H11M13 12.500h4.500M13 16h4.500" /> },
]

export default function Home(_: { go: (h: string) => void }) {
  const s = useStore((x) => x)
  const p = useMemo(() => live(s.profile)[0], [s.profile])
  const days = useMemo(() => live(s.days), [s.days])
  const now = today()
  const trips = useMemo(() => live(s.trips).filter((t) => t.end >= now).sort((a, b) => a.start.localeCompare(b.start)), [s.trips, now])
  const season = currentSeason()
  const inSeason = days.filter((d) => seasonOf(d.date) === season).length
  const next = trips[0]
  const nextR = next && resortById(next.resortId)
  const until = next ? daysBetween(now, next.start) : 0
  const hour = new Date().getHours()
  const hello = hour < 5 ? 'Good night' : hour < 11 ? 'Good morning' : hour < 18 ? 'Hi' : 'Good evening'
  // The shortcuts follow the tab bar: a card for each of these sections that has a tab.
  const tabs = visibleTabs(p).map((t) => t.id)
  const start = START.filter((x) => tabs.includes(x.tab))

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

      {/* The feed: what other skiers share. */}
      <FeedSection />
    </>
  )
}
