// The three goal chips of the bottom bar (scr/shell 1.1, 2.3): next level, next rank, next item.
// Read-only: `title` and `aria-label` carry the full sentence; Medium shows the bare quantity only.
import type { HudView } from '@shared/questViews'
import { formatHoursCeil, formatNumber } from '@shared/i18n/format'
import { toPaths, type ToneMatrix } from '../../_kit/icons'
import { useFrameLayout } from '../../FrameLayout'
import { useHudFmt, type HudFmt } from './hud'

const DASH = '—'

export interface GoalChipsProps {
  goals: HudView['goals'] | null
  hero: HudView['hero']
  /** Force the bare quantity (no unit); default: true at the Medium tier. */
  bare?: boolean
}

type ChipKind = 'quantity' | 'text' | 'empty'
type MarkerName = 'star' | 'flag' | 'chest'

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

// True 8 x 8 art markers (0 empty, 1 outline, 2 highlight, 3 base, 4 shade), private to the chips.
const m = (s: string): ToneMatrix => s.split('/').map((r) => Array.from(r, Number))
const MARKERS: Record<MarkerName, ToneMatrix> = {
  star: m('00011000/00123100/11133311/01233410/00133410/01334310/01341310/00110110'),
  flag: m('01111000/01223100/01333310/01333100/01144100/01100000/01100000/11111000'),
  chest: m('00000000/01111110/12222231/13333341/11111111/13314341/13333341/11111111')
}
const RUNS = Object.fromEntries(
  (Object.keys(MARKERS) as MarkerName[]).map((k) => [k, toPaths(MARKERS[k])])
) as Record<MarkerName, ReturnType<typeof toPaths>>

function Marker({ name }: { name: MarkerName }): React.JSX.Element {
  const r = RUNS[name]
  const style = {
    width: 'calc(8 * var(--px))',
    height: 'calc(8 * var(--px))',
    '--ic-hi': 'var(--pq-ui-hi)',
    '--ic-lt': 'var(--pq-ui-lt)',
    '--ic-base': 'var(--pq-ui-base)'
  } as React.CSSProperties
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      className="pq-icon pq-goal-marker"
      data-ui="icon"
      data-icon={`goal.${name}`}
      data-size={8}
      aria-hidden="true"
      style={style}
    >
      <path d={r.outline} fill="var(--pq-void)" />
      <path d={r.shade} fill="var(--ic-base)" />
      <path d={r.base} fill="var(--ic-lt)" />
      <path d={r.hi} fill="var(--ic-hi)" />
    </svg>
  )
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
  const level = chip('goal-level', 'star', f.t('hud:goals.level'), f.t('hud:goals.level'))
  const rank = chip('goal-rank', 'flag', f.t('hud:goals.rank'), f.t('hud:goals.rank'))
  const item = chip('goal-item', 'chest', f.t('hud:goals.item'), f.t('hud:goals.none'))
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
      className="pq-goals"
      data-testid="bar-goals"
      role="group"
      aria-label={f.t('hud:goals.label')}
    >
      {chips.map((c) => (
        <div
          key={c.id}
          className="pq-goal"
          data-testid={c.id}
          role="group"
          aria-label={c.tip === c.label ? c.label : `${c.label}${f.sep.colon}${c.tip}`}
          title={c.tip}
        >
          <Marker name={c.marker} />
          <span className="pq-goal-label">{c.label}</span>
          <b className="pq-goal-value" data-kind={c.kind}>
            {bare && c.bare !== null ? c.bare : c.value}
          </b>
        </div>
      ))}
    </div>
  )
}
