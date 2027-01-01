// Photos, video clips and video links attached to something (used by the Valley of Achievements).
import { useState } from 'react'
import { addPhoto, addVideo, removeStored, usePhotoSrc } from '../lib/photos'
import { toast } from './ui'

export type Media = { id: string; url: string; kind: 'photo' | 'video' | 'link' }

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return 'link' } }

function Thumb({ m }: { m: Media }) {
  const src = usePhotoSrc(m.url)
  if (m.kind === 'link') return <span className="thumb-link">▶<small>{host(m.url)}</small></span>
  if (!src) return null
  return m.kind === 'video'
    ? <><video src={`${src}#t=0.1`} muted playsInline preload="metadata" /><span className="thumb-play" aria-hidden="true">▶</span></>
    : <img src={src} alt="" loading="lazy" />
}

function Viewer({ m, onClose }: { m: Media; onClose: () => void }) {
  const src = usePhotoSrc(m.url)
  return (
    <div className="lightbox" role="dialog" aria-label={m.kind === 'video' ? 'Video' : 'Photo'} onClick={onClose}>
      {src && (m.kind === 'video'
        ? <video src={src} controls autoPlay playsInline onClick={(e) => e.stopPropagation()} />
        : <img src={src} alt="" />)}
      <button type="button" className="quiet" onClick={onClose}>Close</button>
    </div>
  )
}

/** A strip of thumbnails. With onChange, it also lets you add and remove. */
export function MediaStrip({ media, onChange, label = 'Photos and videos' }: { media: Media[]; onChange?: (m: Media[]) => void; label?: string }) {
  const [open, setOpen] = useState<Media | null>(null)
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState('')
  const show = (m: Media) => (m.kind === 'link' ? window.open(m.url, '_blank', 'noopener') : setOpen(m))
  const upload = async (files: FileList | null) => {
    if (!files?.length || !onChange) return
    setBusy(true)
    const added: Media[] = []
    for (const f of Array.from(files)) {
      const video = f.type.startsWith('video/')
      try { added.push({ ...(await (video ? addVideo(f) : addPhoto(f))), kind: video ? 'video' : 'photo' }) } catch (err) { toast(err instanceof Error ? err.message : 'A file could not be added') }
    }
    setBusy(false)
    if (added.length) { onChange([...media, ...added]); toast(added.length === 1 ? 'Added' : `${added.length} added`) }
  }
  if (!onChange && !media.length) return null
  return (
    <div className="stack" style={{ gap: 6 }}>
      {onChange && <span className="label">{label}</span>}
      <div className="photos">
        {media.map((m) => (
          <span key={m.id} className="thumb-wrap">
            <button type="button" className={`thumb${m.kind === 'link' ? ' is-link' : ''}`} onClick={() => show(m)} aria-label={m.kind === 'link' ? `Open video link on ${host(m.url)}` : m.kind === 'video' ? 'Play video' : 'Open photo'}>
              <Thumb m={m} />
            </button>
            {onChange && <button type="button" className="thumb-x" aria-label="Remove" onClick={() => { onChange(media.filter((x) => x.id !== m.id)); const t = setTimeout(() => void removeStored(m.url), 10000); toast('Removed', () => { clearTimeout(t); onChange(media) }) }}>×</button>}
          </span>
        ))}
        {onChange && (
          <label className="thumb add" aria-label="Add photos or videos">
            {busy ? '…' : '+'}
            <input type="file" accept="image/*,video/*" multiple hidden disabled={busy} onChange={(e) => { void upload(e.target.files); e.target.value = '' }} />
          </label>
        )}
      </div>
      {onChange && (
        <form className="row" onSubmit={(e) => {
          e.preventDefault()
          const u = link.trim()
          if (!/^https:\/\/\S+\.\S+/.test(u)) { toast('Paste a full link starting with https://'); return }
          onChange([...media, { id: `l-${Date.now().toString(36)}`, url: u, kind: 'link' }]); setLink(''); toast('Video link added')
        }}>
          <input aria-label="Video link" placeholder="Or paste a video link (YouTube, Instagram…)" value={link} onChange={(e) => setLink(e.target.value)} style={{ flex: '1 1 200px', width: 'auto' }} />
          <button type="submit" className="quiet">Add link</button>
        </form>
      )}
      {busy && <span className="small muted">Uploading… videos can take a minute.</span>}
      {open && <Viewer m={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
