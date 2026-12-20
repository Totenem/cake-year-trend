import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { Design, Format, Topper } from '../types'
import { CAKE_STYLES, SHAPES, SHAPE_IDS } from '../shapes/shapes'
import { darken, readableText } from '../lib/color'
import { SCENE_W, placeToppers, type Placed } from '../lib/layout'

export { SCENE_W }
export const STAGE_H = 450
export const sceneH = (f: Format) => (f === 'story' ? 640 : 450)

const DECO: Record<string, string> = {
  none: 'none',
  dots:
    'radial-gradient(circle, rgba(255,255,255,.75) 2.5px, transparent 3.5px), radial-gradient(circle, rgba(255,255,255,.5) 1.8px, transparent 2.8px)',
  snow: 'radial-gradient(circle, rgba(255,255,255,.95) 3px, transparent 4px), radial-gradient(circle, rgba(255,255,255,.7) 2px, transparent 3px)',
}
const DECO_SIZE: Record<string, string> = { none: 'auto', dots: '40px 40px, 40px 40px', snow: '70px 70px, 46px 46px' }
const DECO_POS: Record<string, string> = { none: '0 0', dots: '0 0, 20px 20px', snow: '0 0, 23px 31px' }

const FONT_SCALE: Record<string, number> = { star: 0.72, diamond: 0.8, cloud: 0.9, heart: 0.95, flag: 0.9 }
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

interface Props {
  design: Design
  toppers: Topper[]
  format?: Format
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  onMove?: (id: string, x: number, y: number) => void
  onMoveEnd?: (id: string) => void
  /** Read-only mode: cards become buttons that open the story book. */
  onOpen?: (id: string) => void
  /** Cards pop in one after another (viewer only, never during export). */
  animateIn?: boolean
}

/** Instagram-grid style photo wall behind the cake. */
function Collage({ images, height, tint }: { images: string[]; height: number; tint: string }) {
  if (images.length === 0) return null
  const tile = SCENE_W / 3
  const rows = Math.ceil(height / tile)
  const cells = Array.from({ length: rows * 3 }, (_, i) => images[(i + Math.floor(i / 3)) % images.length])
  return (
    <>
      <div className="collage" style={{ gridTemplateRows: `repeat(${rows}, ${tile}px)` }}>
        {cells.map((src, i) => (
          <img key={i} src={src} alt="" crossOrigin="anonymous" draggable={false} />
        ))}
      </div>
      <div className="collage-tint" style={{ background: tint }} />
    </>
  )
}

export function CakeScene({ design, toppers, format = 'post', selectedId, onSelect, onMove, onMoveEnd, onOpen, animateIn }: Props) {
  const H = sceneH(format)
  const stageTop = format === 'story' ? H - STAGE_H - 50 : 0
  const stageRef = useRef<HTMLDivElement>(null)
  const drag = useRef<string | null>(null)
  const st = CAKE_STYLES[design.style]
  const titleColor = readableText(design.bg)
  const placed = useMemo(() => placeToppers(toppers), [toppers])
  const images = useMemo(() => toppers.map((t) => t.image).filter((v): v is string => !!v), [toppers])
  const collage = !!design.collage && images.length > 0

  const down = (e: PointerEvent<HTMLDivElement>, t: Topper) => {
    if (!onMove) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = t.id
    onSelect?.(t.id)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !onMove || !stageRef.current) return
    const r = stageRef.current.getBoundingClientRect()
    onMove(
      drag.current,
      clamp(((e.clientX - r.left) / r.width) * 100, 14, 86),
      clamp(((e.clientY - r.top) / r.height) * 100, 14, 64),
    )
  }
  const up = () => {
    if (drag.current) onMoveEnd?.(drag.current)
    drag.current = null
  }

  const drips: ReactNode[] = []
  if (st.drip) {
    const lens = [16, 30, 12, 24, 18, 34, 14, 26, 20, 28]
    lens.forEach((l, i) => {
      const x0 = 62 + i * 23.6
      drips.push(<path key={i} d={`M${x0} 300 v${l} a5.9 5.9 0 0 0 11.8 0 v-${l} z`} fill={design.frosting} />)
    })
  }

  return (
    <div
      className="scene"
      style={{
        width: SCENE_W,
        height: H,
        backgroundColor: design.bg,
        backgroundImage: collage ? 'none' : DECO[design.deco],
        backgroundSize: DECO_SIZE[design.deco],
        backgroundPosition: DECO_POS[design.deco],
      }}
      onPointerDown={() => onSelect?.(null)}
    >
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
        <defs>
          {SHAPE_IDS.map((id) => (
            <clipPath key={id} id={`clip-${id}`} clipPathUnits="objectBoundingBox">
              <path d={SHAPES[id].path} />
            </clipPath>
          ))}
        </defs>
      </svg>

      {collage && <Collage images={images} height={H} tint={`${design.bg}b3`} />}

      {design.title && (
        <div className="scene-title-wrap" style={{ top: format === 'story' ? 70 : 14 }}>
          <div
            className={`scene-title ${collage ? 'pill' : ''}`}
            style={{ color: titleColor, background: collage ? design.bg : 'transparent' }}
          >
            {design.title}
          </div>
        </div>
      )}

      <div ref={stageRef} className="stage" style={{ top: stageTop, width: SCENE_W, height: STAGE_H }}>
        <svg width={SCENE_W} height={STAGE_H} viewBox={`0 0 ${SCENE_W} ${STAGE_H}`} style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="shade" x1="0" x2="1">
              <stop offset="0" stopColor="#000" stopOpacity=".16" />
              <stop offset=".25" stopColor="#000" stopOpacity="0" />
              <stop offset=".75" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#000" stopOpacity=".2" />
            </linearGradient>
            <pattern id="crumbs" width="14" height="12" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="1.6" fill="#fff" opacity=".35" />
              <circle cx="10" cy="9" r="1.3" fill="#8a5a1d" opacity=".25" />
            </pattern>
          </defs>
          <ellipse cx="180" cy="394" rx="160" ry="32" fill={design.plate} />
          <ellipse cx="180" cy="390" rx="148" ry="26" fill="#fff" opacity=".35" />
          <path d="M62 300 V372 A118 22 0 0 0 298 372 V300Z" fill={st.sponge} />
          {st.crumbs && <path d="M62 300 V372 A118 22 0 0 0 298 372 V300Z" fill="url(#crumbs)" />}
          <path d="M62 336 A118 22 0 0 0 298 336" fill="none" stroke={st.line} strokeWidth="5" opacity=".7" />
          <path d="M62 300 V372 A118 22 0 0 0 298 372 V300Z" fill="url(#shade)" />
          {drips}
          <ellipse cx="180" cy="300" rx="118" ry="22" fill={design.frosting} />
          <ellipse cx="180" cy="298" rx="104" ry="17" fill="#fff" opacity=".14" />
          {st.dust &&
            Array.from({ length: 34 }).map((_, i) => (
              <circle
                key={i}
                cx={180 + Math.cos(i * 2.399) * (8 + ((i * 37) % 96))}
                cy={300 + Math.sin(i * 2.399) * (3 + ((i * 17) % 15))}
                r={1.3 + (i % 3) * 0.5}
                fill={darken(design.frosting, 0.35)}
                opacity=".55"
              />
            ))}
          {st.dollops &&
            Array.from({ length: 9 }).map((_, i) => {
              const a = Math.PI + (i * Math.PI) / 8
              return (
                <circle
                  key={i}
                  cx={180 + Math.cos(a) * 112}
                  cy={300 + Math.sin(a) * 20 + 2}
                  r="10"
                  fill={design.frosting}
                  stroke={darken(design.frosting, 0.12)}
                  strokeWidth="1"
                />
              )
            })}
        </svg>

        {placed.map((p, i) => (
          <TopperView
            key={p.t.id}
            p={p}
            z={10 + i}
            selected={selectedId === p.t.id}
            draggable={!!onMove}
            onOpen={onOpen}
            delay={animateIn ? i * 90 : undefined}
            onDown={down}
            onMove={move}
            onUp={up}
          />
        ))}
      </div>
    </div>
  )
}

function TopperView({
  p, z, selected, draggable, onOpen, delay, onDown, onMove, onUp,
}: {
  p: Placed
  z: number
  selected: boolean
  draggable: boolean
  onOpen?: (id: string) => void
  delay?: number
  onDown: (e: PointerEvent<HTMLDivElement>, t: Topper) => void
  onMove: (e: PointerEvent<HTMLDivElement>) => void
  onUp: () => void
}) {
  const { t, size } = p
  const sh = SHAPES[t.shape] ?? SHAPES.heart
  const rot = clamp((p.x - 50) * 0.35, -14, 14)
  const cy = (p.y / 100) * STAGE_H
  const stickLen = Math.max(14, 306 - cy)
  const len = t.text.length
  const base = t.image ? (len > 40 ? 8.5 : 10.5) : len <= 16 ? 15 : len <= 40 ? 12 : len <= 80 ? 9.5 : 8
  const fs = base * (FONT_SCALE[t.shape] ?? 1) * (size / 128)
  const textColor = readableText(t.color)
  // photos get more room than text does
  const k = !t.image ? [1, 1, 1, 1] : t.text ? [0.75, 0.8, 0.8, 0.8] : [0.6, 0.5, 0.6, 0.5]
  const [pt, pr, pb, pl] = sh.pad.map((v, i) => v * k[i])

  return (
    <div
      className={`topper${onOpen ? ' clickable' : ''}${delay !== undefined ? ' pop' : ''}`}
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={onOpen ? `Read: ${t.text || 'photo'}${t.author ? ` by ${t.author}` : ''}` : undefined}
      onClick={onOpen ? () => onOpen(t.id) : undefined}
      onKeyDown={onOpen ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(t.id)) : undefined}
      style={{
        ['--d' as string]: `${delay ?? 0}ms`,
        left: `${p.x}%`,
        top: `${p.y}%`,
        width: size,
        height: size,
        zIndex: z,
        transform: `translate(-50%,-50%) rotate(${rot}deg)`,
        cursor: draggable ? 'grab' : 'default',
        touchAction: draggable ? 'none' : 'auto',
      }}
      onPointerDown={(e) => onDown(e, t)}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div className="stick" style={{ height: stickLen, background: t.stick }} />
      <div className="card-shadow">
        <div className="card" style={{ clipPath: `url(#clip-${t.shape})`, background: darken(t.color, 0.22) }}>
          <div className="card-inner" style={{ clipPath: `url(#clip-${t.shape})`, background: t.color }}>
            <div className="card-content" style={{ padding: `${pt}% ${pr}% ${pb}% ${pl}%`, color: textColor, fontSize: fs }}>
              {t.image && (
                <img src={t.image} alt="" crossOrigin="anonymous" draggable={false} style={{ height: t.text ? '52%' : '100%' }} />
              )}
              {t.text && <div className="card-text">{t.text}</div>}
            </div>
          </div>
        </div>
      </div>
      {selected && <div className="sel" />}
    </div>
  )
}

/** Scales a fixed-size scene to its container (display only). */
export function SceneFrame({ format = 'post', children }: { format?: Format; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(SCENE_W)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth || SCENE_W))
    ro.observe(el)
    setW(el.clientWidth || SCENE_W)
    return () => ro.disconnect()
  }, [])
  const H = sceneH(format)
  return (
    <div ref={ref} className="scene-frame" style={{ aspectRatio: `${SCENE_W} / ${H}` }}>
      <div style={{ width: SCENE_W, height: H, transform: `scale(${w / SCENE_W})`, transformOrigin: 'top left' }}>
        {children}
      </div>
    </div>
  )
}
