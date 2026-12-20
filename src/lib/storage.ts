import type { Design, Topper } from '../types'
import { DEFAULT_DESIGN } from '../shapes/shapes'

const KEY = 'cyt:solo:v1'

export interface SoloState {
  design: Design
  toppers: Topper[]
}

export function loadSolo(): SoloState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw) as SoloState
      if (p?.design && Array.isArray(p.toppers)) return { design: { ...DEFAULT_DESIGN, ...p.design }, toppers: p.toppers }
    }
  } catch {
    /* ignore corrupt state */
  }
  return { design: DEFAULT_DESIGN, toppers: [] }
}

/** Returns false when the browser refused to save (quota/private mode). */
export function saveSolo(s: SoloState): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
    return true
  } catch (e) {
    console.warn('STO-001 could not autosave', e)
    return false
  }
}

export function clearSolo() {
  localStorage.removeItem(KEY)
}

const pinKey = (slug: string) => `cyt:pin:${slug}`
export const savePin = (slug: string, pin: string) => localStorage.setItem(pinKey(slug), pin)
export const loadPin = (slug: string) => localStorage.getItem(pinKey(slug))
export const clearPin = (slug: string) => localStorage.removeItem(pinKey(slug))
