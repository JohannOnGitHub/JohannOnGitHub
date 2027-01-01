// Sub-tabs under a section's header: Kit (Gear, Clothing, Shopping, Care) and Log (Days, Masteries).
export type SubItem = { id: string; label: string; count?: number | string }

export function SubNav({ items, current, label }: { items: SubItem[]; current: string; label: string }) {
  return (
    <nav className="subnav" aria-label={label}>
      {items.map((i) => (
        <a key={i.id} href={`#${i.id}`} aria-current={current === i.id ? 'page' : undefined}>
          {i.label}
          {i.count != null && i.count !== 0 && <span className="subnav-n">{i.count}</span>}
        </a>
      ))}
    </nav>
  )
}

/** The sections and which main tab each route belongs to. */
export const KIT_PAGES: SubItem[] = [
  { id: 'gear', label: 'Gear' },
  { id: 'clothing', label: 'Clothing' },
  { id: 'shop', label: 'Shopping list' },
  { id: 'care', label: 'Care' },
]
export const LOG_PAGES: SubItem[] = [
  { id: 'log', label: 'Days' },
  { id: 'valley', label: 'Masteries' },
]
export function tabOf(route: string): string {
  if (route.startsWith('trip-') || route.startsWith('plan-') || route === 'trips') return 'trips'
  if (route === 'log' || route === 'valley' || route.startsWith('valley-')) return 'log'
  if (route === 'kit' || route === 'gear' || route === 'clothing' || route === 'shop' || route === 'care' || route.startsWith('care-')) return 'kit'
  return route
}
