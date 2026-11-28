// Website mode: email/password accounts with Supabase Auth, and each user's records in
// the ski_records table (row-level security keeps them private).
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { ARTIFACT } from './artifactDb'
import { attachSink, enableCloud, resetState, seedState, setBackendState, setCacheKey, type Collection } from './store'
import type { Rec, State } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const supabase: SupabaseClient | null = !ARTIFACT && url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null
export const CLOUD = !!supabase

export type Auth = { state: 'loading' | 'signed-out' | 'signed-in' | 'recovery'; email?: string; userId?: string }
let auth: Auth = { state: CLOUD ? 'loading' : 'signed-in' }
const listeners = new Set<() => void>()
function setAuth(a: Auth) {
  auth = a
  listeners.forEach((l) => l())
}
export function useAuth() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => auth,
  )
}

const COLLECTIONS: Collection[] = ['profile', 'resorts', 'gear', 'clothing', 'days', 'trips']
const empty = (): State => ({ v: 1, home: '', profile: [], resorts: [], gear: [], clothing: [], days: [], trips: [] })

async function loadUser(userId: string) {
  const sb = supabase!
  enableCloud()
  const cacheKey = `skibase:user:${userId}`
  setCacheKey(cacheKey)
  try {
    const cached = localStorage.getItem(cacheKey)
    if (cached) resetState(JSON.parse(cached) as State)
    else resetState(empty())
  } catch {
    resetState(empty())
  }
  setBackendState({ state: 'loading' })
  const rows: { collection: Collection; id: string; data: Record<string, unknown> }[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('ski_records').select('collection,id,data').range(from, from + 999)
    if (error) {
      setBackendState({ state: 'offline', message: 'Your data could not be loaded. Showing what is saved on this device.' })
      attachSink(sink(userId))
      return
    }
    rows.push(...(data as typeof rows))
    if (!data || data.length < 1000) break
  }
  if (!rows.length) {
    // First sign-in: start from the templates and save them.
    const s = seedState()
    const all = COLLECTIONS.flatMap((c) => (s[c] as Rec[]).map((r) => { const { id, ...body } = r as Rec & Record<string, unknown>; return { user_id: userId, collection: c, id, data: body } }))
    const { error } = await sb.from('ski_records').upsert(all, { onConflict: 'user_id,collection,id' })
    if (error) setBackendState({ state: 'error', message: 'Your starting lists could not be saved yet. Retrying when you make a change.' })
    resetState(s)
  } else {
    const s = empty()
    for (const r of rows) (s[r.collection] as Rec[]).push({ ...(r.data as object), id: r.id } as Rec)
    resetState(s)
  }
  attachSink(sink(userId))
  setBackendState({ state: 'ready' })
}

function sink(userId: string) {
  const sb = supabase!
  return {
    async set(c: Collection, id: string, body: Record<string, unknown>) {
      if (c === 'days') body = await photosToStorage(userId, body)
      const { error } = await sb.from('ski_records').upsert({ user_id: userId, collection: c, id, data: body, updated_at: new Date().toISOString() }, { onConflict: 'user_id,collection,id' })
      if (error) throw Object.assign(new Error(error.message), { code: error.code })
    },
    async del(c: Collection, id: string) {
      const { error } = await sb.from('ski_records').delete().eq('collection', c).eq('id', id)
      if (error) throw Object.assign(new Error(error.message), { code: error.code })
    },
  }
}

let loadedFor: string | null = null
if (supabase) {
  supabase.auth.onAuthStateChange((event, session) => {
    // A password-reset link signs you in and asks for a new password. Stay on that form
    // until the new password is saved, whatever other events arrive meanwhile.
    const recovering = event === 'PASSWORD_RECOVERY' || (auth.state === 'recovery' && event !== 'SIGNED_OUT' && event !== 'USER_UPDATED')
    if (session?.user) {
      setAuth({ state: recovering ? 'recovery' : 'signed-in', email: session.user.email ?? undefined, userId: session.user.id })
      if (loadedFor !== session.user.id) {
        loadedFor = session.user.id
        void loadUser(session.user.id)
      }
    } else {
      loadedFor = null
      attachSink(null)
      setCacheKey(null)
      resetState(empty())
      setAuth({ state: 'signed-out' })
    }
  })
}

const msg = (e: { message?: string } | null) => {
  const m = e?.message ?? ''
  if (/invalid login/i.test(m)) return 'Wrong email or password.'
  if (/email not confirmed/i.test(m)) return 'Confirm your email first: open the link we sent you, then sign in.'
  if (/already registered/i.test(m)) return 'There is already an account with this email. Sign in instead.'
  if (/password should be/i.test(m)) return 'Use a password of at least 8 characters.'
  if (/rate limit/i.test(m)) return 'Too many attempts. Wait a minute and try again.'
  return m || 'Something went wrong. Try again.'
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase!.auth.signInWithPassword({ email, password })
  return error ? msg(error) : null
}
/** Resolves an error message, or 'confirm' when the account needs an email confirmation first. */
export async function signUp(email: string, password: string) {
  const { data, error } = await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: location.origin } })
  if (error) return msg(error)
  return data.session ? null : 'confirm'
}
export async function resetPassword(email: string) {
  const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: location.origin })
  return error ? msg(error) : null
}
export async function setNewPassword(password: string) {
  const { error } = await supabase!.auth.updateUser({ password })
  if (!error) setAuth({ ...auth, state: 'signed-in' })
  return error ? msg(error) : null
}
export async function signOut() {
  await supabase?.auth.signOut()
}

// Photos inside a day record (from an old import, or saved before storage existed) make the
// record too big to save. Move them to the user's private photo folder first.
const moved = new Map<string, string>() // data URL -> storage path, for this visit
async function photosToStorage(userId: string, body: Record<string, unknown>) {
  const photos = body.photos as { id: string; url: string }[] | undefined
  if (!photos?.some((p) => p.url.startsWith('data:'))) return body
  const out: { id: string; url: string }[] = []
  for (const p of photos) {
    if (!p.url.startsWith('data:')) { out.push(p); continue }
    let path = moved.get(p.url)
    if (!path) {
      const blob = await (await fetch(p.url)).blob()
      path = `${userId}/${p.id.replace(/[^a-zA-Z0-9_-]/g, '')}.jpg`
      const { error } = await supabase!.storage.from('ski-photos').upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: true })
      if (error) throw Object.assign(new Error(error.message), { code: 'photo-upload' })
      moved.set(p.url, path)
    }
    out.push({ id: p.id, url: `sb:${path}` })
  }
  return { ...body, photos: out }
}
