// Dev/capture sheet for MaterialBadge (scripts/shot-kit.mjs): all 11 arts static, an idle frame and a
// promotion frame frozen mid-way, and the empty socket.
import { part } from '../MaterialBadge'
import { MATERIAL_ART_IDS } from '../../sprites/materials/index.generated'

const MaterialBadge = part.component
const FREEZE = `
.pq-gal-freeze .pq-mat-sheet { animation-play-state: paused !important; animation-delay: calc(var(--mat-dur) * -0.55) !important; }
`

function Row({ mode }: { mode: 'static' | 'idle' | 'promotion' }): React.JSX.Element {
  return (
    <div
      className={mode === 'static' ? undefined : 'pq-gal-freeze'}
      style={{ display: 'flex', flexWrap: 'wrap', gap: 'calc(2 * var(--px))' }}
    >
      {MATERIAL_ART_IDS.map((id) => (
        <MaterialBadge
          key={id}
          art={id}
          mode={mode}
          size="card"
          label={id}
          reduceMotion={false}
          quiet={false}
        />
      ))}
    </div>
  )
}

export function MaterialGallery(): React.JSX.Element {
  return (
    <div
      style={{ display: 'grid', gap: 'calc(4 * var(--px))', background: 'var(--deep)', padding: 8 }}
    >
      <style>{FREEZE}</style>
      <Row mode="static" />
      <Row mode="idle" />
      <Row mode="promotion" />
      <MaterialBadge
        art={null}
        mode="static"
        size="card"
        label="empty"
        emblem="glyph.hourglass"
        reduceMotion
        quiet={false}
      />
      <div style={{ display: 'flex', gap: 'calc(2 * var(--px))' }}>
        {(
          [
            'glyph.calendar',
            'glyph.sun',
            'glyph.hourglass',
            'nav.plan',
            'nav.benchmarks',
            'nav.achievements'
          ] as const
        ).map((e) => (
          <MaterialBadge
            key={e}
            art="master"
            mode="static"
            size="card"
            label={e}
            emblem={e}
            reduceMotion
            quiet={false}
          />
        ))}
      </div>
    </div>
  )
}

export default MaterialGallery
