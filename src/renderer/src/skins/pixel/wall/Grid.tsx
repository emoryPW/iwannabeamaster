// The slot grid (role=grid, 12 slots per page) and its pager (scr/achievements 1.1, 4).
// One tab stop (roving), selection follows focus, a move past the page edge turns the page.
// Slots are drawn through the AchievementItem facade.
import { useEffect, useRef } from 'react'
import { Button } from '@renderer/ui/Button'
import { AchievementItem, Icon } from '../../parts'
import { useInvT } from '../../_fallback/AchievementItem'
import type { AchievementItemView, AchievementSetView } from '@shared/questViews'
import { PAGE, gridTarget, isGridKey, pageCount } from './keys'

export interface GridProps {
  set: AchievementSetView
  page: number
  /** Index (within the set) of the single tab stop. */
  cursor: number
  selectedKey: string | null
  cols: number
  label: string
  cellLabel: (item: AchievementItemView) => string
  /** Move the cursor to slot `index` of the set and select it (turns the page when needed). */
  onGo: (index: number) => void
}

export function Grid({
  set,
  page,
  cursor,
  selectedKey,
  cols,
  label,
  cellLabel,
  onGo
}: GridProps): React.JSX.Element {
  const refs = useRef(new Map<number, HTMLDivElement>())
  const pending = useRef<number | null>(null)
  const start = page * PAGE
  const items = set.items.slice(start, start + PAGE)
  const rows: AchievementItemView[][] = []
  for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols))

  useEffect(() => {
    if (pending.current === null) return
    const el = refs.current.get(pending.current)
    if (el) {
      el.focus()
      pending.current = null
    }
  })

  const onKeyDown = (e: React.KeyboardEvent, index: number): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onGo(index)
      return
    }
    if (!isGridKey(e.key)) return
    e.preventDefault()
    const to = gridTarget(e.key, e.ctrlKey, index, set.items.length, cols)
    if (to === null) return
    pending.current = to
    onGo(to)
    refs.current.get(to)?.focus()
  }

  return (
    <div role="grid" data-testid="inv-grid" aria-label={label} className="pq-wall-grid">
      {rows.map((row, r) => (
        <div role="row" key={r} className="pq-wall-row">
          {row.map((item, c) => {
            const index = start + r * cols + c
            const hidden = item.state === 'hidden'
            return (
              <div
                key={item.key}
                role="gridcell"
                ref={(el) => {
                  if (el) refs.current.set(index, el)
                  else refs.current.delete(index)
                }}
                tabIndex={index === cursor ? 0 : -1}
                aria-selected={item.key === selectedKey}
                aria-label={cellLabel(item)}
                data-testid={`achievement-${item.key}`}
                data-state={item.state}
                data-tier={hidden ? undefined : item.tier}
                data-sync={item.sync ?? undefined}
                data-edited={item.edited ? '' : undefined}
                data-in-game-only={item.inGameOnly ? '' : undefined}
                className="pq-wall-slot"
                onClick={() => onGo(index)}
                onKeyDown={(e) => onKeyDown(e, index)}
              >
                <AchievementItem item={item} size="slot" selected={item.key === selectedKey} />
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

export function Pager({
  page,
  total,
  onPage
}: {
  page: number
  total: number
  onPage: (page: number) => void
}): React.JSX.Element {
  const t = useInvT()
  const pages = pageCount(total)
  return (
    <div data-testid="inv-pager" className="pq-wall-pager">
      <Button
        size="sm"
        data-testid="inv-pager-prev"
        aria-label={t('achievements.inv.pager.prev', {})}
        disabled={page <= 0}
        onClick={() => onPage(page - 1)}
      >
        <Icon name="ui.chevronL" size={12} />
      </Button>
      <span className="pq-figs">{t('achievements.inv.pager.page', { page: page + 1, pages })}</span>
      <Button
        size="sm"
        data-testid="inv-pager-next"
        aria-label={t('achievements.inv.pager.next', {})}
        disabled={page >= pages - 1}
        onClick={() => onPage(page + 1)}
      >
        <Icon name="ui.chevronR" size={12} />
      </Button>
    </div>
  )
}
