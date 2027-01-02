import { useMemo, useState } from 'react'
import { STATUS, StatusSelect, toast } from '../components/ui'
import { deleteWithUndo, Swipe } from '../components/Swipe'
import { getState, live, newId, upsert, useStore } from '../lib/store'
import { firstDiscipline } from '../lib/prefs'
import { ensurePicks } from '../lib/research'
import { KIT_PAGES, SubNav } from '../components/SubNav'
import type { CareEntry, CareKind, GearItem, GearList, Status } from '../lib/types'
import { CARE_KIND, listOf, skiDaysSince } from '../lib/careLog'

export const DISCIPLINES: Record<GearList, string> = {
  allmountain: 'All mountain & freeride',
  park: 'Park',
  touring: 'Touring',
  shared: 'For every kind',
  care: 'Tools and wax',
}

/** Ready = owned or not needed. Every item on the list counts toward the total. */
export function coverage(items: GearItem[]) {
  const have = items.filter((g) => g.status === 'have' || g.status === 'na').length
  return { have, total: items.length }
}

export default function Gear() {
  const all = useStore((s) => s.gear)
  const gear = useMemo(() => live(all), [all])
  const profiles = useStore((s) => s.profile)
  const me = useMemo(() => live(profiles)[0], [profiles])
  const [tab, setTab] = useState<GearList>(() => firstDiscipline(live(getState().profile)[0]?.styles))
  const [allKinds, setAllKinds] = useState(false)
  // Only the kinds of skiing you do (plus gear for every kind), unless you ask for all.
  const mine = (d: GearList) => d === 'shared' || allKinds || !me?.styles.length || me.styles.some((s) => (s === 'park' ? 'park' : s === 'touring' ? 'touring' : 'allmountain') === d)
  const shown = gear.filter((g) => listOf(g) === tab)

  return (
    <>
      <div className="head">
        <div>
          <div className="label">Equipment</div>
          <h1>Gear</h1>
          <p>What you own and what you still need, for each kind of skiing. Tap Edit on an item for its model, notes and care log; swipe left to remove it.</p>
        </div>
      </div>
      <SubNav label="Kit" items={KIT_PAGES} current="gear" />

      <div className="kit-cards">
        {(['allmountain', 'park', 'touring', 'shared'] as GearList[]).filter(mine).map((d) => {
          const c = coverage(gear.filter((g) => listOf(g) === d))
          const missing = gear.filter((g) => listOf(g) === d && g.essential && g.status === 'missing').length
          const ordered = gear.filter((g) => listOf(g) === d && g.status === 'ordered').length
          const unknown = gear.filter((g) => listOf(g) === d && g.status === 'unknown').length
          return (
            <button key={d} type="button" className="kit-card" aria-pressed={tab === d} onClick={() => setTab(d)}>
              <span className="between" style={{ width: '100%' }}>
                <b>{DISCIPLINES[d]}</b>
                <span className="num">{c.have}/{c.total}</span>
              </span>
              <span className="meter" aria-hidden="true" style={{ width: '100%' }}>
                <i style={{ width: `${c.total ? (c.have / c.total) * 100 : 0}%`, background: 'var(--good)' }} />
              </span>
              <span className="small muted">
                {missing ? `${missing} essential${missing === 1 ? '' : 's'} missing` : ordered ? `${ordered} ordered` : unknown ? `${unknown} not checked` : 'All set'}
              </span>
            </button>
          )
        })}
      </div>

      {!allKinds && (['allmountain', 'park', 'touring'] as GearList[]).some((d) => !mine(d)) && (
        <button type="button" className="link" style={{ justifySelf: 'start' }} onClick={() => setAllKinds(true)}>Show gear for other kinds of skiing</button>
      )}
      <section className="panel">
        <div className="between">
          <h2>{DISCIPLINES[tab]}</h2>
          <a className="small" href="#shop">Shopping list →</a>
        </div>
        {shown.length ? (
          <div className="list">
            {shown.map((g) => <GearRow key={g.id} g={g} showDiscipline={false} />)}
          </div>
        ) : (
          <div className="empty"><h3>No items in this list</h3><p>Add one below.</p></div>
        )}
        <AddGear discipline={tab} />
      </section>
      <a className="guide-link" href="#care"><span className="guide-link-ico" aria-hidden="true">🛠</span><span><b>Tools, wax and care guides</b><span className="small muted" style={{ display: 'block' }}>Your scraper, wax and edge tools are on the Care page, with how and when to use them.</span></span><span aria-hidden="true">›</span></a>
    </>
  )
}

export function GearRow({ g, showDiscipline }: { g: GearItem; showDiscipline: boolean }) {
  const [open, setOpen] = useState(false)
  const tool = listOf(g) === 'care'
  // Renaming a tool must not move it back to the Gear page, so editing saves its list.
  const set = (p: Partial<GearItem>) => upsert('gear', { ...g, ...(tool ? { discipline: 'care' as const } : {}), ...p })
  return (
    <Swipe onDelete={() => deleteWithUndo('gear', g, `${g.slot} removed`)}>
    <div className="item">
      <div>
        <div className="name">
          {g.slot}
          {g.essential && <span className="ess">Essential</span>}
        </div>
        {(g.model || g.note || showDiscipline) && (
          <div className="sub">
            {showDiscipline && <>{DISCIPLINES[listOf(g)]} · </>}
            {g.model && <b style={{ color: 'var(--ink)', fontWeight: 500 }}>{g.model}</b>}
            {g.model && g.note && ' · '}
            {g.note}
          </div>
        )}
      </div>
      <div className="controls">
        <StatusSelect id={`st-${g.id}`} value={g.status} onChange={(status) => set({ status })} />
        <button type="button" className="link" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Done' : 'Edit'}</button>
      </div>
      {open && (
        <div style={{ gridColumn: '1 / -1' }} className="stack">
          <div className="fields">
            <div className="field"><label className="label" htmlFor={`m-${g.id}`}>Model or brand</label><input id={`m-${g.id}`} value={g.model} onChange={(e) => set({ model: e.target.value })} placeholder="e.g. Mammut Barryvox S" /></div>
            <div className="field"><label className="label" htmlFor={`s-${g.id}`}>Item</label><input id={`s-${g.id}`} value={g.slot} onChange={(e) => set({ slot: e.target.value })} /></div>
          </div>
          <div className="field"><label className="label" htmlFor={`n-${g.id}`}>Notes (size, age, where to buy, price)</label><textarea id={`n-${g.id}`} value={g.note} onChange={(e) => set({ note: e.target.value })} /></div>
          {(!tool || !!g.care?.length) && <CareLog g={g} set={set} />}
          <div className="row">
            <label className="row small"><input type="checkbox" style={{ width: 'auto' }} checked={g.essential} onChange={(e) => set({ essential: e.target.checked })} /> {tool ? 'Essential tool' : 'Essential for this kind of skiing'}</label>
            <button type="button" className="danger" style={{ marginLeft: 'auto' }} onClick={() => deleteWithUndo('gear', g, `${g.slot} removed`)}>Remove item</button>
          </div>
        </div>
      )}
    </div>
    </Swipe>
  )
}

export function AddGear({ discipline }: { discipline: GearList }) {
  const [slot, setSlot] = useState('')
  const [status, setStatus] = useState<Status>('have')
  return (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault()
        if (!slot.trim()) return
        upsert('gear', { id: newId('g'), updatedAt: 0, discipline, slot: slot.trim(), model: '', status, essential: false, note: '' })
        setSlot('')
        void ensurePicks(slot.trim(), DISCIPLINES[discipline]).catch(() => null) // picks ready when it lands on the shopping list
        toast('Item added')
      }}
    >
      <input id={`add-${discipline}`} aria-label="New item" placeholder={`Add an item to ${DISCIPLINES[discipline].toLowerCase()}`} value={slot} onChange={(e) => setSlot(e.target.value)} style={{ flex: '1 1 220px' }} />
      <select id={`add-st-${discipline}`} aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as Status)} style={{ width: 'auto' }}>
        {(Object.keys(STATUS) as Status[]).map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}
      </select>
      <button type="submit">Add</button>
    </form>
  )
}

/** What was done to this item and when: add, edit and delete entries. */
function CareLog({ g, set }: { g: GearItem; set: (p: Partial<GearItem>) => void }) {
  const daysAll = useStore((s) => s.days)
  const days = useMemo(() => live(daysAll), [daysAll])
  const care = [...(g.care ?? [])].sort((a, b) => b.date.localeCompare(a.date))
  const [kind, setKind] = useState<CareKind>(/\bboots?\b/i.test(g.slot) ? 'dry' : 'wax')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState('')
  const edit = (id: string, p: Partial<CareEntry>) => set({ care: (g.care ?? []).map((c) => (c.id === id ? { ...c, ...p } : c)) })
  return (
    <div className="care-log">
      <span className="label">Care log</span>
      {care.length > 0 && (
        <div className="list">
          {care.map((c) => (
            <div key={c.id} className="item care-entry">
              <select aria-label="What you did" value={c.kind} onChange={(e) => edit(c.id, { kind: e.target.value as CareKind })}>
                {Object.entries(CARE_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <input type="date" aria-label="When" value={c.date} onChange={(e) => edit(c.id, { date: e.target.value })} />
              <input aria-label="Note" placeholder="Note" value={c.note} onChange={(e) => edit(c.id, { note: e.target.value })} />
              <button type="button" className="icon-x" aria-label="Delete this entry" onClick={() => { set({ care: (g.care ?? []).filter((x) => x.id !== c.id) }); toast('Care entry deleted', () => set({ care: g.care })) }}>×</button>
              <span className="small muted care-since">{skiDaysSince(c.date, days)} ski days since</span>
            </div>
          ))}
        </div>
      )}
      <form className="care-add" onSubmit={(e) => { e.preventDefault(); set({ care: [...(g.care ?? []), { id: newId('c'), date, kind, note: note.trim() }] }); setNote(''); toast(`${CARE_KIND[kind]} logged`) }}>
        <select aria-label="What you did" value={kind} onChange={(e) => setKind(e.target.value as CareKind)}>
          {Object.entries(CARE_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input type="date" aria-label="When" value={date} onChange={(e) => setDate(e.target.value)} />
        <input aria-label="Note" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="submit">Log it</button>
      </form>
      <a className="small" href={kind === 'edges' ? '#care-edges' : kind === 'base' ? '#care-base' : kind === 'bindings' ? '#care-bindings' : kind === 'dry' ? '#care-boots' : '#care-wax'}>How to do it ›</a>
    </div>
  )
}
