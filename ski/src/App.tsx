import { useEffect, useMemo, useRef, useState } from 'react'
import { Scene, SECTION_SCENE } from './components/Scene'
import { Toaster } from './components/ui'
import { FeedbackButton } from './components/Feedback'
import { ARTIFACT } from './lib/artifactDb'
import { CLOUD, useAuth } from './lib/cloud'
import { live, useBackend, useStore } from './lib/store'
import { tidyPlaces } from './lib/places'
import { autoLogTrips } from './lib/autoLog'
import { ensureMember } from './lib/social'
import Clothing from './screens/Clothing'
import Gear from './screens/Gear'
import Home from './screens/Home'
import Log from './screens/Log'
import Login, { Brand } from './screens/Login'
import Me from './screens/Me'
import Onboarding from './screens/Onboarding'
import Resorts from './screens/Resorts'
import Shop from './screens/Shop'
import Trips from './screens/Trips'
import Valley from './screens/Valley'
import Care from './screens/Care'
import { tabOf } from './components/SubNav'
import More from './screens/More'
import Feed from './screens/Feed'
import { Tour } from './components/Tour'
import { visibleTabs, wants } from './lib/prefs'


const readHash = () => location.hash.replace(/^#/, '') || 'home'

export default function App() {
  const auth = useAuth()
  if (CLOUD && auth.state === 'loading') return <Splash />
  if (CLOUD && (auth.state === 'signed-out' || auth.state === 'recovery')) return <Login recovery={auth.state === 'recovery'} />
  return <Shell />
}

function Splash() {
  return (
    <div className="login">
      <Scene place="riksgransen" className="login-scene" snow caption={false} />
      <div className="splash"><Brand /></div>
    </div>
  )
}

function Shell() {
  const [route, setRoute] = useState(readHash)
  useEffect(() => {
    const on = () => {
      setRoute(readHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = (h: string) => {
    location.hash = h
  }
  const backend = useBackend()
  const profiles = useStore((s) => s.profile)
  const profile = useMemo(() => live(profiles)[0], [profiles])
  const tripId = route.startsWith('trip-') ? route.slice(5) : null
  // #plan-<resortId>: the trip form, with that resort filled in (nothing is saved until Save trip)
  const planResort = route.startsWith('plan-') ? route.slice(5) : null
  const section = tripId || planResort ? 'trips' : route === 'kit' ? 'gear' : route.startsWith('care-') ? 'care' : route.startsWith('valley-') ? 'valley' : route
  const tab = tabOf(route)
  const scene = SECTION_SCENE[route] ?? SECTION_SCENE[section] ?? 'montblanc'
  const days = useStore((s) => s.days)
  const myResorts = useStore((s) => s.resorts)
  const tripsAll = useStore((s) => s.trips)
  const ready = backend.state === 'ready' || backend.state === 'local'
  // Once the update welcome starts, it stays until finished or skipped (answers save as you go).
  const updating = useRef(false)
  useEffect(() => {
    if (ready) void tidyPlaces().then(() => autoLogTrips())
  }, [ready, days, myResorts, tripsAll])
  // Everyone is part of the community by default (see lib/social.ts); posts stay opt-in.
  const memberKey = profile && `${profile.onboarded}|${profile.name}|${profile.level}|${profile.styles.join()}|${profile.homeCountry}|${profile.communityOff}`
  useEffect(() => {
    if (CLOUD && ready && profile?.onboarded) void ensureMember(profile)
  }, [ready, memberKey]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!ARTIFACT && (backend.state === 'ready' || backend.state === 'local') && profile && !profile.onboarded) return <Onboarding />
  if (route === 'personalise' && profile) return <Onboarding again />
  // Existing users, once: Ski Base has been updated, make it yours (only preferences change).
  if (!ARTIFACT && ready && profile?.onboarded && !profile.interests && !profile.seenUpdate) updating.current = true
  if (updating.current && profile && !profile.seenUpdate) return <Onboarding update />

  // Tabs follow the first answers; everything else is under More.
  const shown = visibleTabs(profile)
  const TABS = [
    { id: 'home', label: 'Home', ico: '⌂' },
    ...shown,
    { id: 'more', label: 'More', ico: '☰' },
  ]
  // A tab opens on the part you chose: Care rather than Gear.
  const landing = (id: string) => (id === 'kit' && !wants(profile, 'gear') && wants(profile, 'care') ? 'care' : id)
  const tabNow = TABS.some((t) => t.id === tab) ? tab : tab === 'profile' ? 'profile' : 'more'

  // Tapping the section you're in takes you back to its top (and out of a trip to the list).
  const toTop = (e: React.MouseEvent, id: string) => {
    if (route !== id && !(id === 'kit' && route === 'gear')) return
    e.preventDefault()
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  return (
    <>
      <header className="top">
        <div className="top-in">
          <a className="brand-link" href="#home" aria-label="Ski Base home" onClick={(e) => toTop(e, 'home')}><Brand /></a>
          <nav className="tabs" aria-label="Sections">
            {TABS.map((t) => (
              <a key={t.id} href={`#${landing(t.id)}`} aria-current={tabNow === t.id ? 'page' : undefined} onClick={(e) => toTop(e, t.id)} data-tab={t.id}>
                <span className="ico" aria-hidden="true">{t.ico}</span>
                {t.label}
              </a>
            ))}
          </nav>
          <span className="save-state" role="status" aria-live="polite">
            {backend.saving ? 'Saving…' : backend.state === 'offline' ? 'Offline' : ''}
          </span>
          {CLOUD && <FeedbackButton />}
          <a className="me" href="#profile" aria-label="Your profile" aria-current={section === 'profile' ? 'page' : undefined} onClick={(e) => toTop(e, 'profile')}>
            {(profile?.name?.trim()[0] ?? '☺').toUpperCase()}
          </a>
        </div>
      </header>
      <div className="page">
        <div className="page-scene" aria-hidden="true">
          <Scene key={scene} place={scene} snow caption />
        </div>
        <main>
          {backend.state === 'loading' && <div className="banner">Loading your ski data…</div>}
          {(backend.state === 'offline' || backend.state === 'error') && <div className="banner error">{backend.message}</div>}
          {section === 'trips' ? <Trips tripId={tripId} planResort={planResort} go={go} />
            : section === 'log' ? <Log />
            : section === 'valley' ? <Valley open={route.startsWith('valley-') ? route.slice(7) : null} />
            : section === 'gear' ? <Gear />
            : section === 'clothing' ? <Clothing />
            : section === 'care' ? <Care topic={route.startsWith('care-') ? route.slice(5) : null} />
            : section === 'resorts' ? <Resorts go={go} />
            : section === 'shop' ? <Shop />
            : section === 'profile' ? <Me />
            : section === 'more' ? <More />
            : route.startsWith('feed') ? <Feed route={route} />
            : <Home go={go} />}
        </main>
      </div>
      {profile && profile.onboarded && profile.interests && !profile.tourDone && route === 'home' && <Tour p={profile} />}
      <Toaster />
    </>
  )
}
