// "Share to feed" on a ski day or a skill. Shows "In the feed" once shared; sharing again
// updates the post with the latest words and photos.
import { useState } from 'react'
import { CLOUD } from '../lib/cloud'
import { share, unshare, useShared, type Share } from '../lib/social'
import { toast } from './ui'

export function ShareButton({ make }: { make: () => Share }) {
  const s = make()
  const shared = useShared(s.kind, s.ref)
  const [busy, setBusy] = useState(false)
  if (!CLOUD) return null
  const go = async () => {
    setBusy(true)
    try {
      await share(make())
      toast(shared ? 'Feed post updated' : 'Shared to the feed')
    } catch (e) {
      const m = (e as Error).message
      toast(m)
      if (/join the community/i.test(m)) location.hash = 'feed'
    } finally { setBusy(false) }
  }
  const remove = async () => {
    if (!shared) return
    setBusy(true)
    try { await unshare(shared); toast('Removed from the feed') } catch (e) { toast((e as Error).message) } finally { setBusy(false) }
  }
  return shared ? (
    <span className="share-state">
      <span className="small">✓ In the feed</span>
      <button type="button" className="link small" disabled={busy} onClick={go}>Update</button>
      <button type="button" className="link small" disabled={busy} onClick={remove}>Remove</button>
    </span>
  ) : (
    <button type="button" className="link share-btn" disabled={busy} onClick={go}>{busy ? 'Sharing…' : '↗ Share to feed'}</button>
  )
}
