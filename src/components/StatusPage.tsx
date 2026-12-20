import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AppBar } from './AppBar'
import { AppError } from '../lib/errors'
import { IconCheck, IconLink } from './Icons'

type Art = 'missing' | 'error' | 'offline'

/** A cake with a slice taken out, so "not found" feels on-brand instead of like a dead end. */
function Illustration({ art }: { art: Art }) {
  return (
    <svg className="status-art" viewBox="0 0 240 200" role="img" aria-label={art === 'missing' ? 'A cake with a slice missing' : 'A cake that has slipped'}>
      <ellipse cx="120" cy="170" rx="104" ry="20" fill="#f4c7d6" />
      <ellipse cx="120" cy="166" rx="94" ry="16" fill="#fff" opacity=".55" />
      <path d="M40 100 V150 A80 16 0 0 0 200 150 V100Z" fill="#e8bd62" />
      <path d="M40 126 A80 16 0 0 0 200 126" fill="none" stroke="#c99237" strokeWidth="4" opacity=".7" />
      <ellipse cx="120" cy="100" rx="80" ry="16" fill="#fde6ec" />
      <path d="M40 100 v14 a5 5 0 0 0 10 0 v-14zm22 0 v24 a5 5 0 0 0 10 0 v-24zm96 0 v18 a5 5 0 0 0 10 0 v-18zm22 0 v26 a5 5 0 0 0 10 0 v-26z" fill="#fde6ec" />
      {/* the missing slice */}
      {art === 'missing' && (
        <>
          <path d="M120 100 L168 132 L168 168 L120 156Z" fill="#faf6f4" />
          <path d="M120 100 L168 132 M120 100 L120 156" stroke="#c99237" strokeWidth="2.5" strokeDasharray="5 5" opacity=".8" />
        </>
      )}
      <g className="status-q">
        <circle cx="168" cy="52" r="22" fill="#c23b6b" />
        <text x="168" y="62" textAnchor="middle" fontSize="30" fontWeight="700" fill="#fff" fontFamily="Outfit Variable, system-ui, sans-serif">
          {art === 'offline' ? '!' : art === 'error' ? '!' : '?'}
        </text>
      </g>
      <path d="M96 100 q0 -30 24 -34 M120 66 v-14" stroke="#c23b6b" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0" />
    </svg>
  )
}

export function CopyDetails({ error }: { error: AppError }) {
  const [done, setDone] = useState(false)
  return (
    <button
      className="btn text"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(error.report())
          setDone(true)
          setTimeout(() => setDone(false), 2000)
        } catch {
          window.prompt('Copy these details:', error.report())
        }
      }}
    >
      {done ? <><IconCheck /> Copied</> : <><IconLink /> Copy error details</>}
    </button>
  )
}

interface StatusProps {
  code: string
  title: string
  message: string
  art?: Art
  /** shown under the message, e.g. the address that wasn't found */
  note?: ReactNode
  actions?: ReactNode
  error?: AppError
}

export function StatusPage({ code, title, message, art = 'missing', note, actions, error }: StatusProps) {
  useEffect(() => {
    const prev = document.title
    document.title = `${title} · Year Cake`
    return () => {
      document.title = prev
    }
  }, [title])
  return (
    <>
      <AppBar />
      <main className="status" role={error ? 'alert' : undefined}>
        <div className="status-copy">
          <span className="status-code">{code}</span>
          <h1>{title}</h1>
          <p className="muted">{message}</p>
          {note && <p className="status-note">{note}</p>}
          <div className="row status-actions">{actions}</div>
          {error && <CopyDetails error={error} />}
        </div>
        <Illustration art={art} />
      </main>
    </>
  )
}

/** Unknown address: /anything-we-do-not-route */
export function NotFound() {
  const { pathname } = useLocation()
  const shown = pathname.length > 48 ? `${pathname.slice(0, 45)}…` : pathname
  return (
    <StatusPage
      code="404"
      title="This slice is missing"
      message="There’s no page at this address. It may have moved, or the link has a typo."
      note={<>You tried: <code>{shown}</code></>}
      actions={
        <>
          <Link className="btn primary" to="/">Back to home</Link>
          <Link className="btn secondary" to="/create">Create a cake</Link>
        </>
      }
    />
  )
}

/** A failure we can explain: shows a human title/message, the code, and the right next step. */
export function ErrorPage({ error, onRetry }: { error: AppError; onRetry?: () => void }) {
  const art: Art = error.code === 'NET-001' ? 'offline' : error.code.startsWith('LNK') || error.code === 'GRP-032' ? 'missing' : 'error'
  return (
    <StatusPage
      code={error.code}
      title={error.title}
      message={error.userMessage}
      art={art}
      error={error}
      actions={
        <>
          {error.retryable && onRetry && <button className="btn primary" onClick={onRetry}>Try again</button>}
          <Link className={`btn ${error.retryable && onRetry ? 'secondary' : 'primary'}`} to="/">Back to home</Link>
          {!error.retryable && <Link className="btn secondary" to="/create">Create a cake</Link>}
        </>
      }
    />
  )
}

/** Inline message for forms and actions (something failed, but the page is still usable). */
export function InlineError({ error, onRetry, onDismiss }: { error: AppError; onRetry?: () => void; onDismiss?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // an error nobody sees is the same as no message: bring it on screen
    ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [error])
  return (
    <div ref={ref} className="alert error inline-error" role="alert">
      <div className="grow">
        <b>{error.title}</b>
        <p>{error.userMessage}</p>
        <small className="muted">Error code {error.code}</small>
      </div>
      <div className="row">
        {error.retryable && onRetry && <button className="btn secondary compact" onClick={onRetry}>Try again</button>}
        {onDismiss && <button className="btn text" onClick={onDismiss}>Dismiss</button>}
      </div>
    </div>
  )
}

/** The page is showing the last good copy but a refresh failed. */
export function StaleBanner({ error, onRetry }: { error: AppError; onRetry: () => void }) {
  return (
    <div className="stale" role="status">
      <span>
        {error.code === 'NET-001' ? 'You’re offline.' : 'Couldn’t refresh.'} Showing the last version we loaded.
        <small className="muted"> ({error.code})</small>
      </span>
      <button className="btn text" onClick={onRetry}>Retry</button>
    </div>
  )
}
