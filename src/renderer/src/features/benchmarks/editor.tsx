// The benchmark dialog (PLAN 2.6): node, label, threshold (1 to the node target), optional date.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LABEL_MAX } from '@shared/constants'
import type { Id } from '@shared/types'
import { isEffectivelyArchived } from '@core/tree/nav'
import { pathTitles } from '@core/views/common'
import { useDispatch, useDoc } from '@renderer/data'
import { Button, ComboBox, Dialog, DurationField, Field } from '@renderer/ui'

export const CHIP_HOURS = [100, 200, 300] as const

export interface BenchmarkEditorProps {
  onClose: () => void
  nodeId?: Id
  benchmarkId?: Id
}

export function BenchmarkEditor({
  onClose,
  nodeId,
  benchmarkId
}: BenchmarkEditorProps): React.JSX.Element {
  const { t } = useTranslation(['benchmarks', 'common'])
  const doc = useDoc()
  const dispatch = useDispatch()
  const existing = benchmarkId ? doc.benchmarks.get(benchmarkId) : undefined
  const [node, setNode] = useState<Id | null>(existing?.nodeId ?? nodeId ?? null)
  const [label, setLabel] = useState(existing?.label ?? '')
  const [threshold, setThreshold] = useState<number | null>(existing?.thresholdMin ?? null)
  const [date, setDate] = useState(existing?.targetDate ?? '')
  const [busy, setBusy] = useState(false)

  const options = useMemo(
    () =>
      [...doc.nodes.values()]
        .filter((n) => n.deletedAt === null && !isEffectivelyArchived(doc, n.id))
        .map((n) => {
          const path = pathTitles(doc, n.id)
          return { value: n.id, label: n.title, hint: path.join(' > '), key: path.join(' > ') }
        })
        .sort((a, b) => a.key.localeCompare(b.key))
        .map(({ value, label: l, hint }) => ({ value, label: l, hint })),
    [doc]
  )
  const target = node ? (doc.nodes.get(node)?.targetMin ?? null) : null
  const chips = target === null ? [] : CHIP_HOURS.filter((h) => h * 60 <= target)
  const labelOk = label.trim().length > 0
  const ready = node !== null && labelOk && threshold !== null && !busy

  const save = async (): Promise<void> => {
    if (!ready || node === null || threshold === null) return
    if (target !== null && (threshold < 1 || threshold > target)) return
    setBusy(true)
    const targetDate = date === '' ? null : date
    const reply = existing
      ? await dispatch({
          t: 'benchmark.update',
          id: existing.id,
          label: label.trim(),
          thresholdMin: threshold,
          targetDate
        })
      : await dispatch({
          t: 'benchmark.create',
          nodeId: node,
          label: label.trim(),
          thresholdMin: threshold,
          targetDate
        })
    setBusy(false)
    if (reply.ok) onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t(existing ? 'editor.titleEdit' : 'editor.titleAdd')}
      testId="benchmark-editor"
      footer={
        <>
          <Button onClick={onClose}>{t('common:action.cancel')}</Button>
          <Button
            variant="primary"
            data-testid="benchmark-editor-save"
            disabled={!ready}
            onClick={() => void save()}
          >
            {t('common:action.save')}
          </Button>
        </>
      }
    >
      <div className="pq-bm-editor flex flex-col gap-3">
        {existing ? null : (
          <ComboBox
            label={t('editor.node')}
            options={options}
            value={node}
            onChange={(v) => {
              setNode(v)
              setThreshold(null)
            }}
            testId="benchmark-node"
          />
        )}
        <Field
          label={t('editor.label')}
          value={label}
          onChange={setLabel}
          onCommit={() => void save()}
          maxLength={LABEL_MAX}
          testId="benchmark-label"
        />
        <DurationField
          label={t('editor.threshold')}
          value={threshold}
          onChange={setThreshold}
          onCommit={() => void save()}
          parentTargetMin={target ?? undefined}
          maxMin={target ?? undefined}
          testId="benchmark-threshold"
        />
        {chips.length > 0 ? (
          <div className="pq-bm-chips flex gap-2" role="group" aria-label={t('editor.chips')}>
            {chips.map((h) => (
              <Button
                key={h}
                size="sm"
                data-testid={`benchmark-chip-${h}`}
                aria-pressed={threshold === h * 60}
                onClick={() => setThreshold(h * 60)}
              >
                {t('editor.chip', { hours: h })}
              </Button>
            ))}
          </div>
        ) : null}
        <Field
          label={t('editor.date')}
          type="date"
          value={date}
          onChange={setDate}
          hint={t('editor.dateHint')}
          testId="benchmark-date"
        />
        <p className="pq-bm-steam-hint text-sm text-ink-soft">{t('editor.steamHint')}</p>
      </div>
    </Dialog>
  )
}
