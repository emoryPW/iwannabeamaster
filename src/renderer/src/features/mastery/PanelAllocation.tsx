// Allocation bar with the hatched Unplanned segment, "Fill unplanned", "Distribute evenly" and benchmark flags.
import { useTranslation } from 'react-i18next'
import { distributeEvenly, fillUnplanned } from '@core/tree'
import { allocationBlocks } from '@core/views/questLists'
import type { Id } from '@shared/types'
import type { TreeRowView } from '@shared/views'
import { useDispatch, useDoc } from '@renderer/data'
import { Button } from '@renderer/ui/Button'
import { Chip } from '@renderer/ui/Chip'
import { HatchedBar } from '@renderer/ui/HatchedBar'
import { useToast } from '@renderer/ui/Toast'
import { useFmt } from './format'

export interface PanelAllocationProps {
  row: TreeRowView
  /** Called with the id of a node created by "Fill unplanned". */
  onCreated: (id: Id, parentId: Id) => void
}

export function PanelAllocation({ row, onCreated }: PanelAllocationProps): React.JSX.Element {
  const { t } = useTranslation(['mastery', 'common'])
  const fmt = useFmt()
  const doc = useDoc()
  const dispatch = useDispatch()
  const toast = useToast()
  const { allocatedMin, unplannedMin, overMin } = row.allocation
  const blocks = allocationBlocks(allocatedMin, unplannedMin, row.targetMin)
  const solid = Math.round(blocks.solid)
  const open = Math.min(40 - solid, Math.round(blocks.unplanned))
  const perBlockH = blocks.perBlockMin / 60
  const blockText =
    blocks.perBlockMin <= 0
      ? null
      : blocks.perBlockMin >= 60
        ? fmt.hours(blocks.perBlockMin * 60, Number.isInteger(perBlockH) ? 0 : 1)
        : fmt.minutes(Math.round(blocks.perBlockMin))

  const fill = async (): Promise<void> => {
    const target = fillUnplanned(doc, row.id)
    if (!target.ok) return
    const reply = await dispatch({
      t: 'node.create',
      parentId: row.id,
      title: t('mastery:node.newTitle'),
      targetMin: target.value
    })
    const id = reply.ok ? reply.value.applied?.patch.nodes?.[0]?.id : undefined
    if (id) onCreated(id, row.id)
  }

  const distribute = async (): Promise<void> => {
    const shares = distributeEvenly(doc, row.id)
    if (!shares.ok) return
    const before = shares.value.flatMap((s) => {
      const n = doc.nodes.get(s.id)
      return n && n.targetMin !== s.targetMin ? [{ id: s.id, targetMin: n.targetMin }] : []
    })
    const changes = shares.value.filter((s) => before.some((b) => b.id === s.id))
    for (const s of changes) {
      const r = await dispatch(
        { t: 'node.update', id: s.id, targetMin: s.targetMin },
        { noUndo: true }
      )
      if (!r.ok) return
    }
    if (before.length === 0) return
    toast.show({
      tone: 'success',
      message: t('mastery:alloc.distributed'),
      undoLabel: t('common:action.undo'),
      onUndo: () => {
        void (async () => {
          for (const b of [...before].reverse()) {
            await dispatch({ t: 'node.update', id: b.id, targetMin: b.targetMin }, { noUndo: true })
          }
        })()
      }
    })
  }

  return (
    <section aria-labelledby="alloc-h" className="pq-edit-sec pq-edit-alloc flex flex-col gap-1">
      <h3 id="alloc-h" className="font-semibold">
        {t('mastery:alloc.title')}
      </h3>
      <HatchedBar
        label={t('mastery:alloc.title')}
        segments={[
          {
            id: 'allocated',
            value: solid,
            label: t('mastery:alloc.allocated')
          },
          {
            id: 'unplanned',
            value: open,
            label: t('mastery:alloc.unplanned'),
            hatched: true
          }
        ]}
      />
      {blockText ? (
        <p className="pq-edit-caption text-xs text-ink-soft" data-testid="alloc-block">
          {t('mastery:alloc.block', { time: blockText })}
        </p>
      ) : null}
      <p className="text-sm text-ink-soft" data-testid="alloc-summary">
        {t('mastery:alloc.summary', {
          allocated: fmt.minutes(allocatedMin),
          unplanned: fmt.minutes(unplannedMin)
        })}
      </p>
      {overMin > 0 ? (
        <span className="self-start">
          <Chip tone="rose" shape="dot" testId="alloc-over">
            {t('mastery:alloc.over', { over: fmt.minutes(overMin) })}
          </Chip>
        </span>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          data-testid="alloc-fill"
          disabled={unplannedMin === 0}
          onClick={() => void fill()}
        >
          {t('mastery:alloc.fill')}
        </Button>
        <Button
          size="sm"
          data-testid="alloc-distribute"
          disabled={!row.hasChildren}
          onClick={() => void distribute()}
        >
          {t('mastery:alloc.distribute')}
        </Button>
      </div>
      {row.benchmarks.length > 0 ? (
        <ul
          className="pq-edit-flags flex flex-col gap-1 text-sm"
          aria-label={t('mastery:flags.title')}
        >
          {row.benchmarks.map((b) => (
            <li key={b.id} data-testid={`flag-${b.id}`}>
              <span aria-hidden="true">⚑ </span>
              {t(b.reached ? 'mastery:flags.reached' : 'mastery:flags.pending', {
                label: b.label,
                threshold: fmt.minutes(b.thresholdMin)
              })}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
