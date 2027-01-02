// A short first-use tour: dims the page and points at one thing at a time.
import { useEffect, useLayoutEffect, useState } from 'react'
import { visibleTabs } from '../lib/prefs'
import { upsert } from '../lib/store'
import type { Profile } from '../lib/types'

type Step = { target: string; title: string; text: string }

function steps(p: Profile): Step[] {
  const tabs = visibleTabs(p).map((t) => t.label)
  return [
    { target: 'nav.tabs', title: 'Your sections', text: tabs.length ? `You picked ${tabs.length > 1 ? `${tabs.slice(0, -1).join(', ')} and ${tabs[tabs.length - 1]}` : tabs[0]}, so they're in your tab bar. Home shows what's next.` : 'Home shows what\'s next. Open the rest from More.' },
    { target: 'nav.quick', title: 'Shortcuts', text: 'The things you’ll do most, one tap away.' },
    { target: '[data-tab="more"]', title: 'Everything else', text: 'All other parts of Ski Base are under More. Add any of them to your tab bar there, or change your answers.' },
    { target: 'a.me', title: 'Your profile', text: 'Your details, home town and level. Enjoy the mountains!' },
  ]
}

export function Tour({ p }: { p: Profile }) {
  // Wait until the page is drawn before looking for what to point at.
  const [all, setAll] = useState<Step[] | null>(null)
  useEffect(() => {
    const t = setTimeout(() => setAll(steps(p).filter((s) => document.querySelector(s.target))), 500)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const step = all?.[i]
  const done = () => upsert('profile', { ...p, tourDone: true })

  useLayoutEffect(() => {
    if (!step) return
    const el = document.querySelector(step.target) as HTMLElement | null
    if (!el) return
    el.scrollIntoView({ block: 'nearest' })
    const measure = () => setRect(el.getBoundingClientRect())
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, { passive: true })
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure) }
  }, [step])
  useEffect(() => { if (all && !all.length) done() }) // nothing to show
  if (!step || !rect) return null

  const pad = 6
  const below = rect.top + rect.height / 2 < window.innerHeight / 2
  const last = i === all!.length - 1
  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={`Tour, step ${i + 1} of ${all!.length}`}>
      <div className="tour-hole" style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
      <div className="tour-card" style={below ? { top: Math.min(rect.bottom + 14, window.innerHeight - 220) } : { bottom: Math.min(window.innerHeight - rect.top + 14, window.innerHeight - 220) }}>
        <span className="label">{i + 1} of {all!.length}</span>
        <b>{step.title}</b>
        <p>{step.text}</p>
        <div className="between">
          <button type="button" className="link" onClick={done}>Skip tour</button>
          <button type="button" onClick={() => (last ? done() : setI(i + 1))}>{last ? 'Got it' : 'Next'}</button>
        </div>
      </div>
    </div>
  )
}
