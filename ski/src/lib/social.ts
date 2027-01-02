// The feed: skiers who joined (ski_people), the posts they chose to share (ski_posts) and
// comments (ski_comments). Everyone signed in can read it; nothing is shared unless you share it.
// Shared photos and videos become readable to signed-in users only while a post lists them.
import { useEffect, useState } from 'react'
import { supabase } from './cloud'
import { removeStored, resize } from './photos'

export type Person = { user_id: string; name: string; level: string | null; styles: string[]; country: string | null; rank: string | null; bio: string; photo: string | null }
export type FeedMedia = { id: string; url: string; kind: 'photo' | 'video' | 'link' }
export type Post = {
  id: string; user_id: string; kind: 'day' | 'skill' | 'note'; ref: string; title: string; body: string; place: string
  date: string | null; tags: string[]; media: FeedMedia[]; created_at: string
  person?: Person; comments?: { count: number }[]
}
export type Comment = { id: string; post_id: string; user_id: string; body: string; created_at: string; person?: Pick<Person, 'name' | 'photo'> }
export type Share = Pick<Post, 'kind' | 'ref' | 'title'> & Partial<Pick<Post, 'body' | 'place' | 'date' | 'tags' | 'media'>>

const POST = '*, person:ski_people(*), comments:ski_comments(count)'
const PAGE = 20

async function uid() {
  const { data } = await supabase!.auth.getSession()
  return data.session?.user.id ?? null
}

/** Everyone is in the community unless they left it: create or refresh their profile from Ski Base. */
let member: Promise<void> | null = null
export function ensureMember(p: { name?: string; level?: string; styles?: string[]; homeCountry?: string; communityOff?: boolean }) {
  if (!supabase || p.communityOff) return Promise.resolve()
  member = (async () => {
    const me = await uid()
    if (!me) return
    const { data } = await supabase!.from('ski_people').select('*').eq('user_id', me).maybeSingle()
    const cur = data as Person | null
    const level = p.level ?? null, styles = p.styles ?? [], country = p.homeCountry ?? null
    if (!cur) await supabase!.from('ski_people').insert({ user_id: me, name: (p.name || 'Skier').trim().slice(0, 40) || 'Skier', level, styles, country })
    else if (cur.level !== level || cur.country !== country || cur.styles.join() !== styles.join()) await supabase!.from('ski_people').update({ level, styles, country, updated_at: new Date().toISOString() }).eq('user_id', me)
  })().catch(() => undefined)
  return member
}

export async function myPerson(): Promise<Person | null> {
  if (!supabase) return null
  await member
  const me = await uid()
  if (!me) return null
  const { data } = await supabase.from('ski_people').select('*').eq('user_id', me).maybeSingle()
  return data as Person | null
}

export async function savePerson(p: Omit<Person, 'user_id'>): Promise<Person> {
  const me = await uid()
  if (!supabase || !me) throw new Error('Sign in to join the community')
  const { data, error } = await supabase.from('ski_people').upsert({ ...p, name: p.name.trim().slice(0, 40), user_id: me, updated_at: new Date().toISOString() }).select().single()
  if (error) throw new Error('Could not save. Check your connection and try again.')
  return data as Person
}

/** A profile picture: a small square-ish JPEG in your own photo folder. Returns its storage name. */
export async function uploadAvatar(file: File): Promise<string> {
  const me = await uid()
  if (!supabase || !me) throw new Error('Sign in to add a picture')
  const blob = await resize(file, 480, 0.85)
  const path = `${me}/avatar-${Date.now().toString(36)}.jpg`
  const { error } = await supabase.storage.from('ski-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false })
  if (error) throw new Error('The picture could not be uploaded. Try again.')
  return path
}
/** Delete an old profile picture once it's no longer used. */
export const removeAvatar = (path: string) => removeStored(`sb:${path}`)

/** Leave the feed: removes your profile, posts and comments from it. Your own log stays. */
export async function leaveFeed() {
  const me = await uid()
  if (!supabase || !me) return
  const { error } = await supabase.from('ski_people').delete().eq('user_id', me)
  if (error) throw new Error('Could not leave the community. Try again.')
  mine = new Map()
  notify()
}

export async function feed(opts: { user?: string; before?: string } = {}): Promise<Post[]> {
  if (!supabase) return []
  let q = supabase.from('ski_posts').select(POST).order('created_at', { ascending: false }).limit(PAGE)
  if (opts.user) q = q.eq('user_id', opts.user)
  if (opts.before) q = q.lt('created_at', opts.before)
  const { data, error } = await q
  if (error) throw new Error('The feed could not be loaded. Check your connection.')
  return (data ?? []) as Post[]
}
export const FEED_PAGE = PAGE

export async function person(id: string): Promise<Person | null> {
  if (!supabase) return null
  const { data } = await supabase.from('ski_people').select('*').eq('user_id', id).maybeSingle()
  return data as Person | null
}

/** Storage names of our own uploads in a post, so others may read them while it's shared. */
const filesOf = (media: FeedMedia[] = []) => media.flatMap((m) => (m.url.startsWith('sbv:') ? [m.url.slice(4)] : m.url.startsWith('sb:') ? [m.url.slice(3)] : []))

export async function share(s: Share): Promise<Post> {
  const me = await uid()
  if (!supabase || !me) throw new Error('Sign in to share')
  const media = (s.media ?? []).filter((m) => m.url.startsWith('sb') || m.url.startsWith('https://'))
  const row = { user_id: me, kind: s.kind, ref: s.ref, title: s.title.slice(0, 120), body: (s.body ?? '').slice(0, 2000), place: (s.place ?? '').slice(0, 120), date: s.date || null, tags: s.tags ?? [], media, files: filesOf(media), updated_at: new Date().toISOString() }
  const { data, error } = await supabase.from('ski_posts').upsert(row, { onConflict: 'user_id,kind,ref' }).select(POST).single()
  if (error) throw new Error(/foreign key/i.test(error.message) ? 'Rejoin the community first (Feed tab).' : 'Could not share. Check your connection and try again.')
  mine.set(key(s.kind, s.ref), (data as Post).id)
  notify()
  return data as Post
}

export async function unshare(postId: string) {
  if (!supabase) return
  const { error } = await supabase.from('ski_posts').delete().eq('id', postId)
  if (error) throw new Error('Could not remove it. Try again.')
  for (const [k, v] of mine) if (v === postId) mine.delete(k)
  notify()
}

export async function comments(postId: string): Promise<Comment[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('ski_comments').select('*, person:ski_people(name,photo)').eq('post_id', postId).order('created_at')
  if (error) throw new Error('Comments could not be loaded.')
  return (data ?? []) as Comment[]
}

export async function addComment(postId: string, body: string): Promise<Comment> {
  const me = await uid()
  if (!supabase || !me) throw new Error('Sign in to comment')
  const { data, error } = await supabase.from('ski_comments').insert({ post_id: postId, user_id: me, body: body.trim().slice(0, 1000) }).select('*, person:ski_people(name,photo)').single()
  if (error) throw new Error(/foreign key/i.test(error.message) ? 'Rejoin the community to comment.' : 'Could not post the comment. Try again.')
  return data as Comment
}

export async function deleteComment(id: string) {
  if (!supabase) return
  const { error } = await supabase.from('ski_comments').delete().eq('id', id)
  if (error) throw new Error('Could not delete the comment.')
}

/* What I've shared, so Log and Skills can show "Shared" on those items. */
const key = (kind: string, ref: string) => `${kind}:${ref}`
let mine = new Map<string, string>()
let loaded: Promise<void> | null = null
const subs = new Set<() => void>()
const notify = () => subs.forEach((f) => f())
function loadMine() {
  if (!loaded && supabase) {
    loaded = (async () => {
      const me = await uid()
      if (!me) return
      const { data } = await supabase!.from('ski_posts').select('id, kind, ref').eq('user_id', me)
      mine = new Map((data ?? []).map((r: { id: string; kind: string; ref: string }) => [key(r.kind, r.ref), r.id]))
      notify()
    })().catch(() => { loaded = null })
  }
  return loaded
}

/** The id of my post for this item, if it is shared. */
export function useShared(kind: Post['kind'], ref: string): string | undefined {
  const [, tick] = useState(0)
  useEffect(() => {
    const f = () => tick((n) => n + 1)
    subs.add(f)
    void loadMine()
    return () => { subs.delete(f) }
  }, [])
  return mine.get(key(kind, ref))
}

export const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: new Date(iso).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
}
