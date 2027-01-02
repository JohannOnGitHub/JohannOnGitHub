// Kit → Care: a workshop of gear-care guides. The hub lists the topics (and what's due from
// your care log); each topic page says when, how, what you need, and when to use a shop.
import { useMemo, useState, type ReactNode } from 'react'
import * as A from '../components/GearArt'
import { KIT_PAGES, SubNav } from '../components/SubNav'
import { toast } from '../components/ui'
import { CARE_TOPICS, topicById, type ArtKey, type CareTopic } from '../data/care'
import { careDue, listOf } from '../lib/careLog'
import { live, newId, upsert, useStore } from '../lib/store'
import type { CondId } from '../lib/types'
import { AddGear, GearRow } from './Gear'
import { GearCareGuide, LayeringGuide, WaxGuide } from './Guides'

const ART: Record<ArtKey, () => ReactNode> = {
  calendar: () => <A.Storage />, wax: () => <A.WaxIron />, edge: () => <A.EdgeTool />, base: () => <A.Scraper />,
  binding: () => <A.Binding />, boot: () => <A.Boot />, skins: () => <A.Skins />, beacon: () => <A.Beacon />,
  helmet: () => <A.Helmet />, layering: () => <A.Shell />, clothes: () => <A.Puffy />, tools: () => <A.Trestles />,
}

export default function Care({ topic }: { topic: string | null }) {
  const t = topicById(topic)
  return t ? <TopicPage t={t} /> : <Hub />
}

function Hub() {
  const gearAll = useStore((s) => s.gear)
  const daysAll = useStore((s) => s.days)
  const tools = useMemo(() => live(gearAll).filter((g) => listOf(g) === 'care'), [gearAll])
  const due = useMemo(() => careDue(live(gearAll), live(daysAll)), [gearAll, daysAll])
  const profiles = useStore((s) => s.profile)
  const styles = live(profiles)[0]?.styles ?? []
  // Guides that matter most for how you ski come first.
  const boost: Record<string, string[]> = { touring: ['skins', 'avalanche', 'bindings'], freeride: ['avalanche', 'base', 'edges'], park: ['edges', 'base', 'boots'], piste: ['wax', 'edges'] }
  const top = [...new Set(styles.flatMap((s) => boost[s] ?? []))]
  const ordered = [...CARE_TOPICS].sort((a, b) => (a.id === 'season' ? -1 : b.id === 'season' ? 1 : 0) || ((top.indexOf(a.id) + 1 || 99) - (top.indexOf(b.id) + 1 || 99)))
  return (
    <>
      <div className="head">
        <div>
          <div className="label">Workshop</div>
          <h1>Care</h1>
          <p>Look after your skis, boots and clothes yourself: when to do what, how, the tools you need and where to get them.</p>
        </div>
      </div>
      <SubNav label="Kit" items={KIT_PAGES} current="care" />

      <section className="panel">
        <div className="between"><h2>Your care log</h2><a className="small" href="#gear">Log care on an item ›</a></div>
        {due.length ? (
          <div className="list">
            {due.map((d) => (
              <div key={d.id} className="item">
                <div>
                  <div className="name">{d.name}</div>
                  <div className="sub">{d.text}</div>
                </div>
                {d.due && <span className="status st-upgrade">Due</span>}
              </div>
            ))}
          </div>
        ) : (
          <p className="small muted">Log when you wax, sharpen or service something: open an item on the Gear page, tap Edit, and add it to its care log. What's due then shows here.</p>
        )}
      </section>

      <section className="panel">
        <div className="between"><h2>Your tools and wax</h2><a className="small" href="#shop">Shopping list →</a></div>
        {tools.length
          ? <div className="list">{tools.map((g) => <GearRow key={g.id} g={g} showDiscipline={false} />)}</div>
          : <p className="small muted">Add the wax, scraper, brushes and edge tools you have or need.</p>}
        <AddGear discipline="care" />
      </section>

      <div className="care-grid">
        {ordered.map((c) => (
          <a key={c.id} className="care-card" href={`#care-${c.id}`}>
            <div className="guide-art">{ART[c.art]()}</div>
            <div>
              <h3>{c.title}</h3>
              <p className="small muted">{c.blurb}</p>
              <span className="care-meta"><span className={`care-level lv-${c.level.replace(/\W+/g, '').toLowerCase()}`}>{c.level}</span> · {c.time}</span>
            </div>
          </a>
        ))}
      </div>
    </>
  )
}

function TopicPage({ t }: { t: CareTopic }) {
  const clothesAll = useStore((s) => s.clothing)
  const [cond, setCond] = useState<CondId>('normal')
  const idx = CARE_TOPICS.indexOf(t)
  const next = CARE_TOPICS[(idx + 1) % CARE_TOPICS.length]
  return (
    <>
      <div className="head">
        <div>
          <a className="back-link" href="#care">‹ All care guides</a>
          <h1>{t.title}</h1>
          <p>{t.blurb}</p>
        </div>
      </div>
      <SubNav label="Kit" items={KIT_PAGES} current="care" />

      <div className="care-top">
        <div className="guide-art">{ART[t.art]()}</div>
        <div className="row" style={{ gap: 8 }}>
          <span className={`care-level lv-${t.level.replace(/\W+/g, '').toLowerCase()}`}>{t.level}</span>
          <span className="tag">{t.time}</span>
        </div>
      </div>

      {t.when && (
        <section className="panel">
          <h2>When</h2>
          <ul className="care-list">{t.when.map((w) => <li key={w}>{w}</li>)}</ul>
        </section>
      )}

      {t.custom === 'season' && <GearCareGuide />}
      {t.custom === 'wax' && <WaxGuide />}
      {t.custom === 'layering' && <LayeringGuide items={live(clothesAll)} cond={cond} onCond={setCond} />}

      {t.sections?.map((s) => (
        <section key={s.title} className="panel">
          <h2>{s.title}</h2>
          {s.numbered
            ? <ol className="care-steps">{s.items.map((i) => <li key={i}>{i}</li>)}</ol>
            : <ul className="care-list">{s.items.map((i) => <li key={i}>{i}</li>)}</ul>}
        </section>
      ))}

      {t.tools && <Tools t={t} />}

      {t.shop && (
        <section className="panel">
          <h2>When to go to a ski shop</h2>
          <ul className="care-list">{t.shop.map((s) => <li key={s}>{s}</li>)}</ul>
        </section>
      )}

      <a className="guide-link" href={`#care-${next.id}`}>
        <span className="guide-link-ico" aria-hidden="true">›</span>
        <span><span className="small muted" style={{ display: 'block' }}>Next guide</span><b>{next.title}</b></span>
        <span aria-hidden="true">›</span>
      </a>
    </>
  )
}

/** What you need, with a button to put missing tools on your shopping list. */
function Tools({ t }: { t: CareTopic }) {
  const gearAll = useStore((s) => s.gear)
  const mine = live(gearAll)
  const has = (name: string) => mine.find((g) => g.slot.toLowerCase() === name.toLowerCase())
  const addToList = (name: string) => {
    upsert('gear', { id: newId('g'), updatedAt: 0, discipline: listOf({ discipline: 'shared', slot: name }), slot: name, model: '', status: 'missing', essential: false, note: `For ${t.title.toLowerCase()}` })
    toast(`${name} added to your shopping list`)
  }
  return (
    <section className="panel">
      <div className="between"><h2>What you need</h2><span className="small muted">★ = get this first</span></div>
      <div className="list">
        {t.tools!.map((x) => {
          const own = has(x.name)
          return (
            <div key={x.name} className="item">
              <div>
                <div className="name">{x.essential && <span className="care-star" aria-label="Get this first">★ </span>}{x.name}</div>
                {x.note && <div className="sub">{x.note}</div>}
              </div>
              {own
                ? <a className="small" href={['missing', 'upgrade', 'ordered'].includes(own.status) ? '#shop' : listOf(own) === 'care' ? '#care' : '#gear'}>{own.status === 'ordered' ? 'Ordered' : own.status === 'missing' || own.status === 'upgrade' ? 'On your list' : listOf(own) === 'care' ? 'In your tools' : 'In your gear'}</a>
                : <button type="button" className="quiet" onClick={() => addToList(x.name)}>+ Shopping list</button>}
            </div>
          )
        })}
      </div>
      <p className="note">Where to buy: ski shops (best advice), sports chains, online ski and outdoor stores. See <a href="#care-tools">Your workshop</a>.</p>
    </section>
  )
}
