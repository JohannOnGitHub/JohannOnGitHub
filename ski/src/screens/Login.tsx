// Sign in, create an account, reset a forgotten password, or set a new one after the reset link.
import { useState } from 'react'
import { Scene } from '../components/Scene'
import { resetPassword, setNewPassword, signIn, signUp } from '../lib/cloud'

type Mode = 'in' | 'up' | 'forgot'

export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M30 60 44 30l4 3 15 19v8z" fill="#8fb4da" />
        <path d="M0 60 27 18l6 7 3-2 16 37z" fill="currentColor" />
        <path d="M28 24c4 5-4 9-1 13s10 5 4 11-10 6-7 12" fill="none" stroke="#5aa2e6" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      Ski Base
    </span>
  )
}

export default function Login({ recovery = false }: { recovery?: boolean }) {
  const [mode, setMode] = useState<Mode>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    if (recovery || mode !== 'forgot') {
      if (password.length < 8) return setError('Use a password of at least 8 characters.')
    }
    setBusy(true)
    try {
      if (recovery) {
        const err = await setNewPassword(password)
        if (err) setError(err)
      } else if (mode === 'in') {
        const err = await signIn(email.trim(), password)
        if (err) setError(err)
      } else if (mode === 'up') {
        const res = await signUp(email.trim(), password)
        if (res === 'confirm') setInfo(`Almost there: we sent a link to ${email.trim()}. Open it on this device to finish creating your account.`)
        else if (res) setError(res)
      } else {
        const err = await resetPassword(email.trim())
        if (err) setError(err)
        else setInfo(`If ${email.trim()} has an account, a link to choose a new password is on its way.`)
      }
    } finally {
      setBusy(false)
    }
  }

  const title = recovery ? 'Choose a new password' : mode === 'in' ? 'Welcome back' : mode === 'up' ? 'Create your account' : 'Forgot your password?'
  return (
    <div className="login">
      <Scene place="riksgransen" className="login-scene" snow caption={false} />
      <form className="login-card" onSubmit={submit} noValidate>
        <Brand />
        <p className="login-tag">Your skiing, all in one place: trips, snow, gear and every day on the mountain.</p>
        {!recovery && mode !== 'forgot' && (
          <div className="seg login-seg" role="tablist" aria-label="Sign in or create an account">
            <button type="button" role="tab" aria-selected={mode === 'in'} aria-pressed={mode === 'in'} onClick={() => { setMode('in'); setError(null); setInfo(null) }}>Sign in</button>
            <button type="button" role="tab" aria-selected={mode === 'up'} aria-pressed={mode === 'up'} onClick={() => { setMode('up'); setError(null); setInfo(null) }}>Create account</button>
          </div>
        )}
        <h1>{title}</h1>
        {!recovery && (
          <div className="field">
            <label className="label" htmlFor="l-email">Email</label>
            <input id="l-email" type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        )}
        {(recovery || mode !== 'forgot') && (
          <div className="field">
            <label className="label" htmlFor="l-pass">{recovery ? 'New password' : 'Password'}</label>
            <input id="l-pass" type="password" autoComplete={mode === 'in' && !recovery ? 'current-password' : 'new-password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            {(mode === 'up' || recovery) && <span className="small muted">At least 8 characters.</span>}
          </div>
        )}
        {error && <p className="login-msg bad" role="alert">{error}</p>}
        {info && <p className="login-msg" role="status">{info}</p>}
        <button type="submit" className="login-go" disabled={busy}>
          {busy ? 'One moment…' : recovery ? 'Save new password' : mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create account' : 'Send reset link'}
        </button>
        {!recovery && (
          mode === 'forgot'
            ? <button type="button" className="link" onClick={() => { setMode('in'); setError(null); setInfo(null) }}>Back to sign in</button>
            : mode === 'in' && <button type="button" className="link" onClick={() => { setMode('forgot'); setError(null); setInfo(null) }}>Forgot your password?</button>
        )}
        <p className="small muted login-fine">Free for friends. Your data is private to your account.</p>
      </form>
    </div>
  )
}
