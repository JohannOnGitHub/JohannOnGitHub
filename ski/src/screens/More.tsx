// More: every section in one place, so nothing is locked away. Add a section to the tab bar
// or take it off, change your first answers, or replay the tour.
import { useMemo } from 'react'
import { SKI_TYPE, toast } from '../components/ui'
import { INTERESTS, MAIN_TABS, visibleTabs } from '../lib/prefs'
import { live, upsert, useStore } from '../lib/store'
import type { Profile } from '../lib/types'

const PAGES: Record<string, { id: string; title: string }[]> = {
  trips: [{ id: 'trips', title: 'Trips' }],
  log: [{ id: 'log', title: 'Ski days' }],
  valley: [{ id: 'valley', title: 'Skills' }],
  feed: [{ id: 'feed', title: 'Feed' }],
  kit: [{ id: 'gear', title: 'Gear' }, { id: 'clothing', title: 'Clothing' }, { id: 'care', title: 'Care guides' }, { id: 'shop', title: 'Shopping list' }],
  resorts: [{ id: 'resorts', title: 'Resorts and snow' }],
}

export default function More() {
  const all = useStore((s) => s.profile)
  const p = useMemo(() => live(all)[0], [all])
  if (!p) return null
  const set = (x: Partial<Profile>) => upsert('profile', { ...p, ...x })
  const shown = new Set(visibleTabs(p).map((t) => t.id))
  const toggleTab = (id: string, label: string) => {
    const on = shown.has(id)
    const pinned = (p.pinned ?? []).filter((x) => x !== id)
    const unpinned = (p.unpinned ?? []).filter((x) => x !== id)
    set(on ? { pinned, unpinned: [...unpinned, id] } : { pinned: [...pinned, id], unpinned })
    toast(on ? `${label} taken off your tab bar` : `${label} added to your tab bar`)
  }
  const hidden = MAIN_TABS.filter((t) => !shown.has(t.id))

  return (
    <>
      <div className="head head-compact">
        <div>
          <div className="label">Everything</div>
          <h1>More</h1>
          <p className="hide-phone">Every part of Ski Base. Add what you use to your tab bar.</p>
        </div>
      </div>

      {hidden.length > 0 && (
        <section className="panel">
          <h2>Discover</h2>
          <p className="small muted" style={{ margin: 0 }}>Not in your tab bar yet, but one tap away.</p>
          <div className="more-grid">
            {hidden.map((t) => (
              <a key={t.id} className="more-card" href={`#${PAGES[t.id][0].id}`}>
                <span className="quiz-ico" aria-hidden="true">{t.ico}</span>
                <span><b>{t.label}</b><small>{t.text}</small></span>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="panel">
        <h2>All sections</h2>
        <div className="list">
          {MAIN_TABS.map((t) => (
            <div key={t.id} className="item more-row">
              <div>
                <div className="name"><span aria-hidden="true">{t.ico}</span> {t.label}</div>
                <div className="sub more-links">{PAGES[t.id].map((x, i) => <span key={x.id}>{i > 0 && ' · '}<a href={`#${x.id}`}>{x.title}</a></span>)}</div>
              </div>
              <label className="switch">
                <input type="checkbox" checked={shown.has(t.id)} onChange={() => toggleTab(t.id, t.label)} aria-label={`Show ${t.label} in the tab bar`} />
                <span>In tab bar</span>
              </label>
            </div>
          ))}
          <div className="item more-row">
            <div><div className="name"><span aria-hidden="true">☺</span> Profile</div><div className="sub"><a href="#profile">Your details, feet, injuries, backup</a></div></div>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Your answers</h2>
        <p className="small" style={{ margin: 0 }}>
          <b>You ski:</b> {p.styles.length ? p.styles.map((s) => SKI_TYPE[s]).join(', ') : 'not set'}<br />
          <b>Up front:</b> {p.interests ? p.interests.map((i) => INTERESTS[i].title.toLowerCase()).join(', ') : 'everything'}<br />
          {p.company && <><b>With:</b> {p.company === 'family' ? 'family and kids' : p.company === 'friends' ? 'friends' : 'on your own'}</>}
        </p>
        <div className="row">
          <a className="btn" href="#personalise">Change my answers</a>
          <button type="button" className="quiet" onClick={() => { set({ tourDone: false }); location.hash = 'home' }}>Show the tour again</button>
        </div>
      </section>
    </>
  )
}
