// Feed: what other skiers chose to share (days, skills, posts with photos and videos) and the
// comments on them. No likes. #feed is everyone, #feed-u-<id> one skier's page.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { MediaStrip, type Media } from '../components/Media'
import { SKI_TYPE, toast } from '../components/ui'
import { FLAG } from '../data/resorts'
import { CLOUD } from '../lib/cloud'
import {
  addComment, ago, comments as loadComments, deleteComment, feed, FEED_PAGE, leaveFeed, myPerson, person as loadPerson, savePerson, share, unshare,
  type Comment, type Person, type Post,
} from '../lib/social'
import { live, newId, useStore } from '../lib/store'
import type { SkiType } from '../lib/types'

const flag = (c?: string | null) => (c && c in FLAG ? FLAG[c as keyof typeof FLAG] : '')
const KIND: Record<Post['kind'], string> = { day: 'Ski day', skill: 'Skill', note: 'Post' }

export default function Feed({ route }: { route: string }) {
  const userPage = route.startsWith('feed-u-') ? route.slice(7) : null
  const [me, setMe] = useState<Person | null | undefined>(undefined)
  useEffect(() => { void myPerson().then(setMe, () => setMe(null)) }, [])

  if (!CLOUD) return <NoCloud />
  if (me === undefined) return <p className="muted center">Loading…</p>
  if (userPage) return <PersonPage id={userPage} me={me} onMe={setMe} />
  return (
    <>
      <div className="head head-compact">
        <div>
          <div className="label">Ski Base skiers</div>
          <h1>Feed</h1>
          <p className="hide-phone">Days, skills, photos and videos other skiers chose to share. Comment on them; there are no likes.</p>
        </div>
      </div>
      {me ? <Composer me={me} /> : <Join onJoined={setMe} />}
      <Posts me={me} />
    </>
  )
}

const NoCloud = () => <div className="empty"><h3>The feed needs an account</h3><p>Open Ski Base on the website and sign in to see and share with other skiers.</p></div>

/** The feed on Home, under the shortcuts. */
export function FeedSection() {
  const [me, setMe] = useState<Person | null | undefined>(undefined)
  useEffect(() => { void myPerson().then(setMe, () => setMe(null)) }, [])
  if (!CLOUD) return null
  return (
    <section className="stack home-feed" aria-label="Feed">
      <div className="between"><h2>Feed</h2><a className="small" href="#feed">Open the feed ›</a></div>
      {me === undefined ? <p className="muted center">Loading…</p> : <>{me ? <Composer me={me} /> : <Join onJoined={setMe} />}<Posts me={me} /></>}
    </section>
  )
}

/* ---------- Joining: a name and a line about you ---------- */

function Join({ onJoined, initial, onCancel }: { onJoined: (p: Person) => void; initial?: Person; onCancel?: () => void }) {
  const profiles = useStore((s) => s.profile)
  const p = useMemo(() => live(profiles)[0], [profiles])
  const [name, setName] = useState(initial?.name ?? p?.name ?? '')
  const [bio, setBio] = useState(initial?.bio ?? '')
  const [busy, setBusy] = useState(false)
  const go = async () => {
    if (!name.trim()) return toast('Add the name other skiers will see')
    setBusy(true)
    try {
      onJoined(await savePerson({ name, bio: bio.trim().slice(0, 200), level: p?.level ?? null, styles: p?.styles ?? [], country: p?.homeCountry ?? null, rank: null }))
      toast(initial ? 'Profile saved' : 'Welcome to the community')
    } catch (e) { toast((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <section className="panel stack">
      <h2>{initial ? 'Your community profile' : 'Join the community'}</h2>
      {!initial && <p className="small">Everyone signed in to Ski Base will see your name, level, kinds of skiing and country, and whatever you share. Your log, trips and gear stay private: you choose each day or skill to share.</p>}
      <div className="field"><label className="label" htmlFor="j-name">Name shown to others</label><input id="j-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" /></div>
      <div className="field"><label className="label" htmlFor="j-bio">About you (optional)</label><input id="j-bio" maxLength={200} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Home mountain, favourite snow…" /></div>
      <div className="row">
        <button type="button" onClick={go} disabled={busy}>{busy ? 'Saving…' : initial ? 'Save' : 'Join the community'}</button>
        {onCancel && <button type="button" className="quiet" onClick={onCancel}>Cancel</button>}
      </div>
    </section>
  )
}

/* ---------- A free post: words and photos or videos ---------- */

function Composer({ me }: { me: Person }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [media, setMedia] = useState<Media[]>([])
  const [busy, setBusy] = useState(false)
  if (!open) return <button type="button" className="composer-open" onClick={() => setOpen(true)}><span className="avatar">{me.name[0]?.toUpperCase()}</span><span>Share something with other skiers…</span></button>
  const post = async () => {
    if (!text.trim() && !media.length) return
    setBusy(true)
    try {
      const [first, ...rest] = text.trim().split('\n')
      await share({ kind: 'note', ref: newId('note'), title: (first || 'Photos').slice(0, 120), body: rest.join('\n').trim(), media })
      setText(''); setMedia([]); setOpen(false)
      toast('Shared')
      window.dispatchEvent(new Event('feed:refresh'))
    } catch (e) { toast((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <section className="panel stack">
      <label className="label" htmlFor="c-text">New post</label>
      <textarea id="c-text" rows={3} maxLength={2100} value={text} onChange={(e) => setText(e.target.value)} placeholder="First line is the title" autoFocus />
      <MediaStrip media={media} onChange={setMedia} />
      <div className="row">
        <button type="button" onClick={post} disabled={busy || (!text.trim() && !media.length)}>{busy ? 'Sharing…' : 'Share'}</button>
        <button type="button" className="quiet" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      <p className="small muted">To share a ski day or a skill, use Share to feed on it in Log or Skills.</p>
    </section>
  )
}

/* ---------- The list ---------- */

function Posts({ me, user }: { me: Person | null; user?: string }) {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [more, setMore] = useState(false)
  const [err, setErr] = useState('')
  const load = useCallback(() => {
    feed({ user }).then((p) => { setPosts(p); setMore(p.length === FEED_PAGE); setErr('') }, (e) => setErr((e as Error).message))
  }, [user])
  useEffect(() => {
    load()
    window.addEventListener('feed:refresh', load)
    return () => window.removeEventListener('feed:refresh', load)
  }, [load])
  if (err) return <div className="empty"><p>{err}</p><div><button type="button" onClick={load}>Try again</button></div></div>
  if (!posts) return <p className="muted center">Loading the feed…</p>
  if (!posts.length) return <div className="empty"><h3>Nothing here yet</h3><p>{user ? 'No posts shared yet.' : 'Be the first: share a ski day from Log or a skill from Skills.'}</p></div>
  return (
    <div className="stack">
      {posts.map((p) => <PostCard key={p.id} p={p} me={me} onGone={() => setPosts(posts.filter((x) => x.id !== p.id))} />)}
      {more && <button type="button" className="quiet" onClick={() => feed({ user, before: posts[posts.length - 1].created_at }).then((n) => { setPosts([...posts, ...n]); setMore(n.length === FEED_PAGE) }, () => toast('Could not load more'))}>Show older posts</button>}
    </div>
  )
}

function Who({ p, when }: { p?: Person; when: string }) {
  if (!p) return null
  return (
    <a className="who" href={`#feed-u-${p.user_id}`}>
      <span className="avatar">{p.name[0]?.toUpperCase()}</span>
      <span><b>{p.name}</b> {flag(p.country)}<small>{[p.level, ago(when)].filter(Boolean).join(' · ')}</small></span>
    </a>
  )
}

function PostCard({ p, me, onGone }: { p: Post; me: Person | null; onGone: () => void }) {
  const [open, setOpen] = useState(false)
  const [n, setN] = useState(p.comments?.[0]?.count ?? 0)
  const mine = me?.user_id === p.user_id
  const remove = async () => {
    if (!confirm('Remove this post from the feed? Its comments go too. Your own log keeps everything.')) return
    try { await unshare(p.id); onGone(); toast('Removed from the feed') } catch (e) { toast((e as Error).message) }
  }
  return (
    <article className="post panel">
      <div className="between">
        <Who p={p.person} when={p.created_at} />
        <span className="tag">{KIND[p.kind]}</span>
      </div>
      <h3>{p.title}</h3>
      {(p.place || p.date) && <p className="small muted">{[p.place, p.date && new Date(p.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })].filter(Boolean).join(' · ')}</p>}
      {p.body && <p className="post-body">{p.body}</p>}
      {p.tags.length > 0 && <div className="chips">{p.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>}
      {p.media.length > 0 && <div className="post-media"><MediaStrip media={p.media} /></div>}
      <div className="row post-actions">
        <button type="button" className="link" aria-expanded={open} onClick={() => setOpen(!open)}>{n ? `${n} ${n === 1 ? 'comment' : 'comments'}` : 'Comment'}</button>
        {mine && <button type="button" className="link" onClick={remove}>Remove from feed</button>}
      </div>
      {open && <Thread post={p} me={me} onCount={setN} />}
    </article>
  )
}

function Thread({ post, me, onCount }: { post: Post; me: Person | null; onCount: (n: number) => void }) {
  const [list, setList] = useState<Comment[] | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { loadComments(post.id).then(setList, () => setList([])) }, [post.id])
  useEffect(() => { if (list) onCount(list.length) }, [list, onCount])
  const send = async () => {
    if (!text.trim()) return
    setBusy(true)
    try { const c = await addComment(post.id, text); setList([...(list ?? []), c]); setText('') } catch (e) { toast((e as Error).message) } finally { setBusy(false) }
  }
  const del = async (c: Comment) => {
    try { await deleteComment(c.id); setList((list ?? []).filter((x) => x.id !== c.id)) } catch (e) { toast((e as Error).message) }
  }
  return (
    <div className="thread">
      {list === null ? <p className="small muted">Loading…</p> : list.map((c) => (
        <div key={c.id} className="comment">
          <a href={`#feed-u-${c.user_id}`} className="avatar sm">{c.person?.name[0]?.toUpperCase()}</a>
          <div>
            <p><a href={`#feed-u-${c.user_id}`}><b>{c.person?.name}</b></a> <span className="small muted">{ago(c.created_at)}</span></p>
            <p className="post-body">{c.body}</p>
            {me && (c.user_id === me.user_id || post.user_id === me.user_id) && <button type="button" className="link small" onClick={() => del(c)}>Delete</button>}
          </div>
        </div>
      ))}
      {me ? (
        <form className="comment-form" onSubmit={(e) => { e.preventDefault(); void send() }}>
          <input aria-label="Write a comment" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment…" />
          <button type="submit" disabled={busy || !text.trim()}>Send</button>
        </form>
      ) : <p className="small muted">Join the community (top of the feed) to comment.</p>}
    </div>
  )
}

/* ---------- One skier ---------- */

function PersonPage({ id, me, onMe }: { id: string; me: Person | null; onMe: (p: Person | null) => void }) {
  const [p, setP] = useState<Person | null | undefined>(undefined)
  const [edit, setEdit] = useState(false)
  useEffect(() => { void loadPerson(id).then(setP, () => setP(null)) }, [id])
  const isMe = me?.user_id === id
  const leave = async () => {
    if (!confirm('Leave the community? Your community profile, everything you shared and your comments are removed. Your own log, trips and skills stay as they are.')) return
    try { await leaveFeed(); onMe(null); toast('You left the community'); location.hash = 'feed' } catch (e) { toast((e as Error).message) }
  }
  if (p === undefined) return <p className="muted center">Loading…</p>
  if (!p) return <div className="empty"><h3>This skier isn't on the feed</h3><div><a className="btn" href="#feed">Back to the feed</a></div></div>
  return (
    <>
      <div className="head head-compact">
        <div>
          <a className="mastery-back" href="#feed">‹ Feed</a>
          <h1>{p.name} {flag(p.country)}</h1>
          <p>{[p.level, p.styles.map((s) => SKI_TYPE[s as SkiType] ?? s).join(', ')].filter(Boolean).join(' · ')}</p>
          {p.bio && <p>{p.bio}</p>}
        </div>
      </div>
      {isMe && (edit
        ? <Join initial={p} onJoined={(x) => { setP(x); onMe(x); setEdit(false) }} onCancel={() => setEdit(false)} />
        : <div className="row"><button type="button" className="quiet" onClick={() => setEdit(true)}>Edit profile</button><button type="button" className="link" onClick={leave}>Leave the community</button></div>)}
      <Posts me={me} user={id} />
    </>
  )
}
