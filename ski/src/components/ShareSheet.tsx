// Before something goes to the feed: check the title, write the text friends will see, and pick
// which photos and videos go with it. Private notes are never part of a post.
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { share, type Share } from '../lib/social'
import { PostMedia } from './PostMedia'
import { toast } from './ui'

export function ShareSheet({ draft, onText, onClose, onShared, again }: {
  draft: Share; onText?: (t: string) => void; onClose: () => void; onShared?: () => void; again?: boolean
}) {
  const [title, setTitle] = useState(draft.title)
  const [body, setBody] = useState(draft.body ?? '')
  const all = (draft.media ?? []).filter((m) => m.url.startsWith('sb') || m.url.startsWith('https://'))
  const [off, setOff] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const media = all.filter((m) => !off.includes(m.id)).slice(0, 20)
  const go = async () => {
    setBusy(true)
    try {
      onText?.(body.trim())
      await share({ ...draft, title: title.trim() || draft.title, body: body.trim(), media })
      toast(again ? 'Feed post updated' : 'Shared to the feed')
      window.dispatchEvent(new Event('feed:refresh'))
      onShared?.()
      onClose()
    } catch (e) {
      const m = (e as Error).message
      toast(m)
      if (/join the community/i.test(m)) location.hash = 'feed'
    } finally { setBusy(false) }
  }
  return createPortal(
    <div className="lightbox sheet-wrap" role="dialog" aria-label="Share to the feed" onClick={onClose}>
      <div className="share-sheet" onClick={(e) => e.stopPropagation()}>
        <h2>{again ? 'Update your post' : 'Share to the feed'}</h2>
        <div className="field"><label className="label" htmlFor="ss-title">Title</label><input id="ss-title" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="field">
          <label className="label" htmlFor="ss-body">Text for friends</label>
          <textarea id="ss-body" rows={4} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What do you want to tell other skiers?" />
          <span className="small muted">Your private notes are not shared.</span>
        </div>
        {all.length > 0 && (
          <div className="field">
            <span className="label">Photos and videos · tap to leave one out</span>
            <div className="share-pick">
              {all.map((m) => (
                <button key={m.id} type="button" className={off.includes(m.id) ? 'out' : ''} aria-pressed={!off.includes(m.id)} onClick={() => setOff(off.includes(m.id) ? off.filter((x) => x !== m.id) : [...off, m.id])}>
                  <PostMedia media={[m]} thumb />
                </button>
              ))}
            </div>
            {all.length > 20 && <span className="small muted">Up to 20 go in one post.</span>}
          </div>
        )}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="quiet" onClick={onClose}>Cancel</button>
          <button type="button" onClick={go} disabled={busy}>{busy ? 'Sharing…' : again ? 'Update post' : 'Share'}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
