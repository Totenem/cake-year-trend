import type { Design, DecoId, StyleId } from '../types'
import { BG_COLORS, CAKE_STYLES, FROSTING_EXTRA, PLATE_COLORS, STYLE_IDS } from '../shapes/shapes'

export function ColorRow({
  value, options, onChange, label,
}: { value: string; options: string[]; onChange: (c: string) => void; label: string }) {
  return (
    <div className="field" role="group" aria-label={label}>
      <span className="label">{label}</span>
      <div className="swatches">
        {options.map((c) => (
          <button
            key={c}
            type="button"
            className="swatch"
            aria-pressed={value.toLowerCase() === c}
            style={{ ['--c' as string]: c }}
            aria-label={`${label} ${c}`}
            onClick={() => onChange(c)}
          />
        ))}
        <label className="swatch custom" title="Pick a custom color">
          <input
            type="color"
            aria-label={`Custom ${label}`}
            value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff'}
            onChange={(e) => onChange(e.target.value)}
          />
          <span aria-hidden>+</span>
        </label>
      </div>
    </div>
  )
}

export function DesignPanel({
  design, onChange, photoCount, group,
}: { design: Design; onChange: (d: Design) => void; photoCount?: number; group?: boolean }) {
  const set = (p: Partial<Design>) => onChange({ ...design, ...p })
  const frostingOptions = Array.from(new Set([CAKE_STYLES[design.style].frosting, ...FROSTING_EXTRA]))
  return (
    <div className="panel stack">
      <div className="field" role="group" aria-label="Cake flavor">
        <span className="label">Flavor</span>
        <div className="chips">
          {STYLE_IDS.map((s: StyleId) => (
            <button
              key={s}
              type="button"
              className="chip"
              aria-pressed={design.style === s}
              onClick={() => set({ style: s, frosting: CAKE_STYLES[s].frosting })}
            >
              <i style={{ background: CAKE_STYLES[s].sponge }} />
              {CAKE_STYLES[s].label}
            </button>
          ))}
        </div>
      </div>
      <ColorRow label="Frosting" value={design.frosting} options={frostingOptions} onChange={(c) => set({ frosting: c })} />
      <ColorRow label="Plate" value={design.plate} options={PLATE_COLORS} onChange={(c) => set({ plate: c })} />
      <ColorRow label="Background" value={design.bg} options={BG_COLORS} onChange={(c) => set({ bg: c })} />

      <div className="field" role="group" aria-label="Background pattern">
        <span className="label">Pattern</span>
        <div className="chips">
          {(['none', 'dots', 'snow'] as DecoId[]).map((d) => (
            <button key={d} type="button" className="chip" aria-pressed={design.deco === d} onClick={() => set({ deco: d })}>
              {d === 'none' ? 'Plain' : d === 'dots' ? 'Polka dots' : 'Snow'}
            </button>
          ))}
        </div>
      </div>

      <label className="switch-row">
        <span>
          <span className="label">Photo collage background</span>
          <small className="muted">
            {group
              ? 'Every photo people add fills the background like an Instagram grid.'
              : photoCount
                ? `Tiles your ${photoCount} photo${photoCount > 1 ? 's' : ''} behind the cake like an Instagram grid.`
                : 'Add a photo to an achievement and it will tile behind the cake.'}
          </small>
        </span>
        <input
          type="checkbox"
          role="switch"
          className="switch"
          checked={!!design.collage}
          onChange={(e) => set({ collage: e.target.checked })}
        />
      </label>

      <label className="field">
        <span className="label">Title</span>
        <input className="input" value={design.title} maxLength={40} placeholder="My 2026" onChange={(e) => set({ title: e.target.value })} />
      </label>
    </div>
  )
}
