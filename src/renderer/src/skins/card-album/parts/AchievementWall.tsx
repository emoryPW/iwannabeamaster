// AchievementWall (card-album): the inventory of scr/achievements. An Items window beside a Detail and a
// Next item window (stacked below Full). Items are drawn through the AchievementItem facade; this
// file only wires the state of the three windows together (S4).
import { useRef } from 'react'
import { Detail } from '../wall/Detail'
import { ItemsWindow } from '../wall/ItemsWindow'
import { Next } from '../wall/Next'
import { useWallMetrics } from '../wall/keys'
import type { AchievementItemView, AchievementSetView } from '@shared/questViews'
import type { AchievementWallProps } from '../../types'

function defaultSelection(set: AchievementSetView): AchievementItemView | null {
  const earned = set.items.filter((i) => i.state === 'earned')
  return earned.at(-1) ?? set.items.find((i) => i.state === 'next') ?? set.items[0] ?? null
}

function AchievementWall(props: AchievementWallProps): React.JSX.Element {
  const { sets, activeSet, selectedKey, summary, next, recent, detailFooter } = props
  const ref = useRef<HTMLDivElement>(null)
  const metrics = useWallMetrics(ref)
  const active = sets.find((s) => s.id === activeSet) ?? sets[0]
  const selected = active
    ? (active.items.find((i) => i.key === selectedKey) ?? defaultSelection(active))
    : null
  const pickKey = (key: string): void => {
    const owner = sets.find((s) => s.items.some((i) => i.key === key))
    if (owner && owner.id !== activeSet) props.onSetChange(owner.id)
    props.onSelect(key)
  }

  return (
    <div ref={ref} className="ca-wall" data-tier={metrics.tier}>
      {active ? (
        <ItemsWindow
          sets={sets}
          active={active}
          selected={selected}
          selectedKey={selectedKey}
          summary={summary}
          metrics={metrics}
          onSetChange={(id) => props.onSetChange(id)}
          onSelect={(key) => props.onSelect(key)}
          onPick={pickKey}
        />
      ) : null}
      <div className="ca-wall-side">
        <Detail item={selected} footer={detailFooter} />
        <Next next={next} recent={recent} onPick={(item) => pickKey(item.key)} />
      </div>
    </div>
  )
}

export const part = { name: 'AchievementWall', component: AchievementWall }
