import type { ShapeId, StyleId } from '../types'

function starPath() {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.5 : 0.22
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    pts.push(`${(0.5 + r * Math.cos(a)).toFixed(3)} ${(0.54 + r * Math.sin(a)).toFixed(3)}`)
  }
  return `M${pts.join(' L')}Z`
}

// Paths are normalised to a 0..1 box so they work with clipPathUnits="objectBoundingBox".
// pad = [top, right, bottom, left] in % : where text/photo is allowed inside the shape.
export const SHAPES: Record<ShapeId, { label: string; path: string; pad: [number, number, number, number] }> = {
  heart: {
    label: 'Heart',
    path: 'M0.5 0.94 C0.08 0.64 0.0 0.38 0.1 0.2 C0.2 0.03 0.42 0.07 0.5 0.26 C0.58 0.07 0.8 0.03 0.9 0.2 C1.0 0.38 0.92 0.64 0.5 0.94Z',
    pad: [24, 17, 24, 17],
  },
  star: { label: 'Star', path: starPath(), pad: [34, 27, 22, 27] },
  circle: {
    label: 'Circle',
    path: 'M0.5 0.02 A0.48 0.48 0 1 1 0.5 0.98 A0.48 0.48 0 1 1 0.5 0.02Z',
    pad: [16, 14, 16, 14],
  },
  cloud: {
    label: 'Cloud',
    path: 'M0.26 0.88 C0.04 0.88 0.0 0.56 0.2 0.52 C0.14 0.3 0.4 0.18 0.5 0.34 C0.6 0.1 0.9 0.22 0.82 0.5 C1.02 0.54 1.0 0.88 0.78 0.88Z',
    pad: [32, 14, 20, 14],
  },
  square: {
    label: 'Card',
    path: 'M0.12 0.04 H0.88 Q0.96 0.04 0.96 0.12 V0.88 Q0.96 0.96 0.88 0.96 H0.12 Q0.04 0.96 0.04 0.88 V0.12 Q0.04 0.04 0.12 0.04Z',
    pad: [10, 10, 10, 10],
  },
  diamond: { label: 'Diamond', path: 'M0.5 0.02 L0.98 0.5 L0.5 0.98 L0.02 0.5Z', pad: [26, 22, 26, 22] },
  flag: {
    label: 'Flag',
    path: 'M0.06 0.1 H0.96 L0.78 0.45 L0.96 0.8 H0.06Z',
    pad: [16, 28, 16, 8],
  },
}

export const SHAPE_IDS = Object.keys(SHAPES) as ShapeId[]

export const CAKE_STYLES: Record<
  StyleId,
  { label: string; sponge: string; line: string; frosting: string; drip: boolean; crumbs: boolean; dust: boolean; dollops: boolean }
> = {
  chiffon: { label: 'Chiffon', sponge: '#e9bd62', line: '#c99237', frosting: '#c9976a', drip: false, crumbs: true, dust: true, dollops: false },
  chocolate: { label: 'Chocolate', sponge: '#6b3a24', line: '#4a2415', frosting: '#43210f', drip: true, crumbs: false, dust: false, dollops: false },
  strawberry: { label: 'Strawberry', sponge: '#f7b4c3', line: '#ec8ca3', frosting: '#fde6ec', drip: true, crumbs: false, dust: false, dollops: false },
  tiramisu: { label: 'Tiramisu', sponge: '#dcb88e', line: '#bd9366', frosting: '#8a5a3a', drip: false, crumbs: false, dust: true, dollops: true },
  vanilla: { label: 'Vanilla', sponge: '#fbe8c4', line: '#e8c88f', frosting: '#fffaf0', drip: true, crumbs: false, dust: false, dollops: true },
}

export const STYLE_IDS = Object.keys(CAKE_STYLES) as StyleId[]

export const PALETTE = ['#ffd1dc', '#ffffff', '#ffe08a', '#bde0fe', '#c7f0d8', '#e9d5ff', '#ff9ebb', '#ffb38a']
export const STICK_COLORS = ['#f4a3b8', '#f7c948', '#7fd1ae', '#7fb7ff', '#b79cff', '#ff7a7a']
export const BG_COLORS = ['#ffd6e0', '#fde2c8', '#fff3b0', '#d7ecff', '#d9f3e4', '#e8dcff', '#2b1d2f', '#ffffff']
export const PLATE_COLORS = ['#ff9ebb', '#ffffff', '#f7c948', '#7fb7ff', '#7fd1ae', '#b79cff', '#cfcfcf']
export const FROSTING_EXTRA = ['#fffaf0', '#fde6ec', '#c9976a', '#8a5a3a', '#43210f', '#ffd1dc', '#bde0fe']

export const DEFAULT_DESIGN: Design = {
  style: 'chiffon',
  frosting: CAKE_STYLES.chiffon.frosting,
  plate: '#ff9ebb',
  bg: '#ffd6e0',
  deco: 'dots',
  collage: false,
  title: 'My 2026',
}

import type { Design } from '../types'

