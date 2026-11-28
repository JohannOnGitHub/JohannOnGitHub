// Swipe left to delete. The row follows the finger as soon as the movement is clearly
// sideways (no long press). Past a third of the width, or a quick flick, it slides out
// and the item is deleted, with Undo in the toast. Vertical scrolling is left to the browser.
import { useRef, useState, type ReactNode } from 'react'
import { remove, upsert, type Collection } from '../lib/store'
import type { State } from '../lib/types'
import { toast } from './ui'

const LOCK = 8 // px of movement before deciding between a swipe and a scroll
const OPEN = 0.33 // share of the width that commits the delete
const FLICK = 0.5 // px per ms: a quick flick commits even when short

export function Swipe({ children, onDelete, label = 'Delete', className }: { children: ReactNode; onDelete: () => void; label?: string; className?: string }) {
  const el = useRef<HTMLDivElement>(null)
  const g = useRef<{ x: number; y: number; t: number; id: number; mode: 'idle' | 'swipe' | 'scroll'; dx: number; lastX: number; lastT: number; v: number } | null>(null)
  const [dx, setDx] = useState(0)
  const [phase, setPhase] = useState<'rest' | 'drag' | 'back' | 'out' | 'gone'>('rest')
  const suppressClick = useRef(false)

  const end = () => {
    const s = g.current
    g.current = null
    if (!s || s.mode !== 'swipe') return
    const w = el.current?.offsetWidth ?? 320
    if (-s.dx > w * OPEN || (s.v < -FLICK && s.dx < -40)) {
      setPhase('out')
      setDx(-w - 40)
      setTimeout(() => {
        setPhase('gone')
        setTimeout(onDelete, 180)
      }, 200)
    } else {
      setPhase('back')
      setDx(0)
    }
  }

  return (
    <div
      ref={el}
      className={`swipe ${phase === 'gone' ? 'swipe-gone' : ''} ${className ?? ''}`}
      style={phase === 'gone' ? { height: el.current?.offsetHeight } : undefined}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return
        const t = e.target as HTMLElement
        if (t.closest('input, textarea, [contenteditable], .no-swipe')) return
        g.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, mode: 'idle', dx: 0, lastX: e.clientX, lastT: e.timeStamp, v: 0 }
      }}
      onPointerMove={(e) => {
        const s = g.current
        if (!s || s.id !== e.pointerId || s.mode === 'scroll') return
        const mx = e.clientX - s.x
        const my = e.clientY - s.y
        if (s.mode === 'idle') {
          if (Math.abs(mx) < LOCK && Math.abs(my) < LOCK) return
          if (Math.abs(my) > Math.abs(mx) || mx > 0) {
            s.mode = 'scroll'
            return
          }
          s.mode = 'swipe'
          suppressClick.current = true
          el.current?.setPointerCapture(e.pointerId)
          setPhase('drag')
        }
        const dt = Math.max(1, e.timeStamp - s.lastT)
        s.v = 0.7 * ((e.clientX - s.lastX) / dt) + 0.3 * s.v
        s.lastX = e.clientX
        s.lastT = e.timeStamp
        // full follow to the left, a little rubber band to the right
        s.dx = mx < 0 ? mx : mx * 0.2
        setDx(s.dx)
      }}
      onPointerUp={end}
      onPointerCancel={() => {
        // The browser took over (vertical scroll): snap back.
        g.current = null
        setPhase('back')
        setDx(0)
      }}
      onClickCapture={(e) => {
        if (suppressClick.current) {
          e.stopPropagation()
          e.preventDefault()
          suppressClick.current = false
        }
      }}
    >
      <div className="swipe-bg" aria-hidden="true" style={{ opacity: Math.min(1, -dx / 60) }}>
        <span>{label}</span>
      </div>
      <div className={`swipe-fg ${phase === 'drag' ? '' : 'swipe-anim'}`} style={{ transform: dx ? `translateX(${dx}px)` : undefined }} onTransitionEnd={() => phase === 'back' && setPhase('rest')}>
        {children}
      </div>
    </div>
  )
}

/** Deletes a record and offers Undo, which puts it back as it was. */
export function deleteWithUndo<C extends Collection>(c: C, rec: State[C][number], text: string) {
  remove(c, rec.id)
  toast(text, () => upsert(c, { ...rec, deleted: undefined }))
}
