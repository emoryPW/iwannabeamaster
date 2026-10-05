// View-model types (PLAN 4.1, 8.1): the shapes the pure builders in `@core/views` return and the screens render.
// Strings that need a language are `Bi`; everything else is data. Seconds for time, minutes for targets.
import type { AchievementFamily, Bi, Glyph, Tier } from './achievements'
import type { DayKey, EpochMs, Id } from './types'

export type PlanStatus = 'done' | 'inProgress' | 'planned' | 'notDone'

/** The open segment of a running timer (from a running `TimerView`); a paused or idle timer has none. */
export interface LiveSegment {
  nodeId: Id
  startedAt: EpochMs
  elapsedSec: number
}

export interface Ratio {
  value: number
  threshold: number
  /** `min(1, value / threshold)`. */
  ratio: number
}

// --- header and home --------------------------------------------------------------------------------------

export interface HeaderView {
  chain: number
  best: number
  /** Present only while Rest Tokens are enabled. */
  tokens?: { count: number; cap: number; pips: boolean[] }
  /** A chain that today's practice has not yet secured. */
  atRisk: boolean
  practicedToday: boolean
  todaySec: number
}

export interface RankView {
  index: number
  name: Bi
  /** 0..1 towards the next rank (1 at the top). */
  fraction: number
  nextName: Bi | null
  remainingSec: number
  gold: boolean
}

export interface MasteryCardView {
  id: Id
  title: string
  color: string | null
  archived: boolean
  rolledSec: number
  targetSec: number
  pct: number
  rank: RankView
  /** Days to the next rank at the 30-day pace; null while the projection is not ready. */
  nextRankEtaDays: number | null
}

export interface NextAchievementView {
  key: string
  family: AchievementFamily
  name: Bi
  description: Bi
  tier: Tier
  glyph: Glyph
  progress: Ratio
}

export interface HomeView {
  /** No live mastery: the app sends the player to Onboarding. */
  empty: boolean
  header: HeaderView
  day: { sec: number; targetSec: number; fraction: number; met: boolean }
  plan: TodayPlanView
  continue: { nodeId: Id; path: string[] } | null
  masteries: MasteryCardView[]
  nextAchievements: NextAchievementView[]
}

// --- mastery, tree, mosaic ---------------------------------------------------------------------------------

export interface MasteryView {
  id: Id
  title: string
  why: string
  color: string | null
  archived: boolean
  rolledSec: number
  creditedSec: number
  targetSec: number
  pct: number
  rank: RankView
  nodeCount: number
  header: HeaderView
  /** Days to 10,000 h at the 30-day pace; null while hidden or not ready. */
  masterEtaDays: number | null
  nextRankEtaDays: number | null
}

export interface TreeRowView {
  id: Id
  parentId: Id | null
  depth: number
  title: string
  color: string | null
  targetMin: number
  ownSec: number
  rolledSec: number
  pct: number
  done: boolean
  /** The node or an ancestor is archived. */
  archived: boolean
  fromTemplate: boolean
  hasChildren: boolean
  allocation: { allocatedMin: number; unplannedMin: number; overMin: number }
  benchmarks: { id: Id; label: string; thresholdMin: number; reached: boolean }[]
}

export interface TreeView {
  masteryId: Id
  /** Pre-order, siblings by sort key. */
  rows: TreeRowView[]
  rolledSec: number
  targetSec: number
}

export interface MosaicBranchView {
  /** The top-level node, or null for time logged on the root itself. */
  id: Id | null
  title: string
  color: string | null
  index: number
  hours: number
}

export interface MosaicCellView {
  /** Index into `branches`, or -1 for baseline hours. */
  branch: number
  /** 1 for a whole hour; the last cell may be a fraction. */
  fraction: number
}

export interface MosaicView {
  masteryId: Id
  baselineSec: number
  creditedSec: number
  branches: MosaicBranchView[]
  /** One cell per whole hour, baseline first, then the branches in tree order; capped at 10,000. */
  cells: MosaicCellView[]
  /** Hours beyond the 10,000 cells. */
  overflowHours: number
}

// --- log, stats, benchmarks, results -----------------------------------------------------------------------

export interface LogRowView {
  id: Id
  nodeId: Id
  path: string[]
  nodeDeleted: boolean
  startedAt: EpochMs
  durationSec: number
  source: 'timer' | 'manual' | 'baseline' | 'import'
  /** `counts` = credit full ("counts for Steam"), `progress` = progress only. */
  badge: 'counts' | 'progress'
  note: string
  flags: string[]
}

export interface LogDayView {
  day: DayKey
  totalSec: number
  rows: LogRowView[]
}

export interface LogView {
  days: LogDayView[]
  totalRows: number
}

export interface StatsView {
  masteryId: Id | null
  today: DayKey
  totals: { todaySec: number; weekSec: number; monthSec: number; allSec: number }
  averages: { avg7Sec: number; avg30Sec: number }
  heatmap: { day: DayKey; sec: number; level: 0 | 1 | 2 | 3 | 4; weekday: number }[]
  /** The last 28 days, oldest first. */
  bars: { day: DayKey; sec: number }[]
  road: {
    rolledSec: number
    masterSec: number
    pct: number
    rank: RankView
    ready: boolean
    nextRankEtaDays: number | null
    masterEtaDays: number | null
    masterHidden: boolean
    whatIfs: { hoursPerDay: number; etaDays: number }[]
  }
  breakdown: { nodeId: Id; title: string; rolledSec: number; share: number; pct: number }[]
}

export interface BenchmarkRowView {
  id: Id
  nodeId: Id
  path: string[]
  label: string
  thresholdMin: number
  targetDate: DayKey | null
  status: 'reached' | 'upcoming' | 'overdue'
  rolledSec: number
  pct: number
  /** Minutes a day needed to arrive on the target date. */
  paceMin: number | null
  steamReason: 'counts' | 'notReached' | 'tooClose'
  reachedAt: EpochMs | null
}

export interface BenchmarksView {
  rows: BenchmarkRowView[]
}

export interface ResultsView {
  addedSec: number
  creditedSec: number
  /** The session counts towards achievements (some of it was credited). */
  counted: boolean
  path: {
    nodeId: Id
    title: string
    beforeSec: number
    afterSec: number
    targetSec: number
    beforePct: number
    afterPct: number
  }[]
  day: {
    beforeSec: number
    afterSec: number
    targetSec: number
    beforeFraction: number
    afterFraction: number
    crossed: boolean
  }
  chain: { before: number; after: number; tokens: number; gained: boolean }
  rank: { before: number; after: number; up: boolean }
  /** "Today's plan: 2 of 3 blocks done"; null when the day has no blocks. */
  planLine: {
    day: DayKey
    blocks: number
    metBefore: number
    metAfter: number
    plannedSec: number
    doneBeforeSec: number
    doneAfterSec: number
    allMet: boolean
  } | null
}

// --- achievements ------------------------------------------------------------------------------------------

export interface AchievementEntryView {
  key: string
  family: AchievementFamily
  /** Ladder rung (hours, days), null for a single achievement. */
  n: number | null
  /** `???` while a hidden achievement is locked. */
  name: Bi
  description: Bi
  tier: Tier
  glyph: Glyph
  hidden: boolean
  masked: boolean
  earned: boolean
  unlockedAt: EpochMs | null
  /** Evaluated and celebrated in the game but not on Steam (`!onSteam`). */
  inGameOnly: boolean
  progress: Ratio
}

export interface AchievementGroupView {
  family: 'HOURS' | 'TOTAL_HOURS' | 'STREAK'
  /** Earned rungs, lowest first. */
  earned: AchievementEntryView[]
  /** The first rung not yet earned. */
  next: AchievementEntryView | null
  rungs: number
  earnedCount: number
}

export interface AchievementsView {
  groups: AchievementGroupView[]
  /** DAYS, PLAN and the other achievements, in definition order. */
  others: AchievementEntryView[]
  earnedCount: number
  total: number
}

// --- plan --------------------------------------------------------------------------------------------------

export interface PlanRowView {
  id: Id
  nodeId: Id
  day: DayKey
  /** Node titles, root first. */
  path: string[]
  startMin: number | null
  plannedMin: number
  allocatedSec: number
  /** `min(1, allocatedSec / plannedSec)`. */
  fraction: number
  met: boolean
  checked: boolean
  status: PlanStatus
  /** Ids of the day's blocks this one overlaps. */
  overlaps: Id[]
  nodeArchived: boolean
  batchId: Id | null
  note: string
}

export interface PlanTotalsView {
  blocks: number
  met: number
  plannedSec: number
  allocatedSec: number
}

export interface TodayPlanView {
  day: DayKey
  rows: PlanRowView[]
  totals: PlanTotalsView
}

export interface PlanDayView {
  day: DayKey
  isToday: boolean
  isPast: boolean
  rows: PlanRowView[]
  totals: PlanTotalsView
}

export interface PlanView {
  today: DayKey
  from: DayKey
  days: PlanDayView[]
}

export interface NodePlanView {
  nodeId: Id
  /** The node's next three blocks (today and later), in day then start order. */
  rows: PlanRowView[]
  /** Upcoming blocks of the node in all. */
  upcoming: number
}

// --- node picker -------------------------------------------------------------------------------------------

export interface PickerItemView {
  id: Id
  title: string
  masteryId: Id
  path: string[]
  /** `AI > Math > Linear algebra`. */
  pathText: string
  recent: boolean
}

export interface NodePickerView {
  query: string
  items: PickerItemView[]
}
