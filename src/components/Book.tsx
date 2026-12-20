import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Design, Topper } from '../types'
import { SHAPES } from '../shapes/shapes'
import { darken, readableText } from '../lib/color'
import { useMedia } from '../lib/useMedia'
import { IconBack, IconCake, IconClose, IconNext } from './Icons'

/**
 * A flip-book of every achievement on a cake.
 *   wide screens : two-page spreads  [photo | story], pages turn like a real book
 *   narrow screens: one page at a time, same 3D page-turn
 * Page order: cover, (photo, story) per topper, the end.
 */
interface Props {
  title: string
  design: Design
  toppers: Topper[]
  /** index of the topper to open at (null = start at the cover) */
  startIndex: number | null
  onClose: () => void
}

const initial = (t: Topper) => (t.author?.trim()?.[0] ?? '').toUpperCase()

function Cover({ title, design, n }: { title: string; design: Design; n: number }) {
  const ink = readableText(design.plate)
  return (
    <div className="pg cover" style={{ background: design.plate, color: ink }}>
      <div className="cover-frame" style={{ borderColor: `${ink}66` }}>
        <span className="cover-icon"><IconCake /></span>
        <h2>{title || 'Our year'}</h2>
        <p>{n} achievement{n === 1 ? '' : 's'}</p>
        <small>Tap Next to open</small>
      </div>
    </div>
  )
}

function PhotoPage({ t, i }: { t: Topper; i: number }) {
  const sh = SHAPES[t.shape] ?? SHAPES.heart
  return (
    <div className="pg paper">
      {t.image ? (
        <figure className="polaroid" style={{ ['--tilt' as string]: `${i % 2 ? 1.6 : -1.6}deg` }}>
          <img src={t.image} alt={t.text ? `Photo for: ${t.text}` : 'Achievement photo'} draggable={false} />
          <figcaption>{t.author || `Memory ${i + 1}`}</figcaption>
        </figure>
      ) : (
        <div className="bigshape" aria-hidden>
          <svg viewBox="0 0 1 1">
            <path d={sh.path} fill={t.color} stroke={darken(t.color, 0.25)} strokeWidth=".02" />
          </svg>
          <span style={{ color: readableText(t.color) }}>{initial(t) || i + 1}</span>
        </div>
      )}
      <span className="folio left">{i * 2 + 2}</span>
    </div>
  )
}

function StoryPage({ t, i, n }: { t: Topper; i: number; n: number }) {
  const sh = SHAPES[t.shape] ?? SHAPES.heart
  const long = t.text.length > 90
  return (
    <div className="pg paper story" style={{ ['--accent-card' as string]: t.color }}>
      <div className="story-top">
        <svg viewBox="0 0 1 1" width="28" height="28" aria-hidden>
          <path d={sh.path} fill={t.color} stroke={darken(t.color, 0.25)} strokeWidth=".05" />
        </svg>
        <small>Achievement {i + 1} of {n}</small>
      </div>
      <blockquote className={long ? 'long' : ''}>{t.text || 'A moment worth remembering.'}</blockquote>
      <div className="story-by">
        {t.author ? <span>— {t.author}</span> : <span />}
      </div>
      <span className="story-rule" style={{ background: t.color }} />
      <span className="folio right">{i * 2 + 3}</span>
    </div>
  )
}

function EndPage({ n }: { n: number }) {
  return (
    <div className="pg paper end">
      <h2>The end</h2>
      <p>{n} achievement{n === 1 ? '' : 's'}, and one very good cake.</p>
      <Link className="btn primary" to="/create">Bake your own</Link>
    </div>
  )
}

interface Leaf { front: ReactNode; back?: ReactNode }

export function Book({ title, design, toppers, startIndex, onClose }: Props) {
  const n = toppers.length
  const wide = useMedia('(min-width: 760px)')
  const [f, setF] = useState(0)
  const [prev, setPrev] = useState(0)
  const closeRef = useRef<HTMLButtonElement>(null)

  const pages = useMemo<ReactNode[]>(
    () => [
      <Cover key="cover" title={title} design={design} n={n} />,
      ...toppers.flatMap((t, i) => [
        <PhotoPage key={`p${t.id}`} t={t} i={i} />,
        <StoryPage key={`s${t.id}`} t={t} i={i} n={n} />,
      ]),
      <EndPage key="end" n={n} />,
    ],
    [title, design, toppers, n],
  )

  const leaves = useMemo<Leaf[]>(() => {
    if (!wide) return pages.map((p) => ({ front: p }))
    const out: Leaf[] = []
    for (let i = 0; i < pages.length; i += 2) out.push({ front: pages[i], back: pages[i + 1] })
    return out
  }, [pages, wide])

  const maxF = wide ? leaves.length : leaves.length - 1
  const go = (to: number) => {
    const next = Math.max(0, Math.min(maxF, to))
    setPrev(f)
    setF(next)
  }

  // open: start closed, then turn pages up to the card that was clicked
  const target = startIndex === null ? 0 : wide ? startIndex + 1 : startIndex * 2 + 1
  useEffect(() => {
    setF(0)
    setPrev(0)
    if (!target) return
    const id = setTimeout(() => {
      setPrev(0)
      setF(Math.min(target, wide ? leaves.length : leaves.length - 1))
    }, 520)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wide, startIndex])

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(f + 1)
      if (e.key === 'ArrowLeft') go(f - 1)
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  })

  const touch = useRef<number | null>(null)

  const label = (() => {
    if (wide) return f === 0 ? 'Cover' : f > n ? 'The end' : `${f} of ${n}`
    return f === 0 ? 'Cover' : f >= pages.length - 1 ? 'The end' : `${Math.ceil(f / 2)} of ${n}`
  })()

  const delayFor = (k: number) => {
    const forward = f > prev
    if (forward && k >= prev && k < f) return Math.min((k - prev) * 80, 640)
    if (!forward && k >= f && k < prev) return Math.min((prev - 1 - k) * 80, 640)
    return 0
  }

  const state = wide ? (f === 0 ? 'closed' : f >= leaves.length ? 'ended' : 'open') : 'open'

  return (
    <div className="book-modal" role="dialog" aria-modal="true" aria-label={`${title} — achievements book`}>
      <button className="book-scrim" aria-label="Close book" onClick={onClose} tabIndex={-1} />
      <div className="book-top">
        <button ref={closeRef} className="icon-btn light" onClick={onClose} aria-label="Close book"><IconClose /></button>
        <span className="book-title">{title}</span>
      </div>

      <div
        className={`book ${wide ? 'wide' : 'narrow'} ${state}`}
        onPointerDown={(e) => { touch.current = e.clientX }}
        onPointerUp={(e) => {
          if (touch.current === null) return
          const dx = e.clientX - touch.current
          touch.current = null
          if (dx < -50) go(f + 1)
          else if (dx > 50) go(f - 1)
        }}
      >
        {leaves.map((l, k) => {
          const flipped = k < f
          return (
            <div
              key={k}
              className={`leaf ${flipped ? 'flipped' : ''}`}
              style={{ zIndex: flipped ? k : leaves.length - k, transitionDelay: `${delayFor(k)}ms, ${flipped ? delayFor(k) + 600 : 0}ms` }}
              aria-hidden={wide ? undefined : k !== f}
            >
              <div className="face front">{l.front}</div>
              {l.back && <div className="face back">{l.back}</div>}
            </div>
          )
        })}
      </div>

      <div className="book-nav">
        <button className="btn secondary" onClick={() => go(f - 1)} disabled={f === 0} aria-label="Previous page">
          <IconBack /> <span>Back</span>
        </button>
        <span className="book-count" role="status" aria-live="polite">{label}</span>
        <button className="btn primary" onClick={() => go(f + 1)} disabled={f >= maxF} aria-label="Next page">
          <span>Next</span> <IconNext />
        </button>
      </div>
    </div>
  )
}
