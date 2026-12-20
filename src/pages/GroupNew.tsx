import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppBar } from '../components/AppBar'
import { CakeScene, SceneFrame } from '../components/CakeScene'
import { DesignPanel } from '../components/DesignPanel'
import { ErrorPage, InlineError } from '../components/StatusPage'
import { DEFAULT_DESIGN } from '../shapes/shapes'
import { createCake, groupEnabled } from '../lib/groupApi'
import { savePin } from '../lib/storage'
import { AppError, toAppError } from '../lib/errors'
import type { Design } from '../types'

export default function GroupNew() {
  const nav = useNavigate()
  const [design, setDesign] = useState<Design>({ ...DEFAULT_DESIGN, title: 'Our 2026' })
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<AppError | null>(null)

  if (!groupEnabled) return <ErrorPage error={new AppError('CFG-001')} />

  const go = async () => {
    setBusy(true)
    setErr(null)
    try {
      const slug = await createCake(design.title.trim() || 'Our cake', design, pin)
      savePin(slug, pin)
      nav(`/g/${slug}?new=1`)
    } catch (e) {
      setErr(toAppError(e, 'GRP-010'))
      setBusy(false)
    }
  }

  return (
    <>
      <AppBar title="New group cake" />
      <main className="workspace">
        <aside className="ws-preview">
          <SceneFrame><CakeScene design={design} toppers={[]} /></SceneFrame>
          <small className="muted hint">Friends add their own toppers after you share the link.</small>
        </aside>
        <section className="ws-controls">
          <DesignPanel design={design} onChange={setDesign} group />
          <div className="panel stack">
            <label className="field">
              <span className="label">Creator PIN</span>
              <input
                className="input"
                type="password"
                autoComplete="new-password"
                value={pin}
                maxLength={32}
                onChange={(e) => setPin(e.target.value)}
                placeholder="4 or more characters"
              />
              <small className="muted">Lets you remove or move toppers later. There are no accounts, so it can’t be recovered — save it somewhere safe.</small>
            </label>
          </div>
          {err && <InlineError error={err} onRetry={go} onDismiss={() => setErr(null)} />}
          <button className="btn primary big block" disabled={busy || pin.length < 4} onClick={go}>
            {busy ? 'Creating…' : 'Create group cake'}
          </button>
        </section>
      </main>
    </>
  )
}
