import { useEffect, useMemo, useState } from 'react'
import { STATUS, toast } from '../components/ui'
import { CONDITIONS } from '../data/templates'
import { ARTIFACT, watchCollection } from '../lib/artifactDb'
import { live, newId, upsert, useStore } from '../lib/store'
import { Swipe } from '../components/Swipe'
import type { ClothingItem, GearItem, Status } from '../lib/types'
import { listOf } from '../lib/careLog'
import { DISCIPLINES } from './Gear'
import { LAYERS } from './Clothing'
import { KIT_PAGES, SubNav } from '../components/SubNav'
import { ensurePicks, picksKey, type Picks } from '../lib/research'


/** The review sites the picks are drawn from: European first, then international. */
export const REVIEW_SOURCES: { name: string; url: string; what: string; europe: boolean }[] = [
  { name: 'Fall-Line', url: 'https://www.fall-line.co.uk/', what: 'UK ski magazine: 500+ products tested each season', europe: true },
  { name: 'PlanetSKI', url: 'https://planetski.eu/', what: 'European ski news site with regular gear reviews', europe: true },
  { name: 'ALPIN', url: 'https://www.alpin.de/', what: 'German mountain magazine with lab and field tests', europe: true },
  { name: 'Skipass', url: 'https://www.skipass.com/', what: 'French ski site with thousands of user-rated gear tests', europe: true },
  { name: 'PisteHors', url: 'https://pistehors.com/', what: 'French off-piste site with gear and avalanche guides', europe: true },
  { name: 'Downdays', url: 'https://www.downdays.eu/', what: 'European freeride and park gear tests', europe: true },
  { name: 'Freeride', url: 'https://www.freeride.se/', what: 'Swedish gear database, test pilots and forum', europe: true },
  { name: 'Åka Skidor', url: 'https://www.akaskidor.se/', what: 'Swedish ski magazine with gear guides', europe: true },
  { name: 'Fri Flyt', url: 'https://www.friflyt.no/', what: 'Norwegian freeride and touring gear tests', europe: true },
  { name: 'Blister', url: 'https://blisterreview.com/', what: 'In-depth long-term reviews', europe: false },
  { name: 'OutdoorGearLab', url: 'https://www.outdoorgearlab.com/', what: 'Side-by-side lab and field tests', europe: false },
  { name: 'Freeskier', url: 'https://www.freeskier.com/', what: 'Annual Buyer\'s Guide, freeride and park focus', europe: false },
  { name: 'Newschoolers', url: 'https://www.newschoolers.com/', what: 'Park and freeride gear database and forum', europe: false },
  { name: 'Ski Magazine', url: 'https://www.skimag.com/', what: 'Large annual ski test', europe: false },
  { name: 'Switchback Travel', url: 'https://www.switchbacktravel.com/', what: 'Buying guides with comparison tables', europe: false },
  { name: 'GearJunkie', url: 'https://gearjunkie.com/', what: 'Tested "best of" lists', europe: false },
]

type Row = { id: string; kind: 'gear' | 'clothing'; name: string; model: string; status: 'missing' | 'upgrade' | 'ordered'; essential: boolean; purpose: string[]; key: string; src: GearItem | ClothingItem }

export default function Shop() {
  const gearAll = useStore((s) => s.gear)
  const clothesAll = useStore((s) => s.clothing)
  const [filter, setFilter] = useState<'all' | 'essentials' | 'gear' | 'clothing'>('all')
  const [picks, setPicks] = useState<Map<string, Picks> | null>(null)
  const [picksError, setPicksError] = useState<string | null>(null)
  useEffect(() => {
    if (ARTIFACT) return watchCollection<Omit<Picks, 'id'>>('picks', (rows, err) => {
      if (rows) setPicks(new Map(rows.map((r) => [r.id, r as Picks])))
      else setPicksError(err ?? null)
    })
    // Website: the researched picks ship with the site.
    fetch('/picks.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then(
      (j: Record<string, Picks>) => setPicks(new Map(Object.entries(j))),
      () => setPicksError('Picks could not be loaded. Reload the page.'),
    )
  }, [])

  const [rows, ordered] = useMemo<[Row[], Row[]]>(() => {
    const on = (x: { status: string }) => x.status === 'missing' || x.status === 'upgrade' || x.status === 'ordered'
    const g = live(gearAll).filter(on).map<Row>((x) => ({
      id: x.id, kind: 'gear', name: x.slot, model: x.model, status: x.status as Row['status'], essential: x.essential,
      purpose: [listOf(x) === 'shared' ? 'Any skiing' : DISCIPLINES[listOf(x)]], key: picksKey(x.slot), src: x,
    }))
    const c = live(clothesAll).filter(on).map<Row>((x) => ({
      id: x.id, kind: 'clothing', name: x.name, model: x.model, status: x.status as Row['status'], essential: false,
      purpose: x.conditions.map((k) => CONDITIONS[k].name), key: picksKey(x.name), src: x,
    }))
    const all = [...g.sort((a, b) => Number(b.essential) - Number(a.essential)), ...c]
    return [all.filter((r) => r.status !== 'ordered'), all.filter((r) => r.status === 'ordered')]
  }, [gearAll, clothesAll])
  const [name, setName] = useState('')
  const [kind, setKind] = useState<'gear' | 'clothing'>('gear')
  const add = () => {
    if (!name.trim()) return
    if (kind === 'gear') upsert('gear', { id: newId('g'), updatedAt: 0, discipline: 'shared', slot: name.trim(), model: '', status: 'missing', essential: false, note: '' })
    else upsert('clothing', { id: newId('c'), updatedAt: 0, layer: 'extra', name: name.trim(), model: '', status: 'missing', conditions: ['normal'], note: '' } as ClothingItem)
    toast(`${name.trim()} added to your list`); setName('')
  }
  const notNeeded = (r: Row) => {
    const before = r.src
    if (r.kind === 'gear') upsert('gear', { ...(r.src as GearItem), status: 'na' })
    else upsert('clothing', { ...(r.src as ClothingItem), status: 'na' })
    toast(`${r.name} taken off your list`, () => (r.kind === 'gear' ? upsert('gear', before as GearItem) : upsert('clothing', before as ClothingItem)))
  }

  type Filter = 'all' | 'essentials' | 'gear' | 'clothing'
  const count = (f: Filter) => rows.filter((r) => f === 'all' || (f === 'essentials' ? r.essential : r.kind === f)).length
  const CARDS: { id: Filter; title: string; sub: string }[] = [
    { id: 'all', title: 'Everything', sub: `${rows.filter((r) => r.status === 'upgrade').length} to replace` },
    { id: 'essentials', title: 'Essentials', sub: count('essentials') ? 'Get these first' : 'None missing' },
    { id: 'gear', title: 'Gear', sub: 'By kind of skiing' },
    { id: 'clothing', title: 'Clothing', sub: 'By layer' },
  ]
  const f = filter as Filter
  // Groups: essentials first, then gear by kind of skiing, then clothing by layer.
  const groups: { title: string; rows: Row[] }[] = []
  if (f === 'all' || f === 'essentials' || f === 'gear') {
    const ess = rows.filter((r) => r.essential)
    if (ess.length && f !== 'gear') groups.push({ title: 'Essentials', rows: ess })
    if (f !== 'essentials') {
      for (const d of Object.keys(DISCIPLINES) as (keyof typeof DISCIPLINES)[]) {
        const g = rows.filter((r) => r.kind === 'gear' && listOf(r.src as GearItem) === d && (f === 'gear' || !r.essential))
        if (g.length) groups.push({ title: d === 'care' ? 'Care · Tools and wax' : `Gear · ${DISCIPLINES[d]}`, rows: g })
      }
    }
  }
  if (f === 'all' || f === 'clothing') {
    for (const l of Object.keys(LAYERS) as ClothingItem['layer'][]) {
      const c = rows.filter((r) => r.kind === 'clothing' && (r.src as ClothingItem).layer === l)
      if (c.length) groups.push({ title: `Clothing · ${LAYERS[l]}`, rows: c })
    }
  }

  return (
    <>
      <div className="head">
        <div>
          <div className="label">To buy</div>
          <h1>Shopping list</h1>
          <p>Everything you marked Missing or Replace. Tap Picks for the best-reviewed options, Ordered when it's on its way, Bought when it's yours; swipe left if you don't need it.</p>
        </div>
      </div>
      <SubNav label="Kit" items={KIT_PAGES} current="shop" />

      <div className="kit-cards">
        {CARDS.map((c) => (
          <button key={c.id} type="button" className="kit-card" aria-pressed={f === c.id} onClick={() => setFilter(c.id as typeof filter)}>
            <span className="between" style={{ width: '100%' }}><b>{c.title}</b><span className="num">{count(c.id)}</span></span>
            <span className="small muted">{c.sub}</span>
          </button>
        ))}
      </div>

      {ordered.length > 0 && (
        <section className="panel">
          <div className="between"><h2>On its way</h2><span className="small muted">{ordered.length} {ordered.length === 1 ? 'item' : 'items'}</span></div>
          <div className="list">
            {ordered.map((r) => <Swipe key={r.id} label="Not needed" onDelete={() => notNeeded(r)}><ShopItem r={r} picksError={null} loaded={false} /></Swipe>)}
          </div>
        </section>
      )}

      <section className="panel">
        <div className="between">
          <h2>{CARDS.find((c) => c.id === f)!.title}</h2>
          <span className="small muted">{count(f)} {count(f) === 1 ? 'item' : 'items'}</span>
        </div>
        {groups.length ? groups.map((g) => (
          <div key={g.title} className="stack" style={{ gap: 0 }}>
            <div className="label" style={{ marginTop: 6 }}>{g.title}</div>
            <div className="list">
              {g.rows.map((r) => (
                <Swipe key={r.id} label="Not needed" onDelete={() => notNeeded(r)}>
                  <ShopItem r={r} picks={picks?.get(r.key)} picksError={picksError} loaded={picks !== null} />
                </Swipe>
              ))}
            </div>
          </div>
        )) : (
          <div className="empty"><h3>Nothing to buy here</h3><p>Mark items as Missing or Replace on the Gear and Clothing pages, or add one below.</p></div>
        )}
        <form className="row" onSubmit={(e) => { e.preventDefault(); add() }}>
          <input aria-label="Item to buy" placeholder="Add something to buy" value={name} onChange={(e) => setName(e.target.value)} style={{ flex: '1 1 200px', width: 'auto' }} />
          <select aria-label="Kind" value={kind} onChange={(e) => setKind(e.target.value as 'gear' | 'clothing')} style={{ width: 'auto' }}>
            <option value="gear">Gear</option><option value="clothing">Clothing</option>
          </select>
          <button type="submit">Add</button>
        </form>
      </section>

      <details className="panel sources">
        <summary><b>Where the picks come from</b></summary>
        <p className="small muted">Picks are for skiers in Europe: European tests come first, international tests fill the gaps, and brands that are hard to buy in Europe are left out. Each pick shows which sites rated it; picks without a site are well-known options no test covered.</p>
        {[true, false].map((eu) => (
          <div key={String(eu)} className="stack" style={{ gap: 0 }}>
            <span className="label">{eu ? 'European sources' : 'International sources'}</span>
            <div className="list">
              {REVIEW_SOURCES.filter((x) => x.europe === eu).map((x) => (
                <div key={x.name} className="item">
                  <div><a className="name" href={x.url} target="_blank" rel="noreferrer">{x.name} ↗</a><div className="sub">{x.what}</div></div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </details>
    </>
  )
}

function ShopItem({ r, picks: saved, picksError, loaded }: { r: Row; picks?: Picks; picksError: string | null; loaded: boolean }) {
  const [open, setOpen] = useState(false)
  const [asked, setAsked] = useState<{ state: 'idle' | 'busy' | 'failed'; picks?: Picks }>({ state: 'idle' })
  const picks = saved ?? asked.picks
  const research = () => {
    setAsked({ state: 'busy' })
    ensurePicks(r.name, r.purpose.join(', ')).then(
      (p) => setAsked(p ? { state: 'idle', picks: p } : { state: 'failed' }),
      () => setAsked({ state: 'failed' }),
    )
  }
  const mark = (status: Status, text: string) => {
    const save = (x: GearItem | ClothingItem) => (r.kind === 'gear' ? upsert('gear', x as GearItem) : upsert('clothing', x as ClothingItem))
    save({ ...r.src, status })
    toast(`${r.name} ${text}`, () => save(r.src))
  }
  const ordered = r.status === 'ordered'
  return (
    <div className="item shop-row">
      <div>
        <div className="name">{r.name}{r.essential && <span className="ess">Essential</span>}</div>
        <div className="sub">
          <span className={`status st-${r.status}`}>{STATUS[r.status]}</span>
          {r.model ? ` ${r.status === 'upgrade' ? 'Current: ' : ''}${r.model}` : r.kind === 'clothing' && r.purpose.length ? ` For ${r.purpose.join(', ').toLowerCase()}` : ''}
        </div>
      </div>
      <div className="controls">
        {!ordered && <button type="button" className={open ? 'shop-btn' : 'shop-btn ghost'} onClick={() => { if (!open && !picks && loaded && asked.state === 'idle') research(); setOpen(!open) }} aria-expanded={open}>
          {open ? 'Hide' : 'Picks'}
        </button>}
        {!ordered && <button type="button" className="shop-btn quiet" onClick={() => mark('ordered', 'marked as ordered')} aria-label={`Ordered ${r.name}`}>Ordered</button>}
        <button type="button" className="shop-btn quiet" onClick={() => mark('have', ordered ? 'marked as arrived' : 'marked as bought')} aria-label={`${ordered ? 'Arrived' : 'Bought'}: ${r.name}`}>{ordered ? '✓ Arrived' : '✓ Bought'}</button>
      </div>
      {open && (<div style={{ gridColumn: '1 / -1' }}>{
        picks ? (
          <div className="stack">
            {picks.note && <p className="small warn">{picks.note}</p>}
            <ol className="picks">
              {picks.items.map((p) => (
                <li key={p.name}>
                  <div className="between">
                    <span><b>{p.brand} {p.name}</b></span>
                    {/^https:\/\//.test(p.url) && <a className="btn ghost" href={p.url} target="_blank" rel="noreferrer">{p.brand} site ↗</a>}
                  </div>
                  <span className="small">{p.why}</span>
                  <span className="small muted">{p.sources.length ? `Rated by ${p.sources.join(', ')}` : 'Not in a published test'}</span>
                </li>
              ))}
            </ol>
            {picks.articles.length > 0 && (
              <p className="small">Read the tests: {picks.articles.map((a, i) => <span key={a.url}>{i > 0 && ' · '}<a href={a.url} target="_blank" rel="noreferrer">{a.source}</a></span>)}</p>
            )}
            <p className="note">
              {picks.generated === 'claude'
                ? `Suggested by Claude from its own knowledge on ${new Date(picks.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, not from a live search of the review sites. Ask Claude in a chat for a fully researched list.`
                : `Researched by Claude from the review sites, ${new Date(picks.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.`} Prices and models change; check the brand site.
            </p>
          </div>
        ) : (
          <div className="stack" style={{ gap: 6 }}>
            <p className="small muted">
              {!loaded ? (picksError ?? 'Loading picks…')
                : asked.state === 'busy' ? 'Claude is finding the best options for this item…'
                : asked.state === 'failed' ? 'Picks could not be found right now.'
                : ARTIFACT ? 'No picks for this item yet.' : 'This item has no researched picks yet. Search the European review sites for tests of it.'}
            </p>
            {loaded && asked.state !== 'busy' && (
              <div className="row">
                {ARTIFACT && <button type="button" className="quiet" onClick={research}>Find picks with Claude</button>}
                <a className="btn ghost" target="_blank" rel="noreferrer" href={reviewSearch(r.name)}>Search the review sites ↗</a>
              </div>
            )}
          </div>
        )
      }</div>)}
    </div>
  )
}

const REVIEW_SITES = ['fall-line.co.uk', 'planetski.eu', 'skipass.com', 'freeride.se', 'downdays.eu', 'alpin.de', 'pistehors.com']
const reviewSearch = (name: string) => `https://www.google.com/search?q=${encodeURIComponent(`${name} test ${REVIEW_SITES.map((x) => `site:${x}`).join(' OR ')}`)}`
