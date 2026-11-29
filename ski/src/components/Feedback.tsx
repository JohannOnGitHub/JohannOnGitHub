// The feedback button in the top bar and the form it opens; and the admins' inbox.
import { useEffect, useRef, useState } from 'react'
import { KINDS, listFeedback, screenshotUrl, sendFeedback, setFeedbackStatus, type FeedbackKind, type FeedbackRow } from '../lib/feedback'
import { toast, useAsync } from './ui'

export function FeedbackButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="fb-btn" aria-label="Send feedback" title="Send feedback" onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path d="M8 9h8M8 12h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>
      {open && <FeedbackSheet onClose={() => setOpen(false)} />}
    </>
  )
}

function FeedbackSheet({ onClose }: { onClose: () => void }) {
  const [kind, setKind] = useState<FeedbackKind>('bug')
  const [message, setMessage] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const previews = useRef<string[]>([])
  const [urls, setUrls] = useState<string[]>([])
  useEffect(() => {
    previews.current.forEach((u) => URL.revokeObjectURL(u))
    previews.current = files.map((f) => URL.createObjectURL(f))
    setUrls(previews.current)
  }, [files])
  useEffect(() => () => previews.current.forEach((u) => URL.revokeObjectURL(u)), [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [onClose])

  const send = async () => {
    if (!message.trim()) return setError('Write a few words first.')
    setBusy(true)
    setError(null)
    try {
      await sendFeedback(kind, message, files)
      toast('Thanks! Your feedback was sent.')
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="sheet-back" onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="fb-title">
        <div className="between">
          <h2 id="fb-title">Send feedback</h2>
          <button type="button" className="icon-x" aria-label="Close" onClick={onClose} disabled={busy}>×</button>
        </div>
        <p className="small muted">Tell Johann what isn’t working or what you’d like the app to do. A screenshot helps a lot.</p>
        <div className="chips" role="radiogroup" aria-label="What is it about">
          {(Object.keys(KINDS) as FeedbackKind[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} aria-pressed={kind === k} className="chip" onClick={() => setKind(k)}>{KINDS[k]}</button>
          ))}
        </div>
        <textarea id="fb-msg" aria-label="Your feedback" autoFocus rows={5} maxLength={5000} value={message} onChange={(e) => setMessage(e.target.value)}
          placeholder={kind === 'bug' ? 'What happened, and what did you expect? e.g. “On the trip page, the forecast doesn’t load.”' : kind === 'idea' ? 'What would you like to be able to do?' : 'Anything you want to tell us'} />
        <div className="fb-shots">
          {urls.map((u, i) => (
            <div key={u} className="thumb">
              <img src={u} alt={`Screenshot ${i + 1}`} />
              <button type="button" className="thumb-x" aria-label={`Remove screenshot ${i + 1}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          {files.length < 3 && (
            <label className="thumb add fb-add">
              <span aria-hidden="true">＋</span>
              <span className="small">Screenshot</span>
              <input type="file" accept="image/*" multiple hidden onChange={(e) => { setFiles([...files, ...Array.from(e.target.files ?? [])].slice(0, 3)); e.target.value = '' }} />
            </label>
          )}
        </div>
        <p className="note">Take a screenshot first (on iPhone: side button + volume up), then add it here from your photos. Up to 3. The page you’re on and your device type are sent too, to help find bugs.</p>
        {error && <p className="login-msg bad" role="alert">{error}</p>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="quiet" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" onClick={send} disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
        </div>
      </div>
    </div>
  )
}

/** For admins: everyone's feedback, newest first. */
export function FeedbackInbox() {
  const [v, setV] = useState(0)
  const res = useAsync(`fb:${v}`, listFeedback)
  const [show, setShow] = useState<'new' | 'all'>('new')
  const rows = (res.data ?? []).filter((r) => show === 'all' || r.status === 'new')
  const fresh = (res.data ?? []).filter((r) => r.status === 'new').length
  return (
    <section className="panel">
      <div className="between">
        <h2>Feedback inbox {fresh > 0 && <span className="fb-count">{fresh}</span>}</h2>
        <span className="row" style={{ gap: 6 }}>
          <button type="button" className={show === 'new' ? '' : 'quiet'} onClick={() => setShow('new')}>New</button>
          <button type="button" className={show === 'all' ? '' : 'quiet'} onClick={() => setShow('all')}>All</button>
          <button type="button" className="quiet" onClick={() => setV(v + 1)} aria-label="Refresh">↻</button>
        </span>
      </div>
      <p className="small muted">Only you can see this. Messages from everyone using the app.</p>
      {res.loading && <p className="small muted">Loading…</p>}
      {res.error && <p className="small tone-bad">{res.error}</p>}
      {res.data && !rows.length && <p className="small muted">{show === 'new' ? 'No new feedback.' : 'No feedback yet.'}</p>}
      <div className="stack">
        {rows.map((r) => <FeedbackItem key={r.id} r={r} onChange={() => setV(v + 1)} />)}
      </div>
    </section>
  )
}

function FeedbackItem({ r, onChange }: { r: FeedbackRow; onChange: () => void }) {
  const [open, setOpen] = useState<string | null>(null)
  const shots = useAsync(r.screenshots.length ? `shots:${r.id}` : null, () => Promise.all(r.screenshots.map(screenshotUrl)))
  return (
    <article className={`fb-item ${r.status === 'done' ? 'is-done' : ''}`}>
      <div className="between">
        <span className={`tag fb-kind fb-${r.kind}`}>{KINDS[r.kind]}</span>
        <span className="small muted">{new Date(r.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <p style={{ whiteSpace: 'pre-wrap' }}>{r.message}</p>
      {shots.data && (
        <div className="photos">
          {shots.data.map((u, i) => u && <button key={u} type="button" className="thumb" onClick={() => setOpen(u)} aria-label={`Open screenshot ${i + 1}`}><img src={u} alt="" /></button>)}
        </div>
      )}
      <p className="small muted">{[r.email, r.page && `on ${r.page}`, r.device && deviceName(r.device)].filter(Boolean).join(' · ')}</p>
      <div className="row">
        {r.status === 'new'
          ? <button type="button" className="quiet" onClick={() => setFeedbackStatus(r.id, 'done').then(onChange, (e: Error) => toast(e.message))}>Mark as done</button>
          : <button type="button" className="link" onClick={() => setFeedbackStatus(r.id, 'new').then(onChange, (e: Error) => toast(e.message))}>Mark as new</button>}
        {r.email && <a className="small" href={`mailto:${r.email}?subject=${encodeURIComponent('Your Ski Base feedback')}`}>Reply by email</a>}
      </div>
      {open && (
        <div className="lightbox" onClick={() => setOpen(null)}>
          <img src={open} alt="Screenshot" />
          <button type="button" className="quiet" onClick={() => setOpen(null)}>Close</button>
        </div>
      )}
    </article>
  )
}

const deviceName = (ua: string) => {
  const size = ua.split(' · ')[1] ?? ''
  const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Other'
  const browser = /CriOS|Chrome/.test(ua) ? 'Chrome' : /FxiOS|Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : ''
  return [os, browser, size].filter(Boolean).join(', ')
}
