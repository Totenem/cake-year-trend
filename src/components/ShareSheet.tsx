import { useEffect, useRef, useState } from 'react'
import type { Design, Format, Topper } from '../types'
import { CakeScene, SceneFrame } from './CakeScene'
import { downloadBlob, renderScenePng, shareFile } from '../lib/media'
import { InlineError } from './StatusPage'
import { AppError, toAppError } from '../lib/errors'
import { IconBook, IconClose, IconDownload, IconLink, IconShare } from './Icons'

export function ShareSheet({
  design, toppers, link, viewLink: initialView, onPublish, onClose,
}: {
  design: Design
  toppers: Topper[]
  link?: string
  /** read-only book link (already exists, e.g. group cakes) */
  viewLink?: string
  /** publishes a snapshot and returns its read-only link (solo cakes) */
  onPublish?: (progress: (done: number, total: number) => void) => Promise<string>
  onClose: () => void
}) {
  const [viewLink, setViewLink] = useState(initialView)
  const [pub, setPub] = useState<null | { done: number; total: number }>(null)
  const [format, setFormat] = useState<Format>('post')
  const [blob, setBlob] = useState<Blob | null>(null)
  const [err, setErr] = useState<AppError | null>(null)
  const [note, setNote] = useState('')
  const hidden = useRef<HTMLDivElement>(null)
  const name = `year-cake-${format}.png`

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    let live = true
    setBlob(null)
    setErr(null)
    const t = setTimeout(async () => {
      const node = hidden.current?.firstElementChild as HTMLElement | null
      if (!node) return
      try {
        await document.fonts?.ready
        const b = await renderScenePng(node, format)
        if (live) setBlob(b)
      } catch (e) {
        if (live) setErr(toAppError(e, 'EXP-001'))
      }
    }, 150)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [format, design, toppers])

  const share = async () => {
    if (!blob) return
    setNote('')
    try {
      const r = await shareFile(blob, name, design.title || 'My year cake')
      if (r === 'unsupported') {
        downloadBlob(blob, name)
        setNote('Sharing isn’t available on this device, so the image was saved. Upload it to Instagram or Facebook from your gallery.')
      }
    } catch (e) {
      setErr(toAppError(e, 'SHR-001'))
    }
  }

  const publish = async () => {
    if (!onPublish) return
    setErr(null)
    setPub({ done: 0, total: toppers.length })
    try {
      setViewLink(await onPublish((done, total) => setPub({ done, total })))
    } catch (e) {
      setErr(toAppError(e, 'PUB-001'))
    } finally {
      setPub(null)
    }
  }

  const shareView = async () => {
    if (!viewLink) return
    const title = design.title || 'My year cake'
    try {
      if (navigator.share) await navigator.share({ title, text: `Read the achievements on “${title}”`, url: viewLink })
      else {
        await navigator.clipboard.writeText(viewLink)
        setNote('Shareable link copied.')
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setNote(viewLink)
    }
  }

  const copyView = async () => {
    if (!viewLink) return
    try {
      await navigator.clipboard.writeText(viewLink)
      setNote('Shareable link copied.')
    } catch {
      setNote(viewLink)
    }
  }

  const copy = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setNote('Invite link copied.')
    } catch {
      setNote(link)
    }
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Save and share your cake" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h2>Save &amp; share</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><IconClose /></button>
        </div>

        <div className="segmented" role="group" aria-label="Image format">
          <button aria-pressed={format === 'post'} onClick={() => setFormat('post')}>Post · 4:5</button>
          <button aria-pressed={format === 'story'} onClick={() => setFormat('story')}>Story · 9:16</button>
        </div>

        <div className="preview-wrap" style={{ width: format === 'story' ? 'min(46vw, 200px)' : 'min(64vw, 280px)' }}>
          <SceneFrame format={format}>
            <CakeScene design={design} toppers={toppers} format={format} />
          </SceneFrame>
          {!blob && !err && <div className="shimmer-cover" aria-hidden />}
        </div>

        <div className="stack-sm">
          <button className="btn primary block" disabled={!blob} onClick={share}>
            <IconShare />
            {blob ? 'Share to Instagram or Facebook' : 'Preparing image…'}
          </button>
          <div className="row">
            <button className="btn secondary grow" disabled={!blob} onClick={() => blob && downloadBlob(blob, name)}>
              <IconDownload /> Save image
            </button>
            {link && (
              <button className="btn secondary grow" onClick={copy}>
                <IconLink /> Copy invite link
              </button>
            )}
          </div>
        </div>
        {(viewLink || onPublish) && (
          <div className="linkbox">
            <div className="row">
              <span className="linkbox-icon"><IconBook /></span>
              <div className="grow">
                <b>Shareable link</b>
                <small className="muted block">Friends open your cake and read each card like a book. No account needed.</small>
              </div>
            </div>
            {viewLink ? (
              <>
                <input className="input" readOnly value={viewLink} onFocus={(e) => e.target.select()} aria-label="Shareable link" />
                <div className="row">
                  <button className="btn primary grow" onClick={shareView}><IconShare /> Share link</button>
                  <button className="btn secondary" onClick={copyView}><IconLink /> Copy</button>
                </div>
                {onPublish && <small className="muted">This link is a snapshot. Changed your cake? Publish again for a fresh link.</small>}
                {onPublish && (
                  <button className="btn text" onClick={publish} disabled={!!pub}>Publish a new snapshot</button>
                )}
              </>
            ) : (
              <button className="btn secondary block" onClick={publish} disabled={!!pub || toppers.length === 0}>
                {pub ? `Publishing… ${pub.done}/${pub.total}` : 'Create shareable link'}
              </button>
            )}
          </div>
        )}
        <small className="muted">
          On a phone, Share opens your share sheet — choose Instagram (Feed or Story) or Facebook. On a computer, save the image and upload it.
        </small>
        {note && <p className="alert ok" role="status">{note}</p>}
        {err && <InlineError error={err} onRetry={err.code === 'PUB-001' ? publish : undefined} onDismiss={() => setErr(null)} />}
      </div>
      {/* Unscaled copy used only for rendering the PNG */}
      <div ref={hidden} className="offscreen" aria-hidden>
        <CakeScene design={design} toppers={toppers} format={format} />
      </div>
    </div>
  )
}
