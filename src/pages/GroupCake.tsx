import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AppBar } from '../components/AppBar'
import { CakeScene, SceneFrame } from '../components/CakeScene'
import { TopperForm, draftFrom, type TopperDraft } from '../components/TopperForm'
import { ShareSheet } from '../components/ShareSheet'
import { IconLink, IconLock, IconPlus, IconShare, IconTrash, IconUsers } from '../components/Icons'
import { SHAPES } from '../shapes/shapes'
import {
  addTopper, checkPin, deleteTopper, getCake, groupEnabled, moveTopper, subscribeCake, type GroupCake as Cake,
} from '../lib/groupApi'
import { clearPin, loadPin, savePin } from '../lib/storage'

const MAX = 40

export default function GroupCake() {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const [cake, setCake] = useState<Cake | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [err, setErr] = useState('')
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [share, setShare] = useState(false)
  const [note, setNote] = useState('')
  const [pin, setPin] = useState<string | null>(null)
  const [pinInput, setPinInput] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const sub = useRef<ReturnType<typeof subscribeCake> | null>(null)
  const dragging = useRef(false)
  const link = `${location.origin}/g/${slug}`

  const load = useCallback(async () => {
    if (dragging.current) return
    try {
      const c = await getCake(slug)
      if (!c) return setState('missing')
      setCake(c)
      setState('ready')
    } catch (e) {
      setErr((e as Error).message)
      setState((s) => (s === 'ready' ? s : 'error'))
    }
  }, [slug])

  useEffect(() => {
    if (!groupEnabled) return
    load()
    const s = subscribeCake(slug, load)
    sub.current = s
    const poll = setInterval(load, 20000)
    const stored = loadPin(slug)
    if (stored) checkPin(slug, stored).then((ok) => (ok ? setPin(stored) : clearPin(slug))).catch(() => {})
    return () => {
      clearInterval(poll)
      s.close()
    }
  }, [slug, load])

  if (!groupEnabled) {
    return <><AppBar /><main className="page"><p className="alert error">GRP-001: Group cakes aren’t configured on this site yet.</p></main></>
  }
  if (state === 'loading') {
    return (
      <>
        <AppBar />
        <main className="workspace" aria-busy="true">
          <aside className="ws-preview"><div className="skeleton" style={{ aspectRatio: '360 / 450' }} /></aside>
          <section className="ws-controls">
            <div className="skeleton" style={{ height: 52 }} />
            <div className="skeleton" style={{ height: 160 }} />
          </section>
        </main>
      </>
    )
  }
  if (state === 'missing') {
    return <><AppBar /><main className="page"><div className="empty"><h3>This cake doesn’t exist</h3><p className="muted">The link may be mistyped or the cake was removed.</p><Link className="btn primary" to="/">Go home</Link></div></main></>
  }
  if (state === 'error' || !cake) {
    return <><AppBar /><main className="page"><p className="alert error" role="alert">{err}</p><button className="btn primary" onClick={load}>Retry</button></main></>
  }

  const submit = async (d: TopperDraft) => {
    setBusy(true)
    setErr('')
    try {
      // x=0,y=0 = auto-arranged
      await addTopper(slug, { author: d.author, shape: d.shape, color: d.color, stick: d.stick, text: d.text, x: 0, y: 0 }, d.photo)
      sub.current?.notify()
      setAdding(false)
      await load()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const unlock = async () => {
    try {
      if (await checkPin(slug, pinInput)) {
        savePin(slug, pinInput)
        setPin(pinInput)
        setPinInput('')
        setNote('')
      } else setNote('That PIN doesn’t match.')
    } catch (e) {
      setNote((e as Error).message)
    }
  }

  const remove = async (id: string) => {
    if (!pin || !confirm('Remove this topper?')) return
    try {
      await deleteTopper(slug, pin, id)
      sub.current?.notify()
      await load()
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  const moveLocal = (id: string, x: number, y: number) => {
    dragging.current = true
    setCake((c) => c && { ...c, toppers: c.toppers.map((t) => (t.id === id ? { ...t, x, y } : t)) })
  }
  const moveEnd = async (id: string) => {
    const t = cake.toppers.find((v) => v.id === id)
    if (!pin || !t) return
    try {
      await moveTopper(slug, pin, id, t.x, t.y)
      sub.current?.notify()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      dragging.current = false
    }
  }
  const rearrange = async () => {
    if (!pin) return
    try {
      await Promise.all(cake.toppers.map((t) => moveTopper(slug, pin, t.id, 0, 0)))
      sub.current?.notify()
      await load()
    } catch (e) {
      setErr((e as Error).message)
    }
  }
  const copyLink = () =>
    navigator.clipboard?.writeText(link).then(() => setNote('Invite link copied.'), () => setNote(link))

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
            <TopperForm initial={draftFrom()} askName busy={busy} submitLabel="Add my topper" onSubmit={submit} onCancel={() => setAdding(false)} />
          ) : (
            <div className="row between">
              <button className="btn primary big" disabled={full} onClick={() => setAdding(true)}>
                <IconPlus /> Add my achievement
              </button>
              <button className="btn secondary" onClick={copyLink}><IconLink /> Invite</button>
            </div>
          )}
          {full && <small className="muted">This cake is full ({MAX} toppers).</small>}
          {note && <p className="alert ok" role="status">{note}</p>}
          {err && <p className="alert error" role="alert">{err}</p>}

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
        </section>
      </main>

      {share && <ShareSheet design={cake.design} toppers={cake.toppers} link={link} viewLink={`${location.origin}/v/${slug}`} onClose={() => setShare(false)} />}
    </>
  )
}
