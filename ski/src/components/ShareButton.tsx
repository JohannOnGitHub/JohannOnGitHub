// "Share to feed" on a ski day or a skill: opens the share sheet. Shows "In the feed" once
// shared; Update opens the sheet again with the latest words and photos.
import { useState } from 'react'
import { CLOUD } from '../lib/cloud'
import { unshare, useShared, type Share } from '../lib/social'
import { ShareSheet } from './ShareSheet'
import { toast } from './ui'

export function ShareButton({ make, onText }: { make: () => Share; onText?: (t: string) => void }) {
  const s = make()
  const shared = useShared(s.kind, s.ref)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  if (!CLOUD) return null
  const remove = async () => {
    if (!shared) return
    setBusy(true)
    try { await unshare(shared); toast('Removed from the feed') } catch (e) { toast((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <>
      {shared ? (
        <span className="share-state">
          <span className="small">✓ In the feed</span>
          <button type="button" className="link small" disabled={busy} onClick={() => setOpen(true)}>Update</button>
          <button type="button" className="link small" disabled={busy} onClick={remove}>Remove</button>
        </span>
      ) : (
        <button type="button" className="link share-btn" onClick={() => setOpen(true)}>↗ Share to feed</button>
      )}
      {open && <ShareSheet draft={make()} onText={onText} again={!!shared} onClose={() => setOpen(false)} />}
    </>
  )
}
