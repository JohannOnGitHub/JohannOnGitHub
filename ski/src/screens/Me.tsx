// You: ski profile, records and injuries, account, backups, and the intro again.
import { useMemo } from 'react'
import { toast } from '../components/ui'
import { ARTIFACT } from '../lib/artifactDb'
import { CLOUD, signOut, useAuth } from '../lib/cloud'
import { exportJson, importJson, live, upsert, useStore } from '../lib/store'
import { ProfileCard } from './Profile'
import { FeedbackButton, FeedbackInbox } from '../components/Feedback'
import { isAdmin } from '../lib/feedback'
import { useAsync } from '../components/ui'

export default function Me() {
  const auth = useAuth()
  const all = useStore((s) => s.profile)
  const p = useMemo(() => live(all)[0], [all])
  const admin = useAsync(CLOUD ? 'is-admin' : null, isAdmin)
  return (
    <>
      <div className="head">
        <div>
          <div className="hero-eyebrow">You</div>
          <h1>{p?.name || 'Your profile'}</h1>
          <p>Level, home town, records and injuries. Your home town sets the distances and the travel options.</p>
        </div>
      </div>
      <ProfileCard />
      <section className="panel">
        <h2>Account and data</h2>
        {ARTIFACT ? (
          <p className="small muted">Everything you change here is saved to this page and follows you to any device where you open it on claude.ai.</p>
        ) : CLOUD ? (
          <p className="small">Signed in as <b>{auth.email}</b>. Your data is saved to your account and is private to you.</p>
        ) : (
          <p className="small muted">Everything is saved on this device.</p>
        )}
        <div className="row">
          <button
            type="button"
            className="quiet"
            onClick={() => {
              const blob = new Blob([exportJson()], { type: 'application/json' })
              const a = document.createElement('a')
              a.href = URL.createObjectURL(blob)
              a.download = `ski-base-${new Date().toISOString().slice(0, 10)}.json`
              a.click()
              URL.revokeObjectURL(a.href)
            }}
          >
            Export a backup
          </button>
          <label className="btn ghost" style={{ cursor: 'pointer' }}>
            Import a backup
            <input type="file" accept="application/json" hidden onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              toast(importJson(await f.text()) ? 'Backup merged in' : 'That file is not a Ski Base backup')
              e.target.value = ''
            }} />
          </label>
          {p && <button type="button" className="quiet" onClick={() => { upsert('profile', { ...p, onboarded: false }); location.hash = 'home' }}>Show the intro again</button>}
          {CLOUD && <button type="button" className="danger" style={{ marginLeft: 'auto' }} onClick={() => void signOut()}>Sign out</button>}
        </div>
      </section>
      {CLOUD && (
        <section className="panel">
          <div className="between"><h2>Feedback</h2><FeedbackButton /></div>
          <p className="small muted">Something not working, or an idea for the app? Tap the speech bubble here or at the top of any page to send it, with screenshots.</p>
        </section>
      )}
      {admin.data && <FeedbackInbox />}
    </>
  )
}
