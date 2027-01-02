// How a post's pictures look in the feed: one picture full width, several as a carousel you
// swipe, a video as a reel (tall, plays muted when on screen, tap for sound). Links open elsewhere.
import { useEffect, useRef, useState } from 'react'
import { usePhotoSrc } from '../lib/photos'
import type { FeedMedia } from '../lib/social'

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return 'link' } }

export type Format = 'picture' | 'carousel' | 'reel' | 'text'
export const formatOf = (media: FeedMedia[]): Format => {
  const seen = media.filter((m) => m.kind !== 'link')
  if (!seen.length) return 'text'
  if (seen.length === 1 && seen[0].kind === 'video') return 'reel'
  return seen.length === 1 ? 'picture' : 'carousel'
}

function Reel({ m }: { m: FeedMedia }) {
  const src = usePhotoSrc(m.url)
  const v = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  useEffect(() => {
    const el = v.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) void el.play().catch(() => {}); else el.pause() }, { threshold: 0.6 })
    io.observe(el)
    return () => io.disconnect()
  }, [src])
  if (!src) return <div className="reel reel-wait" />
  return (
    <div className="reel">
      <video ref={v} src={src} muted={muted} loop playsInline preload="metadata" onClick={() => setMuted(!muted)} />
      <button type="button" className="reel-sound" onClick={() => setMuted(!muted)} aria-label={muted ? 'Sound on' : 'Sound off'}>{muted ? '🔇' : '🔊'}</button>
    </div>
  )
}

function Slide({ m, thumb }: { m: FeedMedia; thumb?: boolean }) {
  const src = usePhotoSrc(m.url)
  if (m.kind === 'link') return <a className="post-link" href={m.url} target="_blank" rel="noopener noreferrer">▶ {host(m.url)}</a>
  if (!src) return <span className="slide-wait" />
  if (m.kind === 'video') return thumb ? <><video src={`${src}#t=0.1`} muted playsInline preload="metadata" /><span className="thumb-play">▶</span></> : <Reel m={m} />
  return <img src={src} alt="" loading="lazy" draggable={false} />
}

export function PostMedia({ media, thumb }: { media: FeedMedia[]; thumb?: boolean }) {
  const [i, setI] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  if (thumb) return <span className="pick-thumb"><Slide m={media[0]} thumb /></span>
  const seen = media.filter((m) => m.kind !== 'link'), links = media.filter((m) => m.kind === 'link')
  const f = formatOf(media)
  const onScroll = () => { const el = track.current; if (el) setI(Math.round(el.scrollLeft / el.clientWidth)) }
  return (
    <>
      {f === 'reel' && <Reel m={seen[0]} />}
      {f === 'picture' && <div className="post-picture"><Slide m={seen[0]} /></div>}
      {f === 'carousel' && (
        <div className="carousel">
          <div className="carousel-track" ref={track} onScroll={onScroll}>
            {seen.map((m) => <div key={m.id} className="carousel-slide"><Slide m={m} /></div>)}
          </div>
          <span className="carousel-count">{i + 1}/{seen.length}</span>
          <div className="carousel-dots" aria-hidden="true">{seen.map((m, k) => <i key={m.id} className={k === i ? 'on' : ''} />)}</div>
        </div>
      )}
      {links.length > 0 && <div className="row">{links.map((m) => <Slide key={m.id} m={m} />)}</div>}
    </>
  )
}
