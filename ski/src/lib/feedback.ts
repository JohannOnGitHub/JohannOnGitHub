// Feedback from users: a message, what kind, and up to three screenshots. Stored in the
// feedback table (people read only their own); screenshots in a private bucket. Admins
// (listed in app_admins in the database) see everything in the inbox on their profile page.
import { supabase } from './cloud'
import { resize } from './photos'

export type FeedbackKind = 'bug' | 'idea' | 'other'
export const KINDS: Record<FeedbackKind, string> = { bug: 'Something isn’t working', idea: 'Idea for a feature', other: 'Something else' }
export type FeedbackRow = { id: string; email: string | null; kind: FeedbackKind; message: string; page: string | null; device: string | null; screenshots: string[]; status: 'new' | 'done'; created_at: string }

const BUCKET = 'ski-feedback'

export async function sendFeedback(kind: FeedbackKind, message: string, files: File[]) {
  if (!supabase) throw new Error('Feedback works on the website, when you are signed in.')
  const { data } = await supabase.auth.getSession()
  const user = data.session?.user
  if (!user) throw new Error('Sign in again to send feedback.')
  const stamp = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  const paths: string[] = []
  for (const [i, f] of files.slice(0, 3).entries()) {
    const blob = await resize(f, 2000, 0.85)
    const path = `${user.id}/${stamp}-${i + 1}.jpg`
    const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' })
    if (error) throw new Error('A screenshot could not be uploaded. Try again, or send without it.')
    paths.push(path)
  }
  const device = `${navigator.userAgent.slice(0, 300)} · ${window.innerWidth}×${window.innerHeight}`
  const { error } = await supabase.from('feedback').insert({
    email: user.email ?? null, kind, message: message.trim().slice(0, 5000), page: location.hash.slice(0, 200) || '#home', device, screenshots: paths,
  })
  if (error) throw new Error('Your feedback could not be sent. Check your connection and try again.')
}

let adminP: Promise<boolean> | null = null
export function isAdmin(): Promise<boolean> {
  if (!supabase) return Promise.resolve(false)
  return (adminP ??= Promise.resolve(supabase.rpc('is_app_admin')).then(({ data }) => data === true, () => false))
}

export async function listFeedback(): Promise<FeedbackRow[]> {
  const { data, error } = await supabase!.from('feedback').select('*').order('created_at', { ascending: false }).limit(200)
  if (error) throw new Error('The inbox could not be loaded.')
  return data as FeedbackRow[]
}
export async function setFeedbackStatus(id: string, status: 'new' | 'done') {
  const { error } = await supabase!.from('feedback').update({ status }).eq('id', id)
  if (error) throw new Error('Could not update it.')
}
export async function screenshotUrl(path: string) {
  const { data } = await supabase!.storage.from(BUCKET).createSignedUrl(path, 3600)
  return data?.signedUrl ?? ''
}
