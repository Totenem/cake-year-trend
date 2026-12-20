import { useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AppBar } from '../components/AppBar'
import { CakeScene, SceneFrame } from '../components/CakeScene'
import { TopperForm, draftFrom, type TopperDraft } from '../components/TopperForm'
import { ShareSheet } from '../components/ShareSheet'
import { ErrorPage, InlineError, StaleBanner } from '../components/StatusPage'
import { IconLink, IconLock, IconPlus, IconShare, IconTrash, IconUsers } from '../components/Icons'
import { SHAPES } from '../shapes/shapes'
import { addTopper, checkPin, deleteTopper, moveTopper, publicOrigin } from '../lib/groupApi'
import { clearPin, loadPin, savePin } from '../lib/storage'
import { AppError, toAppError } from '../lib/errors'
import { useCake } from '../lib/useCake'
import { useEffect } from 'react'

const MAX = 40

export default function GroupCake() {
  const { slug: raw } = useParams()
  const [params] = useSearchParams()
  const dragging = useRef(false)
  const { slug, state, reload, mutate, notify } = useCake(raw, dragging)

  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [share, setShare] = useState(false)
  const [note, setNote] = useState('')
  const [err, setErr] = useState<AppError | null>(null)
  const [pin, setPin] = useState<string | null>(null)
  const [pinInput, setPinInput] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const link = `${publicOrigin()}/g/${slug ?? ''}`
  const viewLink = `${publicOrigin()}/v/${slug ?? ''}`

  // restore creator mode if this browser created the cake
  useEffect(() => {
    if (!slug) return
    const stored = loadPin(slug)
    if (stored) checkPin(slug, stored).then((ok) => (ok ? setPin(stored) : clearPin(slug))).catch(() => {})
  }, [slug])

  if (state.status === 'loading') {
    return (
      <>
        <AppBar />
        <main className="workspace" aria-busy="true" aria-label="Loading cake">
          <aside className="ws-preview"><div className="skeleton" style={{ aspectRatio: '360 / 450' }} /></aside>
          <section className="ws-controls">
            <div className="skeleton" style={{ height: 52 }} />
            <div className="skeleton" style={{ height: 160 }} />
          </section>
        </main>
      </>
    )
  }
  if (state.status === 'missing' || state.status === 'error') return <ErrorPage error={state.error} onRetry={reload} />

  const { cake, stale } = state

  const submit = async (d: TopperDraft) => {
    setBusy(true)
    setErr(null)
    try {
      // x=0,y=0 = auto-arranged
      await addTopper(slug!, { author: d.author, shape: d.shape, color: d.color, stick: d.stick, text: d.text, x: 0, y: 0 }, d.photo)
      notify()
      await reload() // show the new topper in the list before closing the form
      setAdding(false)
    } catch (e) {
      setErr(toAppError(e, 'GRP-030'))
    } finally {
      setBusy(false)
    }
  }

  const unlock = async () => {
    setNote('')
    try {
      if (await checkPin(slug!, pinInput)) {
        savePin(slug!, pinInput)
        setPin(pinInput)
        setPinInput('')
      } else setErr(new AppError('GRP-051'))
    } catch (e) {
      setErr(toAppError(e, 'GRP-040'))
    }
  }

  const remove = async (id: string) => {
    if (!pin || !confirm('Remove this topper?')) return
    setErr(null)
    try {
      await deleteTopper(slug!, pin, id)
      notify()
      reload()
    } catch (e) {
      setErr(toAppError(e, 'GRP-050'))
    }
  }

  const moveLocal = (id: string, x: number, y: number) => {
    dragging.current = true
    mutate((c) => ({ ...c, toppers: c.toppers.map((t) => (t.id === id ? { ...t, x, y } : t)) }))
  }
  const moveEnd = async (id: string) => {
    const t = cake.toppers.find((v) => v.id === id)
    if (!pin || !t) return
    try {
      await moveTopper(slug!, pin, id, t.x, t.y)
      notify()
    } catch (e) {
      setErr(toAppError(e, 'GRP-060'))
    } finally {
      dragging.current = false
    }
  }
  const rearrange = async () => {
    if (!pin) return
    try {
      await Promise.all(cake.toppers.map((t) => moveTopper(slug!, pin, t.id, 0, 0)))
      notify()
      reload()
    } catch (e) {
      setErr(toAppError(e, 'GRP-060'))
    }
  }
  const copyLink = () =>
    navigator.clipboard?.writeText(link).then(() => setNote('Invite link copied.'), () => setNote(`Copy this link: ${link}`))

  const full = cake.toppers.length >= MAX
  const anyManual = cake.toppers.some((t) => t.x !== 0 || t.y !== 0)

  return (
    <>
      <AppBar title={cake.title}>
        <button className="btn primary compact" aria-label="Save and share" onClick={() => setShare(true)}>
          <IconShare /> <span>Save / Share</span>
        </button>
      </AppBar>

      <main className="workspace">
        <aside className="ws-preview">
          <SceneFrame>
            <CakeScene
              design={cake.design}
              toppers={cake.toppers}
              selectedId={selected}
              onSelect={setSelected}
              onMove={pin ? moveLocal : undefined}
              onMoveEnd={pin ? moveEnd : undefined}
            />
          </SceneFrame>
          {pin && <small className="muted hint">Creator mode — drag toppers to rearrange.</small>}
        </aside>

        <section className="ws-controls">
          {stale && <StaleBanner error={stale} onRetry={reload} />}
          {params.get('new') && (
            <div className="callout">
              <h3>Your cake is ready</h3>
              <p className="muted">Send this link to everyone who should add a topper.</p>
              <div className="row">
                <input className="input grow" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Invite link" />
                <button className="btn primary" onClick={copyLink}><IconLink /> Copy</button>
              </div>
            </div>
          )}

          {adding ? (
            <TopperForm
              initial={draftFrom()}
              askName
              busy={busy}
              error={err}
              onDismissError={() => setErr(null)}
              submitLabel="Add my topper"
              onSubmit={submit}
              onCancel={() => { setAdding(false); setErr(null) }}
            />
          ) : (
            <div className="row between">
              <button className="btn primary big" disabled={full} onClick={() => setAdding(true)}>
                <IconPlus /> Add my achievement
              </button>
              <button className="btn secondary" onClick={copyLink}><IconLink /> Invite</button>
            </div>
          )}
          {full && <p className="alert error">{new AppError('GRP-033').userMessage}</p>}
          {note && <p className="alert ok" role="status">{note}</p>}
          {err && !adding && <InlineError error={err} onDismiss={() => setErr(null)} />}

          <div className="row between">
            <h3 className="section-title"><IconUsers /> On this cake <span className="count">{cake.toppers.length}</span></h3>
            {pin && anyManual && <button className="btn text" onClick={rearrange}>Auto-arrange</button>}
          </div>
          {cake.toppers.length === 0 ? (
            <div className="empty compact-empty">
              <p className="muted">Nobody has added a topper yet. Be the first.</p>
            </div>
          ) : (
            <ul className="list">
              {cake.toppers.map((t, i) => (
                <li key={t.id} className="item" style={{ ['--i' as string]: i }} data-on={selected === t.id} onClick={() => setSelected(t.id)}>
                  <svg viewBox="0 0 1 1" width="28" height="28" aria-hidden>
                    <path d={SHAPES[t.shape].path} fill={t.color} stroke="#8d6b76" strokeWidth=".04" />
                  </svg>
                  <span className="grow"><b>{t.author || 'Someone'}</b> — {t.text || 'Photo'}</span>
                  {pin && (
                    <button className="icon-btn" onClick={() => remove(t.id)} aria-label={`Remove ${t.author || 'topper'}`}>
                      <IconTrash />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {!pin && (
            <details className="creator">
              <summary><IconLock /> I created this cake</summary>
              <div className="row">
                <input className="input grow" type="password" placeholder="Creator PIN" value={pinInput} onChange={(e) => setPinInput(e.target.value)} />
                <button className="btn secondary" onClick={unlock} disabled={!pinInput}>Unlock</button>
              </div>
            </details>
          )}
          <p className="muted"><Link to={`/v/${slug}`}>Open the read-only book view</Link></p>
        </section>
      </main>

      {share && <ShareSheet design={cake.design} toppers={cake.toppers} link={link} viewLink={viewLink} onClose={() => setShare(false)} />}
    </>
  )
}
