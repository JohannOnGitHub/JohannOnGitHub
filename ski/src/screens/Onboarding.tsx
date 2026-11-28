// First-run slideshow: what Ski Base does, one drawn mountain per slide, then a short
// set-up (name, home town, level). Slides scroll sideways with the finger (scroll snap).
import { useEffect, useMemo, useRef, useState } from 'react'
import { HomePicker, homeFields } from '../components/HomePicker'
import { Scene, type Place } from '../components/Scene'
import { Chips, SKI_TYPE, toast } from '../components/ui'
import { importJson, live, upsert, useStore } from '../lib/store'
import type { Profile } from '../lib/types'
import { LEVELS } from './Profile'

const SLIDES: { place: Place; eyebrow: string; title: string; text: string; points: string[] }[] = [
  { place: 'montblanc', eyebrow: 'Welcome', title: 'Your skiing, in one place', text: 'Trips, snow, gear and every day on the mountain, on your phone and your computer.', points: ['Private to your account', 'Free for friends'] },
  { place: 'tarentaise', eyebrow: 'Trips', title: 'Plan the trip, door to lift', text: 'Pick a resort and dates. You get the fastest ways there from your home by plane, train, car or bus, and what to pack.', points: ['Forecast and avalanche level for each day', 'Mark travel and rest days'] },
  { place: 'eyssina', eyebrow: 'Log', title: 'Remember every day', text: 'Log where you skied, the snow, the light, a highlight and your photos. Count your season and keep your records.', points: ['Days by piste, freeride, park and touring', 'Top speed, best trick, achievements'] },
  { place: 'ecrins', eyebrow: 'Gear and clothing', title: 'Ready for any day', text: 'Tick off what you own for park, freeride and touring, and which layers you have for cold, storm or spring snow.', points: ['See what is missing at a glance', 'Swipe an item left to remove it'] },
  { place: 'are', eyebrow: 'Shop', title: 'Buy the right thing', text: 'What is missing or worn out becomes a shopping list, with the top picks from European ski tests for each item.', points: ['Fall-Line, Skipass, Freeride.se, Downdays and more', 'Links to the brand'] },
  { place: 'riksgransen', eyebrow: 'Resorts', title: 'Find your next mountain', text: 'Close to a hundred resorts and glaciers in the Alps and the Nordics. Filter by kind of skiing and average snow depth.', points: ['Distance from your home', 'Five seasons of snow history'] },
]

export default function Onboarding() {
  const all = useStore((s) => s.profile)
  const p = useMemo(() => live(all)[0], [all])
  const track = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const n = SLIDES.length + 1
  useEffect(() => {
    const el = track.current
    if (!el) return
    const on = () => setI(Math.round(el.scrollLeft / el.clientWidth))
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [])
  const to = (k: number) => track.current?.scrollTo({ left: k * track.current.clientWidth, behavior: 'smooth' })
  if (!p) return null
  const set = (x: Partial<Profile>) => upsert('profile', { ...p, ...x })
  const finish = () => {
    set({ onboarded: true })
    location.hash = 'home'
  }

  return (
    <div className="onb" role="region" aria-roledescription="carousel" aria-label="Welcome to Ski Base">
      <div className="onb-track" ref={track}>
        {SLIDES.map((s, k) => (
          <section key={s.title} className="onb-slide" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`}>
            <Scene place={s.place} className="onb-scene" snow={k === i} caption />
            <div className="onb-text">
              <div className="hero-eyebrow">{s.eyebrow}</div>
              <h1>{s.title}</h1>
              <p>{s.text}</p>
              <ul>{s.points.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </section>
        ))}
        <section className="onb-slide onb-setup" aria-roledescription="slide" aria-label={`${n} of ${n}`}>
          <Scene place="montblanc" className="onb-scene" caption={false} />
          <div className="onb-text onb-form">
            <div className="hero-eyebrow">Last step</div>
            <h1>About you</h1>
            <div className="field"><label className="label" htmlFor="o-name">First name</label><input id="o-name" autoComplete="given-name" value={p.name ?? ''} onChange={(e) => set({ name: e.target.value })} /></div>
            <div className="field">
              <label className="label" htmlFor="o-home">Home town</label>
              <HomePicker id="o-home" value={p.home} onPick={(x) => set(homeFields(x))} />
              <span className="small">Distances and travel options start from here.</span>
            </div>
            <div className="field"><label className="label" htmlFor="o-level">Level</label>
              <select id="o-level" value={p.level} onChange={(e) => set({ level: e.target.value })}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
            </div>
            <div className="field"><span className="label">What you ski</span>
              <Chips label="What you ski" options={SKI_TYPE} value={p.styles} onToggle={(t) => set({ styles: p.styles.includes(t) ? p.styles.filter((x) => x !== t) : [...p.styles, t] })} />
            </div>
            <button type="button" className="login-go" onClick={finish}>Start skiing</button>
            <label className="small onb-import">
              Moving from another device? <u>Import a Ski Base backup</u>
              <input type="file" accept="application/json" hidden onChange={async (e) => {
                const f = e.target.files?.[0]
                if (!f) return
                if (importJson(await f.text(), true)) { toast('Backup imported'); finish() } else toast('That file is not a Ski Base backup')
              }} />
            </label>
          </div>
        </section>
      </div>
      <div className="onb-nav">
        <button type="button" className="link onb-skip" onClick={() => to(n - 1)} style={{ visibility: i < n - 1 ? 'visible' : 'hidden' }}>Skip</button>
        <div className="onb-dots" role="tablist" aria-label="Slides">
          {Array.from({ length: n }, (_, k) => <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={`Slide ${k + 1}`} onClick={() => to(k)} />)}
        </div>
        <button type="button" className="onb-next" onClick={() => to(Math.min(n - 1, i + 1))} style={{ visibility: i < n - 1 ? 'visible' : 'hidden' }}>Next</button>
      </div>
    </div>
  )
}
