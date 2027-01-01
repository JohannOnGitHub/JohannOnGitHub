// First run: five messages (what Ski Base is, trips, log, masteries, kit), each showing a small
// example from the app, then a short set-up (name, home town, level). Slides scroll sideways.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { HomePicker, homeFields } from '../components/HomePicker'
import { MountainWorld } from '../components/MountainWorld'
import { Scene, type Place } from '../components/Scene'
import { Skier, SKIER_BOX } from '../components/Skier'
import { Chips, SKI_TYPE, toast } from '../components/ui'
import type { Worn } from '../data/wardrobe'
import { importJson, live, upsert, useStore } from '../lib/store'
import type { Profile } from '../lib/types'
import { LEVELS } from './Profile'

// The skier in the pictures, as he could look a few levels in.
const STAR: Worn = {
  head: 'helmet', eyes: 'mirror', face: 'gaiter', hair: 'short', jacket: 'retro', print: 'plain', pants: 'wide', skis: 'powder', friend: 'dog', aura: 'none',
  extras: [], skin: '#dba380', number: 0, runs: 0, colors: { head: 'black', jacket: 'blue', accent: 'orange', pants: 'sand', skis: 'orange', gloves: 'grey' },
}

const SLIDES: { place: Place; eyebrow: string; title: string; text: string; art: ReactNode }[] = [
  {
    place: 'montblanc', eyebrow: 'Welcome to Ski Base', title: 'Your whole ski life in one place', text: 'Trips, days, skills and gear. Private to your account, on your phone and computer.',
    art: (
      <div className="onb-hero">
        <svg viewBox={SKIER_BOX}><Skier worn={STAR} /></svg>
        <span className="onb-tag" style={{ left: 0, top: '12%' }}>✈ Trip in 12 days</span>
        <span className="onb-tag" style={{ right: 0, top: '28%' }}>✎ 23 days skied</span>
        <span className="onb-tag" style={{ left: 0, top: '52%' }}>★ Level 4</span>
        <span className="onb-tag" style={{ right: 0, top: '66%' }}>✓ Kit ready</span>
      </div>
    ),
  },
  {
    place: 'tarentaise', eyebrow: 'Trips', title: 'Plan it from door to lift', text: 'Find a resort by snow and distance. Then get ways to travel, the forecast and a packing list.',
    art: (
      <div className="onb-card">
        <div className="onb-row"><span className="onb-big">12<small>days to go</small></span><span><b>Val Thorens</b><small>🇫🇷 6 ski days</small></span></div>
        <div className="onb-week">{[['Mon', '☀️', '−4°'], ['Tue', '🌨️', '20 cm'], ['Wed', '🌨️', '15 cm'], ['Thu', '⛅', '−7°'], ['Fri', '☀️', '−5°']].map(([d, i, t]) => <span key={d}><small>{d}</small>{i}<b>{t}</b></span>)}</div>
        <div className="onb-line"><span>🚆 Train, car, plane or bus</span></div>
        <div className="onb-line"><span>🎒 Packing list</span><b>18 of 21</b></div>
      </div>
    ),
  },
  {
    place: 'eyssina', eyebrow: 'Log', title: 'Remember every day on snow', text: 'Save the snow, the best run and your photos. Your seasons and records add up by themselves.',
    art: (
      <div className="onb-card">
        <Scene place="ecrins" className="onb-photo" caption={false} />
        <div className="onb-row"><span><b>First tracks in the trees</b><small>Saturday · Freeride · Powder</small></span></div>
        <div className="onb-stats"><span><b>23</b><small>days</small></span><span><b>7</b><small>resorts</small></span><span><b>84</b><small>km/h top speed</small></span></div>
      </div>
    ),
  },
  {
    place: 'riksgransen', eyebrow: 'Masteries', title: 'Ski it, log it, level up', text: 'Earn XP for what you can do, from your first carve to a 900. Grow your mountain and dress your skier.',
    art: (
      <div className="onb-card onb-world">
        <MountainWorld levels={{ piste: 3, freeride: 3, freestyle: 4, touring: 2, care: 2 }} worn={STAR} label="A mountain and a skier a few levels in" />
        <div className="onb-line"><span>★ <b>Trick Machine</b></span><span className="xp">+85 XP</span></div>
      </div>
    ),
  },
  {
    place: 'are', eyebrow: 'Kit', title: 'Know your kit is ready', text: 'Tick off what you own. See what is missing, what to buy and when your skis need care.',
    art: (
      <div className="onb-card">
        {[['Boots', 'Ready', 'ok'], ['Skis', 'Time to wax', 'due'], ['Avalanche beacon', 'Ready', 'ok'], ['Warm gloves', 'To buy', 'buy']].map(([n, t, c]) => <div key={n} className="onb-line"><span>{n}</span><b className={`onb-state ${c}`}>{t}</b></div>)}
      </div>
    ),
  },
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
            <Scene place={s.place} className="onb-scene" snow={k === i} caption={false} />
            <div className={`onb-art${k === i ? ' on' : ''}`} aria-hidden="true">{s.art}</div>
            <div className="onb-text">
              <div className="hero-eyebrow">{s.eyebrow}</div>
              <h1>{s.title}</h1>
              <p>{s.text}</p>
            </div>
          </section>
        ))}
        <section className="onb-slide onb-setup" aria-roledescription="slide" aria-label={`${n} of ${n}`}>
          <Scene place="montblanc" className="onb-scene" caption={false} />
          <div className="onb-text onb-form">
            <div className="hero-eyebrow">Your turn</div>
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
        <button type="button" className="onb-next" onClick={() => to(Math.min(n - 1, i + 1))} style={{ visibility: i < n - 1 ? 'visible' : 'hidden' }}>{i === n - 2 ? 'Set up' : 'Next'}</button>
      </div>
    </div>
  )
}
