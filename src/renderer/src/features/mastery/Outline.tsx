// Outline tab (PLAN 8.1): an ARIA tree. Up/Down move, Right expands or enters, Left collapses or goes to the
// parent, Home/End jump, Enter edits the title, Delete asks to delete, Alt+Up/Down reorders.
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { Id } from '@shared/types'
import type { TreeRowView } from '@shared/views'
import { Button } from '@renderer/ui/Button'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { useFmt } from './format'

export interface OutlineProps {
  rows: readonly TreeRowView[]
  selectedId: Id
  /** Explicit open state per node; unset means open above depth 2. */
  open: Readonly<Record<Id, boolean>>
  onSelect: (id: Id) => void
  onToggle: (id: Id, open: boolean) => void
  onEditTitle: (id: Id) => void
  onDelete: (id: Id) => void
  onReorder: (id: Id, dir: -1 | 1) => void
  onAdd: () => void
}

export const isOpen = (open: Readonly<Record<Id, boolean>>, row: TreeRowView): boolean =>
  open[row.id] ?? row.depth < 2

/** Rows whose ancestors are all open; collapsed branches are not rendered. */
export function visibleRows(
  rows: readonly TreeRowView[],
  open: Readonly<Record<Id, boolean>>
): TreeRowView[] {
  const out: TreeRowView[] = []
  let hideBelow = Infinity
  for (const r of rows) {
    if (r.depth > hideBelow) continue
    hideBelow = Infinity
    out.push(r)
    if (r.hasChildren && !isOpen(open, r)) hideBelow = r.depth
  }
  return out
}

export function Outline(props: OutlineProps): React.JSX.Element {
  const { rows, selectedId, open, onSelect, onToggle } = props
  const { t } = useTranslation('mastery')
  const fmt = useFmt()
  const visible = useMemo(() => visibleRows(rows, open), [rows, open])
  const refs = useRef(new Map<Id, HTMLElement>())
  const lastFocused = useRef<Id | null>(null)
  const tabId = visible.some((r) => r.id === selectedId) ? selectedId : visible[0]?.id
  const orderKey = visible.map((r) => r.id).join('|')

  // A reorder moves DOM nodes, which can drop focus: give it back to the row that had it.
  useLayoutEffect(() => {
    const id = lastFocused.current
    if (id && document.activeElement === document.body) refs.current.get(id)?.focus()
  }, [orderKey])

  const focusRow = (id: Id | undefined): void => {
    if (id) refs.current.get(id)?.focus()
  }

  const onKeyDown = (e: React.KeyboardEvent, row: TreeRowView, index: number): void => {
    if (e.target !== e.currentTarget) return
    const parent = visible.find((r) => r.id === row.parentId)
    const expanded = row.hasChildren && isOpen(open, row)
    const handled = (): void => e.preventDefault()
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      handled()
      props.onReorder(row.id, e.key === 'ArrowUp' ? -1 : 1)
      return
    }
    switch (e.key) {
      case 'ArrowDown':
        handled()
        focusRow(visible[index + 1]?.id)
        break
      case 'ArrowUp':
        handled()
        focusRow(visible[index - 1]?.id)
        break
      case 'ArrowRight':
        handled()
        if (row.hasChildren && !expanded) onToggle(row.id, true)
        else if (expanded) focusRow(visible[index + 1]?.id)
        break
      case 'ArrowLeft':
        handled()
        if (expanded) onToggle(row.id, false)
        else focusRow(parent?.id)
        break
      case 'Home':
        handled()
        focusRow(visible[0]?.id)
        break
      case 'End':
        handled()
        focusRow(visible[visible.length - 1]?.id)
        break
      case 'Enter':
        handled()
        props.onEditTitle(row.id)
        break
      case 'Delete':
        handled()
        props.onDelete(row.id)
        break
      default:
    }
  }

  const sizes = useMemo(() => {
    const count = new Map<Id | null, number>()
    for (const r of visible) count.set(r.parentId, (count.get(r.parentId) ?? 0) + 1)
    return count
  }, [visible])
  const seen = new Map<Id | null, number>()

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm text-ink-soft">{t('outline.hint')}</p>
        <Button size="sm" data-testid="node-add" onClick={props.onAdd}>
          {t('outline.add')}
        </Button>
      </div>
      <div role="tree" aria-label={t('outline.label')} className="flex flex-col gap-0.5">
        {visible.map((row, index) => {
          const pos = (seen.get(row.parentId) ?? 0) + 1
          seen.set(row.parentId, pos)
          const expanded = row.hasChildren ? isOpen(open, row) : undefined
          const selected = row.id === selectedId
          return (
            <div
              key={row.id}
              ref={(el) => {
                if (el) refs.current.set(row.id, el)
                else refs.current.delete(row.id)
              }}
              role="treeitem"
              data-testid={`node-row-${row.id}`}
              aria-level={row.depth + 1}
              aria-posinset={pos}
              aria-setsize={sizes.get(row.parentId) ?? 1}
              aria-expanded={expanded}
              aria-selected={selected}
              tabIndex={row.id === tabId ? 0 : -1}
              onFocus={(e) => {
                if (e.target !== e.currentTarget) return
                lastFocused.current = row.id
                onSelect(row.id)
              }}
              onClick={() => onSelect(row.id)}
              onKeyDown={(e) => onKeyDown(e, row, index)}
              className={`flex items-center gap-3 rounded-lg border px-2 py-1.5 ${selected ? 'border-accent bg-paper-sunken' : 'border-transparent hover:bg-paper-sunken'} ${row.archived ? 'opacity-60' : ''}`}
              style={{ marginLeft: `${row.depth * 1.25}rem` }}
            >
              <span
                aria-hidden="true"
                className="w-4 shrink-0 cursor-pointer text-ink-soft"
                onClick={(e) => {
                  e.stopPropagation()
                  if (row.hasChildren) onToggle(row.id, !isOpen(open, row))
                }}
              >
                {row.hasChildren ? (expanded ? '▾' : '▸') : ''}
              </span>
              {row.color ? (
                <span
                  aria-hidden="true"
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ background: row.color }}
                />
              ) : null}
              <span className="min-w-0 flex-1 truncate">{row.title}</span>
              {row.done ? <span className="text-xs text-jade-ink">{t('row.cleared')}</span> : null}
              {row.archived ? (
                <span className="text-xs text-ink-soft">{t('row.archived')}</span>
              ) : null}
              {row.allocation.overMin > 0 ? (
                <span className="text-xs text-danger" data-testid={`node-over-${row.id}`}>
                  {t('row.over')}
                </span>
              ) : null}
              {row.benchmarks.map((b) => (
                <span
                  key={b.id}
                  className={`text-xs ${b.reached ? 'text-jade-ink' : 'text-ink-soft'}`}
                  role="img"
                  title={b.label}
                  aria-label={t(b.reached ? 'row.flagReached' : 'row.flag', { label: b.label })}
                >
                  ⚑
                </span>
              ))}
              <span className="w-40 shrink-0 whitespace-nowrap text-right text-xs text-ink-soft">
                {t('row.progress', {
                  done: fmt.hours(row.rolledSec),
                  target: fmt.hours(row.targetMin * 60, 0)
                })}
              </span>
              <span className="w-24 shrink-0">
                <ProgressBar
                  value={row.rolledSec}
                  max={row.targetMin * 60}
                  label={t('row.progressLabel', { title: row.title })}
                  height={6}
                />
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
