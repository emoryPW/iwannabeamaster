// The Practice window (scr/shell 2.2): Practice Lv, all-time hours, gold rings.
import { useLayoutEffect, useRef, useState } from 'react'
import { PixelSprite } from '../../_kit/PixelSprite'
import type { HudView } from '@shared/questViews'
import { Panel } from '../../parts'
import { practiceTexts, useHudFmt } from './hud'

const RING = ['..YYY..', '.YWWWY.', 'YW...OY', 'YW...OY', 'YW...OY', '.YOOOY.', '..YYY..']

export function PracticeWindow({ practice }: { practice: HudView['practice'] }): React.JSX.Element {
  const f = useHudFmt()
  const x = practiceTexts(practice, f)
  const line = useRef<HTMLParagraphElement>(null)
  const exact = useRef<HTMLSpanElement>(null)
  const [fit, setFit] = useState<'exact' | 'compact'>('exact')
  // The exact duration must never be cut: when it is wider than the line, the one-decimal hours figure
  // takes over (the exact text stays in the accessible name and the title). The hidden exact span keeps
  // its width so the choice can flip back when the window grows.
  useLayoutEffect(() => {
    const p = line.current
    const e = exact.current
    if (!p || !e) return
    const measure = (): void => setFit(e.offsetWidth > p.clientWidth ? 'compact' : 'exact')
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(p)
    return () => ro.disconnect()
  }, [x.time])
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
        <p ref={line} className="pq-hud-l10 pq-hud-time" data-fit={fit}>
          <span ref={exact} className="pq-figs pq-hud-exact">
            {x.time}
          </span>
          <span className="pq-figs pq-hud-compact" aria-hidden="true">
            {x.compact}
          </span>
        </p>
        <p className="pq-hud-l8 pq-hud-dim pq-hud-alltime">
          <span>{x.allTime}</span>
          <span className="pq-hud-rings" aria-hidden="true">
            {Array.from({ length: practice.rings }, (_, i) => (
              <PixelSprite key={i} grid={RING} />
            ))}
          </span>
        </p>
      </div>
    </Panel>
  )
}
