// Photos for log entries. In the artifact they go to the artifact's asset store; on the
// website to the user's private folder in Supabase Storage (shown through short-lived
// signed links); without either they are kept as small JPEGs inside the saved data.
import { useEffect, useState } from 'react'
import { ARTIFACT } from './artifactDb'
import { supabase } from './cloud'

export type Photo = { id: string; url: string; kind?: 'link' }
type Assets = { upload(b: Blob): Promise<{ id: string; url: string }> }

let assetsP: Promise<Assets | null> | null = null
function getAssets(): Promise<Assets | null> {
  if (!assetsP) assetsP = window.claude?.use ? (window.claude.use('assets') as Promise<Assets | null>).catch(() => null) : Promise.resolve(null)
  return assetsP
}

export async function resize(file: File, max: number, quality: number): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read the image'))), 'image/jpeg', quality))
}

export async function addPhoto(file: File): Promise<Photo> {
  if (ARTIFACT) {
    const assets = await getAssets()
    if (!assets) throw new Error('Photos can be added when the page is open on claude.ai')
    const blob = await resize(file, 1800, 0.85)
    const a = await assets.upload(blob)
    return { id: a.id, url: a.url }
  }
  if (supabase) {
    const { data } = await supabase.auth.getSession()
    const uid = data.session?.user.id
    if (!uid) throw new Error('Sign in again to add photos')
    const blob = await resize(file, 1600, 0.82) // ~300–600 KB, so 1 GB of free storage holds a couple of thousand
    const id = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
    const path = `${uid}/${id}.jpg`
    const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false })
    if (error) throw new Error('The photo could not be uploaded. Check your connection and try again.')
    return { id, url: `sb:${path}` }
  }
  const blob = await resize(file, 720, 0.7)
  const url = await new Promise<string>((res) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.readAsDataURL(blob)
  })
  return { id: `local-${Date.now().toString(36)}`, url }
}

const BUCKET = 'ski-photos'
const VIDEO_BUCKET = 'ski-videos'
export const VIDEO_MAX_MB = 50

/** Upload a video clip to the user's private video folder (website only; max 50 MB on the free plan). */
export async function addVideo(file: File): Promise<Photo> {
  if (!supabase || ARTIFACT) throw new Error('Videos can be uploaded on the website when you are signed in. You can add a link to the video instead.')
  if (file.size > VIDEO_MAX_MB * 1024 * 1024) throw new Error(`That video is ${Math.round(file.size / 1048576)} MB; the limit is ${VIDEO_MAX_MB} MB. Trim it on your phone, or add a link to it instead (YouTube, Instagram…).`)
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user.id
  if (!uid) throw new Error('Sign in again to add videos')
  const ext = file.type === 'video/quicktime' ? 'mov' : file.type === 'video/webm' ? 'webm' : 'mp4'
  const id = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  const path = `${uid}/${id}.${ext}`
  const { error } = await supabase.storage.from(VIDEO_BUCKET).upload(path, file, { contentType: file.type || 'video/mp4', upsert: false })
  if (error) throw new Error(/exceeded|too large|size/i.test(error.message) ? `The video is too big (limit ${VIDEO_MAX_MB} MB).` : 'The video could not be uploaded. Check your connection and try again.')
  return { id, url: `sbv:${path}` }
}

/** Only show image sources we created ourselves. */
export const safeSrc = (u: string) => (u.startsWith('/_blob/') || u.startsWith('data:image/') || u.startsWith('https://') ? u : '')

const signed = new Map<string, Promise<string>>()
function signedUrl(path: string, bucket = BUCKET) {
  const key = `${bucket}/${path}`
  let p = signed.get(key)
  if (!p) {
    p = supabase
      ? supabase.storage.from(bucket).createSignedUrl(path, 6 * 3600).then(({ data }) => data?.signedUrl ?? '')
      : Promise.resolve('')
    signed.set(key, p)
    setTimeout(() => signed.delete(key), 5 * 3600 * 1000)
  }
  return p
}

/** The address to show a photo from: storage photos get a signed link first. */
export function usePhotoSrc(u: string) {
  const stored = u.startsWith('sb:') || u.startsWith('sbv:')
  const [src, setSrc] = useState(() => (stored ? '' : safeSrc(u)))
  useEffect(() => {
    if (!stored) {
      setSrc(safeSrc(u))
      return
    }
    let alive = true
    void (u.startsWith('sbv:') ? signedUrl(u.slice(4), VIDEO_BUCKET) : signedUrl(u.slice(3))).then((x) => alive && setSrc(x))
    return () => {
      alive = false
    }
  }, [u])
  return src
}

/** Delete an uploaded photo or video from storage (links and local photos need nothing). */
export async function removeStored(url: string) {
  if (!supabase) return
  if (url.startsWith('sbv:')) await supabase.storage.from(VIDEO_BUCKET).remove([url.slice(4)])
  else if (url.startsWith('sb:')) await supabase.storage.from(BUCKET).remove([url.slice(3)])
}

/** Is this a Google Photos link, whose pictures we can look up (api/google-photo.ts)? */
export const isGooglePhotos = (u: string) => /^https:\/\/(photos\.app\.goo\.gl|photos\.google\.com)\//.test(u)

const looked = new Map<string, Promise<string[]>>()
function lookUp(u: string): Promise<string[]> {
  let p = looked.get(u)
  if (!p) {
    p = fetch(`/api/google-photo?u=${encodeURIComponent(u)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((x: { photos?: string[] }) => (x.photos ?? []).filter((a) => a.startsWith('https://lh3.googleusercontent.com/')))
    looked.set(u, p)
    p.catch(() => looked.delete(u)) // try again next time
    setTimeout(() => looked.delete(u), 25 * 60 * 1000)
  }
  return p
}
/** The pictures behind a shared link: undefined while looking, empty if there are none to show. */
export function useLinkedPhotos(u: string): string[] | undefined {
  const [found, setFound] = useState<string[] | undefined>(isGooglePhotos(u) ? undefined : [])
  useEffect(() => {
    if (!isGooglePhotos(u)) { setFound([]); return }
    let alive = true
    lookUp(u).then((x) => alive && setFound(x), () => alive && setFound([]))
    return () => { alive = false }
  }, [u])
  return found
}
