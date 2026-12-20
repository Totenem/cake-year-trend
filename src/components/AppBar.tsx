import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { IconBack, Logo } from './Icons'

export function AppBar({ title, back = true, children }: { title?: string; back?: boolean; children?: ReactNode }) {
  return (
    <header className="appbar">
      <div className="appbar-in">
        {back ? (
          <Link to="/" className="icon-btn" aria-label="Back to home">
            <IconBack />
          </Link>
        ) : null}
        <Link to="/" className="appbar-logo" aria-label="Year Cake home">
          <Logo />
        </Link>
        {title && <span className="appbar-title">{title}</span>}
        <div className="appbar-actions">{children}</div>
      </div>
    </header>
  )
}
