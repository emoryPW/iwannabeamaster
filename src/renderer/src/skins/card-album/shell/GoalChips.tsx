// The three goal cells of the bottom bar: next level, next rank, next item (a copy of the pixel chips without
// the pixel markers). Read-only: `title` and `aria-label` carry the full sentence; Medium shows the bare quantity.
import type { HudView } from '@shared/questViews'
import { formatHoursCeil, formatNumber } from '@shared/i18n/format'
import { useFrameLayout } from '../../FrameLayout'
import { useHudFmt, type HudFmt } from './hudText'

const DASH = '—'

export interface GoalChipsProps {
  goals: HudView['goals'] | null
  hero: HudView['hero']
  /** Force the bare quantity (no unit); default: true at the Medium tier. */
  bare?: boolean
}

type ChipKind = 'quantity' | 'text' | 'empty'
type MarkerName = 'a' | 'b' | 'c'

interface ChipData {
  id: 'goal-level' | 'goal-rank' | 'goal-item'
  marker: MarkerName
  label: string
  kind: ChipKind
  /** Full value with its unit (Full and Practice options). */
  value: string
  /** Quantity without unit (Medium), or the rank name of a top-rank text chip; null for empty chips. */
  bare: string | null
  tip: string
}

function hours(f: HudFmt, sec: number): Pick<ChipData, 'value' | 'bare'> {
  return {
    value: formatHoursCeil(f.lang, sec, f.units),
    bare: formatNumber(f.lang, Math.ceil(sec / 3600))
  }
}

export function goalChips({ goals, hero }: GoalChipsProps, f: HudFmt): ChipData[] {
  const g = goals
  const chip = (id: ChipData['id'], marker: MarkerName, label: string, tip: string): ChipData => ({
    id,
    marker,
    label,
    kind: 'empty',
    value: DASH,
    bare: null,
    tip
  })
  const level = chip('goal-level', 'a', f.t('hud:goals.level'), f.t('hud:goals.level'))
  const rank = chip('goal-rank', 'b', f.t('hud:goals.rank'), f.t('hud:goals.rank'))
  const item = chip('goal-item', 'c', f.t('hud:goals.item'), f.t('hud:goals.none'))
  if (hero && g) {
    if (g.nextLevelSec !== null) {
      Object.assign(level, { kind: 'quantity' }, hours(f, g.nextLevelSec))
      level.tip = f.t('hud:goals.levelTip', {
        time: f.duration(g.nextLevelSec),
        next: hero.level.level + 1
      })
    }
    if (g.nextRankSec !== null) {
      Object.assign(rank, { kind: 'quantity' }, hours(f, g.nextRankSec))
      rank.tip = f.t('hud:goals.rankTip', {
        time: f.duration(g.nextRankSec),
        rank: hero.nextRankName ? hero.nextRankName[f.lang] : ''
      })
    } else {
      rank.kind = 'text'
      rank.value = f.t('hud:goals.top')
      rank.tip = rank.value
      // Medium has no room for the sentence: it shows the rank reached; title and aria keep "Top rank".
      if (hero) rank.bare = hero.rankName[f.lang]
    }
    const next = g.nextItem
    if (next) {
      let exact: string | null = null
      if (next.remainingSec !== null) {
        exact = f.duration(next.remainingSec)
        Object.assign(item, { kind: 'quantity' }, hours(f, next.remainingSec))
      } else if (next.remainingDays !== null) {
        exact = f.t('home:home.chain.days', { count: next.remainingDays })
        Object.assign(item, { kind: 'quantity', value: exact, bare: f.num(next.remainingDays) })
      }
      if (exact !== null)
        item.tip = f.t('hud:goals.itemTip', { name: next.name[f.lang], time: exact })
    }
  }
  return [level, rank, item]
}

export function GoalChips(props: GoalChipsProps): React.JSX.Element {
  const f = useHudFmt()
  const { tier } = useFrameLayout()
  const bare = props.bare ?? tier === 'medium'
  const chips = goalChips(props, f)
  return (
    <div
      className="ca-goals"
      data-testid="bar-goals"
      role="group"
      aria-label={f.t('hud:goals.label')}
    >
      {chips.map((c) => (
        <div
          key={c.id}
          className="ca-goal"
          data-goal={c.marker}
          data-testid={c.id}
          role="group"
          aria-label={c.tip === c.label ? c.label : `${c.label}${f.sep.colon}${c.tip}`}
          title={c.tip}
        >
          <span className="ca-goal-label">{c.label}</span>
          <b className="ca-goal-value" data-kind={c.kind}>
            {bare && c.bare !== null ? c.bare : c.value}
          </b>
        </div>
      ))}
    </div>
  )
}
