// Collection sets of the Achievements screen (IMPLEMENTATION R2b): four sets, the 20-column map layout,
// the recent items and paging. Pure (no React); every count is read from the model, never hard-coded.
import type { Tier } from '@shared/achievementData'
import type { ItemState } from '@shared/questViews'
import type { AchievementsModel, MedalEntry } from './model'

export type SetId = 'hours' | 'water' | 'flame' | 'days'
export const PAGE = 12
const WEEK_MS = 7 * 24 * 3600 * 1000

export type InvItem = MedalEntry & { state: ItemState; setId: SetId; index: number }
export interface InvSet {
  id: SetId
  earned: number
  total: number
  inGameOnly: number
  items: InvItem[]
}
export interface MapCell {
  row: number
  col: number
  key: string
  state: ItemState
  tier: Tier
  setId: SetId
}
export type RecentItem = InvItem & { isNew: boolean }

function build(id: SetId, entries: readonly MedalEntry[], nextKey: string | null): InvSet {
  const items = entries.map((e, index): InvItem => {
    const state: ItemState = e.earned
      ? 'earned'
      : e.masked
        ? 'hidden'
        : e.key === nextKey
          ? 'next'
          : 'locked'
    return { ...e, state, setId: id, index }
  })
  return {
    id,
    earned: items.filter((i) => i.earned).length,
    total: items.length,
    inGameOnly: items.filter((i) => i.inGameOnly).length,
    items
  }
}

/** Hours, water (TOTAL_HOURS), flame (STREAK), and days (DAYS, PLAN, OTHER in model order). */
export function achievementSets(model: AchievementsModel): InvSet[] {
  const ladder = (family: string): { all: readonly MedalEntry[]; next: string | null } => {
    const l = model.ladders.find((x) => x.family === family)
    return { all: l?.all ?? [], next: l?.next?.key ?? null }
  }
  const hours = ladder('HOURS')
  const water = ladder('TOTAL_HOURS')
  const flame = ladder('STREAK')
  return [
    build('hours', hours.all, hours.next),
    build('water', water.all, water.next),
    build('flame', flame.all, flame.next),
    build(
      'days',
      model.singles.flatMap((s) => s.entries),
      null
    )
  ]
}

/** Every set starts a new row; `columns` slots per row. */
export function mapLayout(sets: readonly InvSet[], columns = 20): MapCell[] {
  const cells: MapCell[] = []
  let row = 0
  for (const set of sets) {
    set.items.forEach((item, i) => {
      cells.push({
        row: row + Math.floor(i / columns),
        col: i % columns,
        key: item.key,
        state: item.state,
        tier: item.tier,
        setId: set.id
      })
    })
    row += Math.ceil(set.items.length / columns)
  }
  return cells
}

/** Newest earned items first (ties: higher tier, larger n, key), flagged NEW within seven days. */
export function recentItems(sets: readonly InvSet[], now: number, count = 2): RecentItem[] {
  return sets
    .flatMap((s) => s.items)
    .filter((i) => i.earned && i.unlockedAt !== null)
    .sort(
      (a, b) =>
        (b.unlockedAt ?? 0) - (a.unlockedAt ?? 0) ||
        b.tier - a.tier ||
        (b.n ?? -1) - (a.n ?? -1) ||
        (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
    )
    .slice(0, Math.max(0, count))
    .map((i) => ({ ...i, isNew: now - (i.unlockedAt ?? 0) <= WEEK_MS }))
}

/** Page (of `PAGE` slots) that holds `key`, or 0. */
export function pageOf(set: InvSet, key: string | null): number {
  const i = key === null ? -1 : set.items.findIndex((x) => x.key === key)
  return i < 0 ? 0 : Math.floor(i / PAGE)
}
