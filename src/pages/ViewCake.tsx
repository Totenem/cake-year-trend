import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppBar } from '../components/AppBar'
import { Book } from '../components/Book'
import { CakeScene, SceneFrame } from '../components/CakeScene'
import { IconBook, IconLink, IconShare } from '../components/Icons'
import { SHAPES } from '../shapes/shapes'
import { getCake, groupEnabled, subscribeCake, type GroupCake } from '../lib/groupApi'

/** Public, read-only page: tap a card to read it in the book. */
export default function ViewCake() {
  const { slug = '' } = useParams()
  const [cake, setCake] = useState<GroupCake | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [err, setErr] = useState('')
  const [open, setOpen] = useState<{ index: number | null } | null>(null)
  const [note, setNote] = useState('')
  const link = `${location.origin}/v/${slug}`
  const first = useRef(true)

  const load = useCallback(async () => {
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
    const sub = subscribeCake(slug, load)
    const poll = setInterval(load, 30000)
    return () => {
      clearInterval(poll)
      sub.close()
    }
  }, [slug, load])

  useEffect(() => {
    if (state === 'ready') first.current = false
  }, [state])

  const share = async () => {
    const title = cake?.title || 'A year cake'
    try {
      if (navigator.share) await navigator.share({ title, text: `Read the achievements on “${title}”`, url: link })
      else {
        await navigator.clipboard.writeText(link)
        setNote('Link copied.')
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setNote(link)
    }
  }

  if (!groupEnabled) return <><AppBar /><main className="page"><p className="alert error">GRP-001: Shared cakes aren’t configured on this site yet.</p></main></>
  if (state === 'loading') {
    return (
      <>
        <AppBar />
        <main className="workspace" aria-busy="true">
          <aside className="ws-preview"><div className="skeleton" style={{ aspectRatio: '360 / 450' }} /></aside>
          <section className="ws-controls"><div className="skeleton" style={{ height: 120 }} /></section>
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

  const n = cake.toppers.length
  return (
    <>
      <AppBar title={cake.title}>
        <button className="btn secondary compact" aria-label="Share this cake" onClick={share}>
          <IconShare /> <span>Share</span>
        </button>
      </AppBar>

      <main className="workspace">
        <aside className="ws-preview">
          <SceneFrame>
            <CakeScene
              design={cake.design}
              toppers={cake.toppers}
              animateIn
              onOpen={(id) => setOpen({ index: cake.toppers.findIndex((t) => t.id === id) })}
            />
          </SceneFrame>
          <small className="muted hint">{n ? 'Tap any card to read it.' : 'Nothing on this cake yet.'}</small>
        </aside>

        <section className="ws-controls">
          <div className="read-head">
            <h1 className="read-title">{cake.title}</h1>
            <p className="muted">{n} achievement{n === 1 ? '' : 's'}. Open the book to flip through them one by one.</p>
          </div>
          <div className="row">
            <button className="btn primary big" disabled={n === 0} onClick={() => setOpen({ index: null })}>
              <IconBook /> Read as a book
            </button>
            <button className="btn secondary" onClick={share}><IconLink /> Share link</button>
          </div>
          {note && <p className="alert ok" role="status">{note}</p>}

          {n > 0 && (
            <ul className="list">
              {cake.toppers.map((t, i) => (
                <li key={t.id} className="item" style={{ ['--i' as string]: i }}>
                  <button className="item-btn" onClick={() => setOpen({ index: i })}>
                    {t.image ? (
                      <img className="thumb sm" src={t.image} alt="" />
                    ) : (
                      <svg viewBox="0 0 1 1" width="34" height="34" aria-hidden>
                        <path d={SHAPES[t.shape].path} fill={t.color} stroke="#8d6b76" strokeWidth=".04" />
                      </svg>
                    )}
                    <span className="grow">
                      {t.author && <b>{t.author} · </b>}
                      {t.text || 'Photo'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="callout">
            <h3>Make one of your own</h3>
            <p className="muted">Design a cake, add your wins, and share it the same way. No account needed.</p>
            <div className="row">
              <Link className="btn primary" to="/create">Create Cake</Link>
              <Link className="btn text" to="/group/new">Start a group cake</Link>
            </div>
          </div>
        </section>
      </main>

      {open && (
        <Book title={cake.title} design={cake.design} toppers={cake.toppers} startIndex={open.index} onClose={() => setOpen(null)} />
      )}
    </>
  )
}
