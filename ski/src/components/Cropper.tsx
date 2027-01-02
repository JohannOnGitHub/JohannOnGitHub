// Crop a picture to a square for a profile picture: drag to move, pinch or slide to zoom.
// Returns a 480 × 480 JPEG. No library: an image in a square frame, moved with pointer events.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const OUT = 480

export function Cropper({ file, onDone, onCancel }: { file: File; onDone: (b: Blob) => void; onCancel: () => void }) {
  const [url] = useState(() => URL.createObjectURL(file))
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [z, setZ] = useState(1) // zoom: 1 = the picture just covers the frame
  const [at, setAt] = useState({ x: 0, y: 0 }) // offset of the picture's centre from the frame's centre, in screen px
  const box = useRef<HTMLDivElement>(null)
  const [S, setS] = useState(300)
  const pts = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ d: number; z: number } | null>(null)

  useEffect(() => () => URL.revokeObjectURL(url), [url])
  useEffect(() => {
    const i = new Image()
    i.onload = () => setImg(i)
    i.src = url
  }, [url])
  useEffect(() => { if (box.current) setS(box.current.clientWidth) }, [img])

  const base = img ? S / Math.min(img.naturalWidth, img.naturalHeight) : 1
  const scale = base * z
  const dw = (img?.naturalWidth ?? 0) * scale, dh = (img?.naturalHeight ?? 0) * scale
  const clamp = (p: { x: number; y: number }, w = dw, h = dh) => ({
    x: Math.max(-(w - S) / 2, Math.min((w - S) / 2, p.x)),
    y: Math.max(-(h - S) / 2, Math.min((h - S) / 2, p.y)),
  })
  const zoomTo = (nz: number) => {
    const k = Math.max(1, Math.min(4, nz))
    const w = (img?.naturalWidth ?? 0) * base * k, h = (img?.naturalHeight ?? 0) * base * k
    setAt((p) => clamp({ x: (p.x * k) / z, y: (p.y * k) / z }, w, h))
    setZ(k)
  }

  const down = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture(e.pointerId)
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()]
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), z }
    }
  }
  const move = (e: React.PointerEvent) => {
    const prev = pts.current.get(e.pointerId)
    if (!prev) return
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pts.current.size === 2 && pinch.current) {
      const [a, b] = [...pts.current.values()]
      zoomTo(pinch.current.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.d))
    } else if (pts.current.size === 1) {
      setAt((p) => clamp({ x: p.x + e.clientX - prev.x, y: p.y + e.clientY - prev.y }))
    }
  }
  const up = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId)
    if (pts.current.size < 2) pinch.current = null
  }

  const save = () => {
    if (!img) return
    const c = document.createElement('canvas')
    c.width = c.height = OUT
    const ctx = c.getContext('2d')!
    const sx = (dw / 2 - at.x - S / 2) / scale, sy = (dh / 2 - at.y - S / 2) / scale, size = S / scale
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, sx, sy, size, size, 0, 0, OUT, OUT)
    c.toBlob((b) => b && onDone(b), 'image/jpeg', 0.88)
  }

  return createPortal(
    <div className="lightbox cropper" role="dialog" aria-label="Crop your picture">
      <div className="crop-card">
        <h2>Crop your picture</h2>
        <p className="small muted">Drag to move it. Pinch or use the slider to zoom.</p>
        <div ref={box} className="crop-frame" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          onWheel={(e) => zoomTo(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}>
          {img && <img src={url} alt="" draggable={false} style={{ width: dw, height: dh, transform: `translate(${S / 2 - dw / 2 + at.x}px, ${S / 2 - dh / 2 + at.y}px)` }} />}
          <span className="crop-ring" aria-hidden="true" />
        </div>
        <label className="crop-zoom"><span aria-hidden="true">−</span>
          <input type="range" min={1} max={4} step={0.01} value={z} onChange={(e) => zoomTo(Number(e.target.value))} aria-label="Zoom" />
          <span aria-hidden="true">+</span></label>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="quiet" onClick={onCancel}>Cancel</button>
          <button type="button" onClick={save} disabled={!img}>Use this picture</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
