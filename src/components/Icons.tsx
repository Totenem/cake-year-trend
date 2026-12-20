import type { ReactNode } from 'react'

const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}
const I = ({ children }: { children: ReactNode }) => <svg {...base}>{children}</svg>

export const IconPlus = () => <I><path d="M12 5v14M5 12h14" /></I>
export const IconShare = () => <I><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></I>
export const IconBack = () => <I><path d="M15 18l-6-6 6-6" /></I>
export const IconEdit = () => <I><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></I>
export const IconTrash = () => <I><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5" /></I>
export const IconLink = () => <I><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></I>
export const IconImage = () => <I><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="9" cy="9" r="1.6" /><path d="M21 15l-5-5L5 21" /></I>
export const IconLock = () => <I><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></I>
export const IconUsers = () => <I><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></I>
export const IconDownload = () => <I><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></I>
export const IconClose = () => <I><path d="M6 6l12 12M18 6L6 18" /></I>
export const IconCheck = () => <I><path d="M5 12l5 5L20 7" /></I>
export const IconNext = () => <I><path d="M9 6l6 6-6 6" /></I>
export const IconBook = () => <I><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2ZM4 21V5M9 7h6M9 11h6" /></I>
export const IconCake = () => (
  <I>
    <path d="M4 21h16M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M5 16c2 1.6 3.5 1.6 5 0s3-1.6 4.5 0 3 1.6 4.5 0M12 12V8M12 8c-1-1-1-2.3 0-3.5 1 1.2 1 2.5 0 3.5Z" />
  </I>
)

export function Logo() {
  return (
    <span className="logo">
      <span className="logo-mark"><IconCake /></span>
      <span>Year Cake</span>
    </span>
  )
}
