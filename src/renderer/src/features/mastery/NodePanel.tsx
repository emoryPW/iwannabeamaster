// Side panel of the Outline (PLAN 8.1): edits the selected node and offers the actions on it.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NOTE_MAX, TITLE_MAX, WHY_MAX } from '@shared/constants'
import type { Id } from '@shared/types'
import type { TreeRowView } from '@shared/views'
import { emitIntent, useDispatch, useDoc } from '@renderer/data'
import { Button } from '@renderer/ui/Button'
import { DurationField } from '@renderer/ui/DurationField'
import { Field } from '@renderer/ui/Field'
import { Switch } from '@renderer/ui/Switch'
import { PAPER_PALETTE } from '@renderer/visuals/palette'
import { useFmt } from './format'
import { MovePicker } from './MovePicker'
import { PanelAllocation } from './PanelAllocation'
import { PanelPlan } from './PanelPlan'
import { TitleInput } from './TitleInput'

export interface NodePanelProps {
  row: TreeRowView
  rows: readonly TreeRowView[]
  titleRef: React.Ref<HTMLInputElement>
  onLeaveTitle: () => void
  onDelete: (id: Id) => void
  onCreated: (id: Id, parentId: Id) => void
}

function TargetEditor({
  current,
  parentTargetMin,
  label,
  saveLabel,
  onSave
}: {
  current: number
  parentTargetMin: number | undefined
  label: string
  saveLabel: string
  onSave: (minutes: number) => Promise<boolean>
}): React.JSX.Element {
  const [target, setTarget] = useState<number | null>(current)
  const commit = (m: number | null): void => {
    if (m === null || m === current) return
    void onSave(m).then((ok) => {
      if (!ok) setTarget(current)
    })
  }
  return (
    <div
      className="flex flex-col gap-2"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) commit(target)
      }}
    >
      <DurationField
        label={label}
        value={target}
        onChange={setTarget}
        onCommit={commit}
        parentTargetMin={parentTargetMin}
        testId="node-target"
      />
      <Button size="sm" data-testid="node-target-save" onClick={() => commit(target)}>
        {saveLabel}
      </Button>
    </div>
  )
}

function NoteField({
  label,
  value,
  maxLength,
  onSave
}: {
  label: string
  value: string
  maxLength: number
  onSave: (value: string) => void
}): React.JSX.Element {
  const [draft, setDraft] = useState(value)
  return (
    <div
      onBlur={() => {
        if (draft !== value) onSave(draft)
      }}
    >
      <Field
        label={label}
        value={draft}
        onChange={setDraft}
        onCommit={(v) => v !== value && onSave(v)}
        multiline
        maxLength={maxLength}
        testId="node-note"
      />
    </div>
  )
}

export function NodePanel({
  row,
  rows,
  titleRef,
  onLeaveTitle,
  onDelete,
  onCreated
}: NodePanelProps): React.JSX.Element {
  const { t } = useTranslation('mastery')
  const fmt = useFmt()
  const dispatch = useDispatch()
  const doc = useDoc()
  const id = row.id
  const isRoot = row.parentId === null
  const parent = rows.find((r) => r.id === row.parentId)
  const note = doc.nodes.get(id)?.note ?? ''
  const ownArchived = doc.nodes.get(id)?.archivedAt != null
  const update = (patch: {
    title?: string
    note?: string
    targetMin?: number
    color?: string | null
  }) => dispatch({ t: 'node.update', id, ...patch }, { noUndo: true })

  return (
    <aside
      aria-label={t('panel.label')}
      data-testid="node-panel"
      className="flex flex-col gap-4 rounded-xl border border-line bg-paper-raised p-4"
    >
      <TitleInput
        label={isRoot ? t('panel.mastery') : t('panel.title')}
        value={row.title}
        maxLength={TITLE_MAX}
        inputRef={titleRef}
        onLeave={onLeaveTitle}
        onCommit={async (title) => (await update({ title })).ok}
      />

      {isRoot ? (
        <p className="text-sm text-ink-soft" data-testid="node-target-fixed">
          {t('panel.rootTarget', { target: fmt.hours(row.targetMin * 60, 0) })}
        </p>
      ) : (
        <TargetEditor
          key={`${id}:${row.targetMin}`}
          current={row.targetMin}
          parentTargetMin={parent?.targetMin}
          label={t('panel.target')}
          saveLabel={t('panel.setTarget')}
          onSave={async (m) => (await update({ targetMin: m })).ok}
        />
      )}

      <NoteField
        key={`${id}:${note}`}
        label={isRoot ? t('panel.why') : t('panel.note')}
        value={note}
        maxLength={isRoot ? WHY_MAX : NOTE_MAX}
        onSave={(next) => void update({ note: next })}
      />

      <fieldset className="flex flex-col gap-1">
        <legend className="text-sm font-medium">{t('panel.color')}</legend>
        <div role="radiogroup" aria-label={t('panel.color')} className="flex flex-wrap gap-2">
          {[null, ...PAPER_PALETTE.goals].map((c, i) => (
            <button
              key={c ?? 'none'}
              type="button"
              role="radio"
              aria-checked={row.color === c}
              aria-label={c === null ? t('panel.colorNone') : t('panel.colorN', { n: i })}
              data-testid={`node-color-${i}`}
              onClick={() => void update({ color: c })}
              className={`h-6 w-6 rounded-full border-2 ${row.color === c ? 'border-ink' : 'border-line-strong'}`}
              style={{ background: c ?? 'transparent' }}
            />
          ))}
        </div>
      </fieldset>

      {isRoot ? null : (
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{t('panel.done')}</span>
          <Switch
            label={t('panel.done')}
            checked={row.done}
            testId="node-done"
            onChange={(done) => void dispatch({ t: 'node.setDone', id, done }, { noUndo: true })}
          />
        </div>
      )}

      <PanelAllocation row={row} onCreated={onCreated} />
      <PanelPlan nodeId={id} archived={row.archived} />

      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          size="sm"
          data-testid="node-start-timer"
          disabled={row.archived}
          onClick={() =>
            void dispatch({ t: 'timer.start', nodeId: id, mode: 'stopwatch' }, { noUndo: true })
          }
        >
          {t('panel.startTimer')}
        </Button>
        <Button
          size="sm"
          data-testid="manual-entry-open"
          disabled={row.archived}
          onClick={() => emitIntent('manualEntry', { nodeId: id })}
        >
          {t('panel.addManual')}
        </Button>
        <Button
          size="sm"
          data-testid="benchmark-add"
          onClick={() => emitIntent('benchmarkEditor', { nodeId: id })}
        >
          {t('panel.addBenchmark')}
        </Button>
      </div>

      {isRoot ? null : <MovePicker row={row} rows={rows} />}

      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        <Button
          size="sm"
          data-testid="node-archive"
          onClick={() =>
            void dispatch({ t: 'node.archive', id, archived: !ownArchived }, { noUndo: true })
          }
        >
          {ownArchived ? t('panel.unarchive') : t('panel.archive')}
        </Button>
        <Button variant="danger" size="sm" data-testid="node-delete" onClick={() => onDelete(id)}>
          {t('panel.delete')}
        </Button>
      </div>
    </aside>
  )
}
