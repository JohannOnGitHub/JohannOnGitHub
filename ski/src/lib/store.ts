// App state. Records live in the claude.ai artifact's database, in Supabase (website,
// per signed-in user) or only in this browser (local development).
import { useSyncExternalStore } from 'react'
import { seedClothing, seedGear, seedProfile } from '../data/templates'
import { ARTIFACT, getDb, type DB } from './artifactDb'
import { setCustomResorts } from '../data/resorts'
import { setHome } from '../data/home'
import type { Rec, State } from './types'

const KEY = 'skibase:v1'
export type Collection = 'profile' | 'resorts' | 'gear' | 'clothing' | 'days' | 'trips'
const COLLECTIONS: Collection[] = ['profile', 'resorts', 'gear', 'clothing', 'days', 'trips']

function seed(): State {
  return {
    v: 1,
    home: '',
    profile: [seedProfile()],
    resorts: [],
    gear: seedGear(),
    clothing: seedClothing(),
    days: [],
    trips: [],
  }
}

/** Feet were stored in cm before; they are mm now. */
function migrate(s: State): State {
  return { ...s, profile: s.profile.map((p) => ({ ...p, footLength: p.footLength && p.footLength < 60 ? p.footLength * 10 : p.footLength, footWidth: p.footWidth && p.footWidth < 30 ? p.footWidth * 10 : p.footWidth })) }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as State
      if (s && s.v === 1) return migrate({ ...seed(), ...s })
    }
  } catch {
    /* fall through to a fresh state */
  }
  return seed()
}

let state: State = ARTIFACT ? { v: 1, home: 'Stockholm', profile: [], resorts: [], gear: [], clothing: [], days: [], trips: [] } : load()
setCustomResorts(state.resorts ?? [])
function syncHome(s: State) {
  const p = s.profile?.find((x) => !x.deleted)
  setHome(p && p.homeLat != null && p.homeLon != null ? { name: p.home || 'Home', lat: p.homeLat, lon: p.homeLon, country: p.homeCountry ?? '' } : null)
}
syncHome(state)
const listeners = new Set<() => void>()
let changeHook: ((s: State) => void) | null = null
let cacheKey: string | null = null
/** Website: cache the signed-in user's data on this device for a fast start. */
export function setCacheKey(k: string | null) {
  cacheKey = k
}

function commit(next: State, fromSync = false) {
  if (next.resorts !== state.resorts) setCustomResorts(next.resorts ?? [])
  if (next.profile !== state.profile) syncHome(next)
  state = next
  if (ARTIFACT || cloudMode) {
    if (cloudMode && cacheKey) {
      try {
        localStorage.setItem(cacheKey, JSON.stringify(state))
      } catch {
        /* cache only */
      }
    }
    listeners.forEach((l) => l())
    return
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked: keep going in memory */
  }
  listeners.forEach((l) => l())
  if (!fromSync) changeHook?.(state)
}

export const getState = () => state
export function replaceState(s: State, fromSync = false) {
  commit(s, fromSync)
}
export function setChangeHook(fn: (s: State) => void) {
  changeHook = fn
}

export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => pick(state),
  )
}

export const newId = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

export function upsert<C extends Collection>(c: C, item: State[C][number]) {
  const list = state[c] as Rec[]
  const stamped = { ...item, updatedAt: Date.now() }
  if (remote()) queue({ c, id: item.id, rec: stamped }, list.some((x) => x.id === item.id) ? 700 : 50)
  const i = list.findIndex((x) => x.id === item.id)
  const next = i >= 0 ? list.map((x, j) => (j === i ? stamped : x)) : [...list, stamped]
  commit({ ...state, [c]: next })
}

export function remove(c: Collection, id: string) {
  const list = state[c] as Rec[]
  if (remote()) {
    queue({ c, id, rec: null }, 50) // replaces any unsent edit, so the item can't come back
    commit({ ...state, [c]: list.filter((x) => x.id !== id) })
    return
  }
  commit({ ...state, [c]: list.map((x) => (x.id === id ? { ...x, deleted: true, updatedAt: Date.now() } : x)) })
}

export const live = <T extends Rec>(list: T[]) => list.filter((x) => !x.deleted)

/** Merge two copies: for each record keep the most recently changed one. */
export function merge(a: State, b: State): State {
  const m = <T extends Rec>(x: T[] = [], y: T[] = []) => {
    const by = new Map(x.map((r) => [r.id, r]))
    for (const r of y) {
      const cur = by.get(r.id)
      if (!cur || r.updatedAt > cur.updatedAt) by.set(r.id, r)
    }
    return [...by.values()]
  }
  return { ...a, home: a.home || b.home, profile: m(a.profile, b.profile), resorts: m(a.resorts, b.resorts), gear: m(a.gear, b.gear), clothing: m(a.clothing, b.clothing), days: m(a.days, b.days), trips: m(a.trips, b.trips) }
}

export function exportJson() {
  return JSON.stringify(state, null, 2)
}
/**
 * Merges a backup file in. Newer records win; with `fileWins` (a fresh account importing its
 * old data) every record in the file replaces the one here. Imported records are saved.
 */
export function importJson(text: string, fileWins = false): boolean {
  try {
    const s = JSON.parse(text) as State
    if (!s || s.v !== 1 || !Array.isArray(s.days)) return false
    const now = Date.now()
    const file: State = { ...s }
    if (fileWins) for (const c of COLLECTIONS) file[c] = ((s[c] ?? []) as Rec[]).map((r) => ({ ...r, updatedAt: now })) as never
    const next = merge(state, file)
    if (fileWins && s.profile?.length) {
      // One profile per person: the imported one replaces the starting profile.
      const imported = (file.profile as Rec[]).find((x) => !x.deleted)
      if (imported) next.profile = [{ ...imported, onboarded: true } as never, ...next.profile.filter((x) => x.id !== imported.id).map((x) => ({ ...x, deleted: true, updatedAt: now }))]
    }
    if (remote()) {
      for (const c of COLLECTIONS) {
        const before = new Map((state[c] as Rec[]).map((r) => [r.id, r]))
        for (const r of next[c] as Rec[]) {
          if (before.get(r.id) === r) continue
          pending.set(`${c}/${r.id}`, { c, id: r.id, rec: r.deleted ? null : r })
        }
      }
      next.profile = next.profile.filter((x) => !x.deleted) as never
      const first = [...pending.values()][0]
      if (first) queue(first, 50)
    }
    commit(next)
    return true
  } catch {
    return false
  }
}

// ---------------- Remote backends (claude.ai artifact or Supabase website) ----------------

export type Backend = { state: 'local' | 'loading' | 'ready' | 'offline' | 'error'; message?: string; saving?: boolean }
let backend: Backend = { state: ARTIFACT ? 'loading' : 'local' }
const backendListeners = new Set<() => void>()
function setBackend(b: Backend) {
  backend = b
  backendListeners.forEach((l) => l())
}
export function useBackend() {
  return useSyncExternalStore(
    (l) => {
      backendListeners.add(l)
      return () => backendListeners.delete(l)
    },
    () => backend,
  )
}

/** Where records are saved. Set once the remote store is reachable. */
export type Sink = { set(c: Collection, id: string, body: Record<string, unknown>): Promise<void>; del(c: Collection, id: string): Promise<void> }
let sink: Sink | null = null
const remote = () => ARTIFACT || sink !== null || cloudMode

// Typing changes a record on every key press: write each record at most once per pause,
// one write at a time. A record stays queued until its write is confirmed, so nothing is
// lost if a write fails or starts before the store is reachable.
type Job = { c: Collection; id: string; rec: Rec | null } // rec null = delete
const pending = new Map<string, Job>()
let flushTimer: ReturnType<typeof setTimeout> | undefined
let flushing = false
let retryMs = 2000
function queue(job: Job, delay = 700) {
  pending.set(`${job.c}/${job.id}`, job)
  setBackend({ ...backend, saving: true })
  clearTimeout(flushTimer)
  flushTimer = setTimeout(() => void flush(), delay)
}
async function flush() {
  if (flushing || !sink) return
  flushing = true
  try {
    while (pending.size) {
      const [key, job] = pending.entries().next().value!
      try {
        if (job.rec) {
          const { id: _id, ...body } = job.rec as Rec & Record<string, unknown>
          void _id
          await sink.set(job.c, job.id, JSON.parse(JSON.stringify(body)))
        } else await sink.del(job.c, job.id)
        // Only drop the job if nothing newer was queued while it was being written.
        if (pending.get(key) === job) pending.delete(key)
        retryMs = 2000
        if (backend.state === 'error') setBackend({ state: 'ready' })
      } catch (e) {
        const code = (e as { code?: string }).code
        const denied = code === 'not_granted' || code === 'permission_denied' || code === '42501'
        setBackend({ ...backend, state: 'error', message: denied ? (ARTIFACT ? 'You can view this page but not change it.' : 'A change could not be saved. Reload the page; if it keeps happening, tell Johann.') : 'Changes are waiting to be saved. Retrying…' })
        if (denied) pending.delete(key)
        else {
          clearTimeout(flushTimer)
          flushTimer = setTimeout(() => void flush(), retryMs)
          retryMs = Math.min(retryMs * 2, 60000)
          return
        }
      }
    }
  } finally {
    flushing = false
    if (!pending.size) setBackend({ ...backend, saving: false })
  }
}
// Save right away when the page is hidden (app switch, tab close).
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && pending.size) void flush()
  })
}

/** Apply rows from the remote store, keeping local edits that are not saved yet. */
export function applyRemote(c: Collection, rows: Rec[]) {
  const merged = new Map(rows.map((r) => [r.id, r]))
  for (const j of pending.values()) {
    if (j.c !== c) continue
    if (j.rec) merged.set(j.id, j.rec)
    else merged.delete(j.id)
  }
  commit({ ...state, [c]: [...merged.values()] })
}

export function attachSink(s: Sink | null) {
  sink = s
  if (s) void flush()
}
export function setBackendState(b: Backend) {
  setBackend({ ...b, saving: pending.size > 0 })
}

// ----- claude.ai artifact -----
let db: DB | null = null
async function startArtifact() {
  db = await getDb()
  if (!db) {
    setBackend({ state: 'offline', message: 'Your data is not reachable in this view. Open the page on claude.ai while signed in.' })
    return
  }
  const d = db
  const timer = setTimeout(() => {
    if (backend.state === 'loading') setBackend({ state: 'offline', message: 'Your data can\'t be reached yet. It may be missing or out of date.' })
  }, 10000)
  for (const c of ['profile', 'resorts', 'gear', 'clothing', 'days', 'trips'] as Collection[]) {
    d.collection(c).onSnapshot(
      (snap) => {
        applyRemote(c, snap.docs.map((x) => ({ ...(x.data() as object), id: x.id })) as Rec[])
        if (!snap.metadata.fromCache) {
          clearTimeout(timer)
          if (backend.state === 'loading' || backend.state === 'offline') setBackend({ state: 'ready', saving: pending.size > 0 })
        }
      },
      () => {
        clearTimeout(timer)
        setBackend({ state: 'error', message: 'Syncing stopped. Reload the page to reconnect.' })
      },
    )
  }
  attachSink({ set: (c, id, body) => d.collection(c).doc(id).set(body), del: (c, id) => d.collection(c).doc(id).delete() })
}
if (ARTIFACT) void startArtifact()

// ----- Supabase website -----
let cloudMode = false
/** Called by cloud.ts: the website keeps data in Supabase instead of only this device. */
export function enableCloud() {
  cloudMode = true
}
export function resetState(s: State) {
  pending.clear()
  commit(s, true)
}
export { seed as seedState }
