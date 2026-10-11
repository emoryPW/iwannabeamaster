// The Today window (scr/shell 2.2): date, daily meter, status. Full tier only.
import { Chip } from '@renderer/ui/Chip'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import type { HudView } from '@shared/questViews'
import { Panel } from '../../parts'
import { todayTexts, useHudFmt, type DayKey } from './hud'

export function TodayWindow({
  today,
  day
}: {
  today: HudView['today']
  day: DayKey
}): React.JSX.Element {
  const f = useHudFmt()
  const x = todayTexts(today, day, f)
  return (
    <Panel
      as="div"
      level="none"
      win="hud"
      className="pq-hudwin pq-hud-today"
      testId="hud-today"
      ariaLabel={x.label}
    >
      <div className="pq-hud-lines" title={x.label}>
        <p className="pq-hud-l10 pq-hud-row" data-testid="hud-today-header">
          <span>{x.title}</span>
          <span className="pq-figs pq-hud-date">{x.date}</span>
        </p>
        <p className="pq-hud-l10 pq-hud-amount" data-testid="hud-today-amount">
          <span className="pq-figs">{x.amount}</span>
        </p>
        <ProgressBar
          variant="blocks"
          size="S"
          segments={10}
          value={Math.min(today.sec, today.targetSec)}
          max={today.targetSec}
          label={f.t('home:home.ring.label', {
            done: f.duration(today.sec),
            target: f.duration(today.targetSec)
          })}
        />
        <p
          className="pq-hud-status"
          data-testid="hud-today-status"
          data-met={today.met ? '' : undefined}
        >
          {today.met ? (
            <Chip tone="lime" shape="check">
              {x.status}
            </Chip>
          ) : (
            <span className="pq-figs pq-hud-left">{x.status}</span>
          )}
        </p>
        {x.bonus ? (
          <p className="pq-hud-bonus" data-testid="hud-today-bonus">
            <span className="pq-figs">{x.bonus}</span>
          </p>
        ) : null}
      </div>
    </Panel>
  )
}
