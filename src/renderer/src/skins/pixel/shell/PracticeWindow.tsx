// The Practice window (scr/shell 2.2): Practice Lv, all-time hours, gold rings.
import { PixelSprite } from '../../_kit/PixelSprite'
import type { HudView } from '@shared/questViews'
import { Panel } from '../../parts'
import { practiceTexts, useHudFmt } from './hud'

const RING = ['..YYY..', '.YWWWY.', 'YW...OY', 'YW...OY', 'YW...OY', '.YOOOY.', '..YYY..']

export function PracticeWindow({ practice }: { practice: HudView['practice'] }): React.JSX.Element {
  const f = useHudFmt()
  const x = practiceTexts(practice, f)
  return (
    <Panel
      as="div"
      level="none"
      win="hud"
      className="pq-hudwin pq-hud-practice"
      testId="hud-practice"
      ariaLabel={x.label}
    >
      <div className="pq-hud-lines" title={x.help}>
        <p className="pq-hud-l10 pq-figs">{x.title}</p>
        <p className="pq-hud-l10 pq-hud-time">
          <span className="pq-figs pq-hud-exact">{x.time}</span>
          <span className="pq-figs pq-hud-compact" aria-hidden="true">
            {x.compact}
          </span>
          <span className="pq-hud-rings" aria-hidden="true">
            {Array.from({ length: practice.rings }, (_, i) => (
              <PixelSprite key={i} grid={RING} />
            ))}
          </span>
        </p>
        <p className="pq-hud-l8 pq-hud-dim">{x.allTime}</p>
      </div>
    </Panel>
  )
}
