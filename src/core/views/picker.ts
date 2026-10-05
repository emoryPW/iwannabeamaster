// Node picker (PLAN 8.1): substring match on the full path, five recents first, archived and deleted excluded.
import type { DocState, GoalNode, Id } from '@shared/types'
import type { NodePickerView, PickerItemView } from '@shared/views'
import { bySortKey, childIndex } from '../tree/nav'
import { canStartTimer } from '../tree/timer'

export const PICKER_RECENTS = 5
const DEFAULT_LIMIT = 50
const SEP = ' > '

const fold = (s: string): string => s.normalize('NFKC').toLocaleLowerCase()

/** 0 exact title, 1 title prefix, 2 title contains, 3 path contains, -1 no match; an empty query is 3. */
function rankOf(title: string, pathText: string, q: string): number {
  if (q === '') return 3
  if (title === q) return 0
  if (title.startsWith(q)) return 1
  if (title.includes(q)) return 2
  return pathText.includes(q) ? 3 : -1
}

export function nodePickerView(
  state: DocState,
  query: string,
  recents: readonly Id[],
  limit: number = DEFAULT_LIMIT
): NodePickerView {
  const q = fold(query.trim())
  const index = childIndex(state)
  const items: (PickerItemView & { rank: number; order: number })[] = []
  const seen = new Set<Id>()
  const walk = (n: GoalNode, path: string[]): void => {
    if (seen.has(n.id)) return
    seen.add(n.id)
    const titles = [...path, n.title]
    if (n.archivedAt !== null) return // an archived node hides its whole subtree
    if (canStartTimer(state, n.id).ok) {
      const pathText = titles.join(SEP)
      const rank = rankOf(fold(n.title), fold(pathText), q)
      if (rank >= 0) {
        items.push({
          id: n.id,
          title: n.title,
          masteryId: n.masteryId,
          path: titles,
          pathText,
          recent: false,
          rank,
          order: items.length
        })
      }
    }
    for (const c of (index.get(n.id) ?? []).sort(bySortKey)) walk(c, titles)
  }
  for (const r of index.get(null) ?? []) walk(r, [])
  const byId = new Map(items.map((i) => [i.id, i]))
  const head: PickerItemView[] = []
  for (const id of recents) {
    const it = byId.get(id)
    if (!it || head.some((h) => h.id === id)) continue
    if (head.length >= PICKER_RECENTS) break
    head.push({ ...it, recent: true })
  }
  const rest = items
    .filter((i) => !head.some((h) => h.id === i.id))
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
  const strip = ({ rank: _r, order: _o, ...v }: (typeof items)[number]): PickerItemView => v
  const strippedHead = head.map((h) => strip(h as (typeof items)[number]))
  return {
    query,
    items: [...strippedHead, ...rest.map(strip)].slice(0, Math.max(0, limit))
  }
}
