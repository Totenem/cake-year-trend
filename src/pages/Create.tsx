import { useEffect, useState } from 'react'
import { AppBar } from '../components/AppBar'
import { CakeScene, SceneFrame } from '../components/CakeScene'
import { DesignPanel } from '../components/DesignPanel'
import { TopperForm, draftFrom, type TopperDraft } from '../components/TopperForm'
import { ShareSheet } from '../components/ShareSheet'
import { IconCake, IconEdit, IconPlus, IconShare, IconTrash } from '../components/Icons'
import { SHAPES } from '../shapes/shapes'
import { clearSolo, loadSolo, saveSolo } from '../lib/storage'
import { uid } from '../lib/color'
import { groupEnabled, publicOrigin, publishSolo } from '../lib/groupApi'
import { AppError } from '../lib/errors'
import { InlineError } from '../components/StatusPage'
import type { Topper } from '../types'

const MAX = 12

export default function Create() {
  const [state, setState] = useState(loadSolo)
  const [tab, setTab] = useState<'toppers' | 'design'>('toppers')
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [share, setShare] = useState(false)
  const [saveWarn, setSaveWarn] = useState(false)
  const { design, toppers } = state
  const photoCount = toppers.filter((t) => t.image).length

  useEffect(() => {
    setSaveWarn(!saveSolo(state))
  }, [state])

  const submit = (d: TopperDraft) => {
    if (editing === 'new') {
      // x=0,y=0 = auto-arranged on the cake until the user drags it
      const t: Topper = { id: uid(), shape: d.shape, color: d.color, stick: d.stick, text: d.text, image: d.image, x: 0, y: 0 }
      setState((s) => ({ ...s, toppers: [...s.toppers, t] }))
      setSelected(t.id)
    } else {
      setState((s) => ({
        ...s,
        toppers: s.toppers.map((t) =>
          t.id === editing ? { ...t, shape: d.shape, color: d.color, stick: d.stick, text: d.text, image: d.image } : t,
        ),
      }))
    }
    setEditing(null)
  }

  const editingTopper = toppers.find((t) => t.id === editing)
  const rearrange = () => setState((s) => ({ ...s, toppers: s.toppers.map((t) => ({ ...t, x: 0, y: 0 })) }))
  const anyManual = toppers.some((t) => t.x !== 0 || t.y !== 0)

  return (
    <>
      <AppBar title="Your cake">
        <button className="btn primary compact" aria-label="Save and share" disabled={toppers.length === 0} onClick={() => setShare(true)}>
          <IconShare /> <span>Save / Share</span>
        </button>
      </AppBar>

      <main className="workspace">
        <aside className="ws-preview">
          <SceneFrame>
            <CakeScene
              design={design}
              toppers={toppers}
              selectedId={selected}
              onSelect={setSelected}
              onMove={(id, x, y) =>
                setState((s) => ({ ...s, toppers: s.toppers.map((t) => (t.id === id ? { ...t, x, y } : t)) }))
              }
            />
          </SceneFrame>
          <small className="muted hint">Drag any topper to reposition it.</small>
        </aside>

        <section className="ws-controls">
          <div className="segmented" role="tablist" aria-label="Editor sections">
            <button role="tab" aria-selected={tab === 'toppers'} aria-pressed={tab === 'toppers'} onClick={() => setTab('toppers')}>
              Achievements <span className="count">{toppers.length}</span>
            </button>
            <button role="tab" aria-selected={tab === 'design'} aria-pressed={tab === 'design'} onClick={() => setTab('design')}>
              Design
            </button>
          </div>

          {tab === 'design' && (
            <DesignPanel design={design} photoCount={photoCount} onChange={(d) => setState((s) => ({ ...s, design: d }))} />
          )}

          {tab === 'toppers' && (
            <>
              {editing ? (
                <TopperForm
                  key={editing}
                  initial={draftFrom(editingTopper)}
                  submitLabel={editing === 'new' ? 'Add to cake' : 'Save changes'}
                  onSubmit={submit}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <>
                  {toppers.length === 0 ? (
                    <div className="empty">
                      <span className="empty-icon"><IconCake /></span>
                      <h3>Your cake is bare</h3>
                      <p className="muted">Add the wins from your year. Text, a photo, or both — each one becomes a topper.</p>
                      <button className="btn primary" onClick={() => setEditing('new')}>
                        <IconPlus /> Add your first achievement
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="row between">
                        <button className="btn primary" disabled={toppers.length >= MAX} onClick={() => setEditing('new')}>
                          <IconPlus /> Add achievement
                        </button>
                        {anyManual && (
                          <button className="btn text" onClick={rearrange}>Auto-arrange</button>
                        )}
                      </div>
                      {toppers.length >= MAX && <small className="muted">A cake holds up to {MAX} toppers.</small>}
                      <ul className="list">
                        {toppers.map((t, i) => (
                          <li key={t.id} className="item" style={{ ['--i' as string]: i }} data-on={selected === t.id} onClick={() => setSelected(t.id)}>
                            <svg viewBox="0 0 1 1" width="28" height="28" aria-hidden>
                              <path d={SHAPES[t.shape].path} fill={t.color} stroke="#8d6b76" strokeWidth=".04" />
                            </svg>
                            <span className="grow">{t.text || 'Photo'}</span>
                            <button className="icon-btn" onClick={() => setEditing(t.id)} aria-label="Edit achievement"><IconEdit /></button>
                            <button
                              className="icon-btn"
                              onClick={() => setState((s) => ({ ...s, toppers: s.toppers.filter((x) => x.id !== t.id) }))}
                              aria-label="Delete achievement"
                            >
                              <IconTrash />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </>
              )}
            </>
          )}

          {saveWarn && <InlineError error={new AppError('STO-001')} />}
          <button
            className="btn text danger"
            onClick={() => {
              if (confirm('Start over? This clears your cake.')) {
                clearSolo()
                setState(loadSolo())
                setSelected(null)
                setEditing(null)
              }
            }}
          >
            Start over
          </button>
        </section>
      </main>

      {share && <ShareSheet
          design={design}
          toppers={toppers}
          onPublish={
            groupEnabled
              ? async (progress) => `${publicOrigin()}/v/${await publishSolo(design, toppers, progress)}`
              : undefined
          }
          onClose={() => setShare(false)}
        />}
    </>
  )
}
