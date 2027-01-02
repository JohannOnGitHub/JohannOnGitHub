// First run (and "Personalise" later): a welcome, then four quick questions. The answers
// decide which sections are up front; nothing is locked away (see the More tab).
import { useMemo, useState } from 'react'
import { HomePicker, homeFields } from '../components/HomePicker'
import { Scene, type Place } from '../components/Scene'
import { Skier, SKIER_BOX } from '../components/Skier'
import type { Worn } from '../data/wardrobe'
import { toast } from '../components/ui'
import { INTERESTS } from '../lib/prefs'
import { importJson, live, upsert, useStore } from '../lib/store'
import type { Interest, Profile, SkiType } from '../lib/types'
import { LEVELS } from './Profile'

const STYLES: Record<SkiType, { title: string; text: string; ico: string }> = {
  piste: { title: 'Piste', text: 'Groomers, carving, speed', ico: '⛷' },
  freeride: { title: 'Freeride', text: 'Powder, trees, steeps, cliffs', ico: '❄' },
  park: { title: 'Park and freestyle', text: 'Jumps, rails, tricks', ico: '🤸' },
  touring: { title: 'Touring', text: 'Skinning up, skiing down', ico: '⛰' },
}
const COMPANY: Record<NonNullable<Profile['company']>, { title: string; text: string; ico: string }> = {
  solo: { title: 'Mostly on my own', text: '', ico: '🙋' },
  friends: { title: 'With friends', text: '', ico: '👯' },
  family: { title: 'With family and kids', text: 'Family-friendly resorts and kid stuff up front', ico: '👨‍👩‍👧' },
}
// The skier in the pictures, as he could look a few levels in.
const STAR: Worn = {
  head: 'helmet', eyes: 'mirror', face: 'gaiter', hair: 'short', jacket: 'retro', print: 'plain', pants: 'wide', skis: 'powder', friend: 'dog', aura: 'none',
  extras: [], skin: '#dba380', number: 0, runs: 0, colors: { head: 'black', jacket: 'blue', accent: 'orange', pants: 'sand', skis: 'orange', gloves: 'grey' },
}

const SCENES: Place[] = ['montblanc', 'eyssina', 'tarentaise', 'are', 'ecrins']

export default function Onboarding({ again = false, update = false }: { again?: boolean; update?: boolean }) {
  const all = useStore((s) => s.profile)
  const p = useMemo(() => live(all)[0], [all])
  const [step, setStep] = useState(again ? 1 : 0)
  if (!p) return null
  const set = (x: Partial<Profile>) => upsert('profile', { ...p, ...x })
  const interests = p.interests ?? []
  const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])
  const finish = () => {
    set({ onboarded: true, interests: interests.length ? interests : (Object.keys(INTERESTS) as Interest[]), pinned: [], unpinned: [], tourDone: false, seenUpdate: 1 })
    location.hash = 'home'
  }
  const last = 4
  const canNext = step === 1 ? p.styles.length > 0 : step === 2 ? interests.length > 0 : true

  return (
    <div className="quiz" role="region" aria-label="Set up Ski Base">
      <Scene key={step} place={SCENES[step]} className="quiz-scene" snow caption={false} />
      <div className="quiz-card">
        {step > 0 && <div className="quiz-progress" aria-label={`Question ${step} of ${last}`}>{Array.from({ length: last }, (_, k) => <i key={k} className={k < step ? 'on' : ''} />)}</div>}

        {step === 0 && (
          <>
            <div className="quiz-hero" aria-hidden="true">
      <div className="onb-hero">
        <svg viewBox={SKIER_BOX}><Skier worn={STAR} /></svg>
        <span className="onb-tag" style={{ left: 0, top: '12%' }}>✈ Trip in 12 days</span>
        <span className="onb-tag" style={{ right: 0, top: '28%' }}>✎ 23 days skied</span>
        <span className="onb-tag" style={{ left: 0, top: '52%' }}>★ Level 4</span>
        <span className="onb-tag" style={{ right: 0, top: '66%' }}>✓ Kit ready</span>
      </div>
            </div>
            {update ? (
              <>
                <div className="hero-eyebrow">Ski Base has been updated</div>
                <h1>Make it yours</h1>
                <p>Four quick questions, and the app puts what you care about first. Everything you've saved stays exactly as it is.</p>
                <ul className="quiz-new">
                  <li><b>Your own tab bar</b> with the sections you use; the rest is under More</li>
                  <li><b>Skills</b> has its own tab: level up, unlock titles and gear for your skier</li>
                  <li><b>Feed</b>: share days and skills with other skiers and comment on theirs</li>
                </ul>
                <button type="button" className="login-go" onClick={() => setStep(1)}>Let’s go</button>
                <button type="button" className="link" onClick={() => set({ seenUpdate: 1 })}>Not now, keep everything as it is</button>
              </>
            ) : (
              <>
            <div className="hero-eyebrow">Welcome to Ski Base</div>
            <h1>Let’s make it yours</h1>
            <p>Trips, days, skills and gear in one place. Four quick questions, and the app shows what matters to you first. You can always open the rest later.</p>
            <button type="button" className="login-go" onClick={() => { set({ styles: [] }); setStep(1) }}>Start</button>
            <label className="small onb-import">
              Moving from another device? <u>Import a Ski Base backup</u>
              <input type="file" accept="application/json" hidden onChange={async (e) => {
                const f = e.target.files?.[0]
                if (!f) return
                if (importJson(await f.text(), true)) { toast('Backup imported'); set({ onboarded: true }); location.hash = 'home' } else toast('That file is not a Ski Base backup')
              }} />
            </label>
              </>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <h1>What do you ski?</h1>
            <p>Pick all that apply. Your favourite first.</p>
            <div className="quiz-options">
              {(Object.keys(STYLES) as SkiType[]).map((k) => (
                <button key={k} type="button" className="quiz-opt" aria-pressed={p.styles.includes(k)} onClick={() => set({ styles: toggle(p.styles, k) })}>
                  <span className="quiz-ico" aria-hidden="true">{STYLES[k].ico}</span>
                  <span><b>{STYLES[k].title}</b><small>{STYLES[k].text}</small></span>
                  {p.styles[0] === k && p.styles.length > 1 && <span className="tag">Favourite</span>}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1>What do you want Ski Base for?</h1>
            <p>These go up front. The rest stays one tap away under More.</p>
            <div className="quiz-options">
              {(Object.keys(INTERESTS) as Interest[]).map((k) => (
                <button key={k} type="button" className="quiz-opt" aria-pressed={interests.includes(k)} onClick={() => set({ interests: toggle(interests, k) })}>
                  <span className="quiz-ico" aria-hidden="true">{INTERESTS[k].ico}</span>
                  <span><b>{INTERESTS[k].title}</b><small>{INTERESTS[k].text}</small></span>
                </button>
              ))}
            </div>
            <button type="button" className="link" onClick={() => set({ interests: Object.keys(INTERESTS) as Interest[] })}>I want all of it</button>
          </>
        )}

        {step === 3 && (
          <>
            <h1>Who do you usually ski with?</h1>
            <div className="quiz-options">
              {(Object.keys(COMPANY) as NonNullable<Profile['company']>[]).map((k) => (
                <button key={k} type="button" className="quiz-opt" aria-pressed={p.company === k} onClick={() => set({ company: k })}>
                  <span className="quiz-ico" aria-hidden="true">{COMPANY[k].ico}</span>
                  <span><b>{COMPANY[k].title}</b>{COMPANY[k].text && <small>{COMPANY[k].text}</small>}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 4 && (
          <div className="quiz-form">
            <h1>About you</h1>
            <div className="field"><label className="label" htmlFor="o-name">First name</label><input id="o-name" autoComplete="given-name" value={p.name ?? ''} onChange={(e) => set({ name: e.target.value })} /></div>
            <div className="field">
              <label className="label" htmlFor="o-home">Home town</label>
              <HomePicker id="o-home" value={p.home} onPick={(x) => set(homeFields(x))} />
              <span className="small muted">Distances and travel options start from here.</span>
            </div>
            <div className="field"><label className="label" htmlFor="o-level">Level</label>
              <select id="o-level" value={p.level} onChange={(e) => set({ level: e.target.value })}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
            </div>
          </div>
        )}

        {step > 0 && (
          <div className="quiz-nav">
            <button type="button" className="link" onClick={() => (step === 1 && again ? (location.hash = 'more') : setStep(step - 1))}>Back</button>
            {step < last
              ? <button type="button" onClick={() => setStep(step + 1)} disabled={!canNext}>{canNext ? 'Next' : step === 1 ? 'Pick at least one' : 'Pick at least one'}</button>
              : <button type="button" className="login-go" onClick={finish}>{again ? 'Save' : 'Start skiing'}</button>}
          </div>
        )}
      </div>
    </div>
  )
}
