import { useState } from 'react'
import type { ShapeId, Topper } from '../types'
import { PALETTE, SHAPES, SHAPE_IDS, STICK_COLORS } from '../shapes/shapes'
import { ColorRow } from './DesignPanel'
import { resizeImage } from '../lib/media'
import { IconImage } from './Icons'
import { InlineError } from './StatusPage'
import { toAppError, type AppError } from '../lib/errors'

export interface TopperDraft {
  shape: ShapeId
  color: string
  stick: string
  text: string
  author: string
  image: string | null // data URL preview (or existing URL)
  photo: Blob | null // new photo to upload (group mode)
}

export function draftFrom(t?: Topper): TopperDraft {
  return {
    shape: t?.shape ?? 'heart',
    color: t?.color ?? '#ffd1dc',
    stick: t?.stick ?? '#f4a3b8',
    text: t?.text ?? '',
    author: t?.author ?? '',
    image: t?.image ?? null,
    photo: null,
  }
}

export function TopperForm({
  initial, askName, busy, error, onDismissError, submitLabel, onSubmit, onCancel,
}: {
  initial: TopperDraft
  askName?: boolean
  busy?: boolean
  /** a failure from saving this topper, shown next to the button that caused it */
  error?: AppError | null
  onDismissError?: () => void
  submitLabel: string
  onSubmit: (d: TopperDraft) => void
  onCancel: () => void
}) {
  const [d, setD] = useState(initial)
  const [err, setErr] = useState<AppError | null>(null)
  const set = (p: Partial<TopperDraft>) => setD((x) => ({ ...x, ...p }))

  const pick = async (f: File | undefined) => {
    if (!f) return
    setErr(null)
    try {
      const r = await resizeImage(f)
      set({ image: r.dataUrl, photo: r.blob })
    } catch (e) {
      setErr(toAppError(e, 'IMG-002'))
    }
  }

  const empty = !d.text.trim() && !d.image
  const needName = askName && !d.author.trim()

  return (
    <form
      className="panel stack"
      onSubmit={(e) => {
        e.preventDefault()
        if (!empty && !needName) onSubmit({ ...d, text: d.text.trim(), author: d.author.trim() })
      }}
    >
      {askName && (
        <label className="field">
          <span className="label">Your name</span>
          <input className="input" value={d.author} maxLength={40} placeholder="Maya" autoComplete="given-name" onChange={(e) => set({ author: e.target.value })} />
        </label>
      )}
      <label className="field">
        <span className="label">Achievement</span>
        <textarea
          className="input"
          rows={3}
          maxLength={160}
          value={d.text}
          placeholder="Ran my first 10K"
          onChange={(e) => set({ text: e.target.value })}
        />
        <small className="muted">{d.text.length}/160</small>
      </label>

      <div className="field">
        <span className="label">Photo <span className="muted">(optional)</span></span>
        <div className="row">
          <label className="btn secondary">
            <IconImage />
            {d.image ? 'Change photo' : 'Upload photo'}
            <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          {d.image && (
            <>
              <img className="thumb" src={d.image} alt="Selected photo preview" />
              <button type="button" className="btn text" onClick={() => set({ image: null, photo: null })}>
                Remove
              </button>
            </>
          )}
        </div>
      </div>

      <div className="field" role="group" aria-label="Shape">
        <span className="label">Shape</span>
        <div className="chips">
          {SHAPE_IDS.map((s) => (
            <button
              key={s}
              type="button"
              className="shape-btn"
              aria-pressed={d.shape === s}
              onClick={() => set({ shape: s })}
              aria-label={SHAPES[s].label}
              title={SHAPES[s].label}
            >
              <svg viewBox="0 0 1 1" width="30" height="30" aria-hidden>
                <path d={SHAPES[s].path} fill={d.color} stroke="#8d6b76" strokeWidth=".04" />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <ColorRow label="Card color" value={d.color} options={PALETTE} onChange={(c) => set({ color: c })} />
      <ColorRow label="Stick color" value={d.stick} options={STICK_COLORS} onChange={(c) => set({ stick: c })} />

      {err ? (
        <InlineError error={err} onDismiss={() => setErr(null)} />
      ) : (
        error && <InlineError error={error} onDismiss={onDismissError} />
      )}
      <div className="row">
        <button className="btn primary" type="submit" disabled={empty || !!needName || busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
        <button className="btn text" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
      {empty && <small className="muted">Add some text or a photo to continue.</small>}
      {needName && !empty && <small className="muted">Add your name so friends know it’s you.</small>}
    </form>
  )
}
