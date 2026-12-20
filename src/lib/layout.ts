import type { Topper } from '../types'

export const SCENE_W = 360

/** x=0,y=0 means "auto-arranged"; a topper the user dragged always has x>=8. */
export const isAuto = (t: Topper) => t.x === 0 && t.y === 0

export const cardSize = (n: number) => (n <= 1 ? 168 : n <= 3 ? 146 : n <= 6 ? 118 : n <= 9 ? 102 : 90)

export interface Placed {
  t: Topper
  x: number // percent of stage width
  y: number // percent of stage height
  size: number // px in scene space
}

/**
 * Arranges auto toppers in a pyramid (fewer at the back, more at the front) sized so
 * cards never leave the canvas. Manually placed toppers keep their own x/y.
 */
export function placeToppers(toppers: Topper[]): Placed[] {
  const size = cardSize(toppers.length)
  const autos = toppers.filter(isAuto)
  const m = autos.length
  const rows = Math.ceil(m / 3)
  const base = rows ? Math.floor(m / rows) : 0
  const extra = rows ? m % rows : 0
  const pos = new Map<string, { x: number; y: number }>()
  let i = 0
  for (let r = 0; r < rows; r++) {
    const c = base + (r >= rows - extra ? 1 : 0)
    const y = rows === 1 ? 40 : 30 + r * (22 / (rows - 1))
    const spacing = c > 1 ? Math.min(size * 0.95, (SCENE_W - size - 16) / (c - 1)) : 0
    for (let j = 0; j < c; j++, i++) {
      const px = 180 + (j - (c - 1) / 2) * spacing
      pos.set(autos[i].id, { x: (px / SCENE_W) * 100, y })
    }
  }
  return toppers.map((t) => ({ t, size, ...(pos.get(t.id) ?? { x: t.x, y: t.y }) }))
}
