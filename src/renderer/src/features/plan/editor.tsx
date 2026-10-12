// The plan block dialog (PLAN 2.8, 8.1): goal, date, optional start, planned time, note and Repeat.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { expandRepeat, findOverlaps } from '@core/plan'
import { nodePickerView } from '@core/views'
import { pathTitles } from '@core/views/common'
import { PLAN_MAX_MIN, PLAN_MAX_REPEAT, PLAN_MAX_WEEKS, PLAN_NOTE_MAX } from '@shared/constants'
import type { DayKey, Id, PlanBlock } from '@shared/types'
import { useDerived, useDispatch, useDoc, usePrefs, useReadonly, useToday } from '@renderer/data'
import { Button, ComboBox, Dialog, DurationField, Field } from '@renderer/ui'
import { hhmm, parseHhmm } from './model'

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const
type Weekday = (typeof WEEKDAYS)[number]
const DEFAULT_MIN = 30
const CANDIDATE = '__candidate__'

export interface PlanEditorProps {
  onClose: () => void
  blockId?: Id
  nodeId?: Id
  day?: DayKey
}

export function PlanEditor({ onClose, blockId, nodeId, day }: PlanEditorProps): React.JSX.Element {
  const { t } = useTranslation(['plan', 'common', 'errors'])
  const doc = useDoc()
  const today = useToday()
  const dispatch = useDispatch()
  const readonly = useReadonly()
  const [prefs] = usePrefs()
  const existing = blockId ? doc.planBlocks.get(blockId) : undefined
  const [node, setNode] = useState<Id | null>(existing?.nodeId ?? nodeId ?? null)
  const [date, setDate] = useState<DayKey>(existing?.day ?? day ?? today)
  const [time, setTime] = useState(existing?.startMin != null ? hhmm(existing.startMin) : '')
  const [planned, setPlanned] = useState<number | null>(existing?.plannedMin ?? DEFAULT_MIN)
  const [note, setNote] = useState(existing?.note ?? '')
  const [weekdays, setWeekdays] = useState<ReadonlySet<Weekday>>(new Set())
  const [weeks, setWeeks] = useState('4')
  const [busy, setBusy] = useState(false)

  const last = prefs.lastNodeId
  const items = useDerived(
    'plan.picker',
    ({ state }) => {
      const recents = last ? [last] : []
      return nodePickerView(state, '', recents, 100_000).items
    },
    { deps: [last] }
  )
  const options = useMemo(() => {
    const list = items.map((i) => ({ value: i.id, label: i.pathText }))
    if (existing && !list.some((o) => o.value === existing.nodeId)) {
      list.unshift({ value: existing.nodeId, label: pathTitles(doc, existing.nodeId).join(' > ') })
    }
    return list
  }, [items, existing, doc])

  const startMin = parseHhmm(time)
  const dsh = doc.settings.dayStartHour
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(date)

  const weeksN = /^\d+$/.test(weeks.trim()) ? Number(weeks.trim()) : NaN
  const weeksOk = weeksN >= 1 && weeksN <= PLAN_MAX_WEEKS
  const repeating = !existing && weekdays.size > 0
  const count = useMemo(
    () =>
      repeating && weeksOk && dateOk ? expandRepeat(date, [...weekdays], weeksN).length : null,
    [repeating, weeksOk, dateOk, date, weekdays, weeksN]
  )
  const overlapDays = useMemo(() => {
    if (!dateOk || startMin === null || planned === null) return []
    const days = repeating && weeksOk ? expandRepeat(date, [...weekdays], weeksN) : [date]
    const hit: DayKey[] = []
    for (const day of days.length > 0 ? days : [date]) {
      const same: PlanBlock[] = [...doc.planBlocks.values()].filter(
        (b) => b.deletedAt === null && b.day === day && b.id !== blockId
      )
      const candidate: PlanBlock = {
        id: CANDIDATE,
        createdAt: Number.MAX_SAFE_INTEGER,
        updatedAt: 0,
        updatedBy: '',
        deletedAt: null,
        nodeId: node ?? '',
        day,
        startMin,
        plannedMin: planned,
        note: '',
        doneAt: null,
        batchId: null
      }
      if (
        findOverlaps([...same, candidate], dsh).some((p) => p.a === CANDIDATE || p.b === CANDIDATE)
      )
        hit.push(day)
    }
    return hit
  }, [
    doc.planBlocks,
    date,
    dateOk,
    startMin,
    planned,
    blockId,
    node,
    dsh,
    repeating,
    weeksOk,
    weekdays,
    weeksN
  ])
  const overlaps = overlapDays.length > 0

  const repeatError =
    repeating && !weeksOk
      ? t('repeat.weeksRange', { max: PLAN_MAX_WEEKS })
      : count === 0
        ? t('repeat.none')
        : count !== null && count > PLAN_MAX_REPEAT
          ? t('repeat.tooMany', { count, max: PLAN_MAX_REPEAT })
          : undefined

  const ready =
    node !== null && dateOk && planned !== null && repeatError === undefined && !busy && !readonly

  const save = async (): Promise<void> => {
    if (!ready || node === null || planned === null) return
    setBusy(true)
    const start = startMin
    let ok: boolean
    if (existing) {
      const reply = await dispatch(
        {
          t: 'plan.update',
          id: existing.id,
          ...(node !== existing.nodeId ? { nodeId: node } : {}),
          ...(date !== existing.day ? { day: date } : {}),
          ...(start !== existing.startMin ? { startMin: start } : {}),
          ...(planned !== existing.plannedMin ? { plannedMin: planned } : {}),
          ...(note !== existing.note ? { note } : {})
        },
        { undoMessage: t('toast.saved') }
      )
      ok = reply.ok
    } else if (repeating && count !== null) {
      const reply = await dispatch(
        {
          t: 'plan.createRepeated',
          nodeId: node,
          fromDay: date,
          weekdays: [...weekdays].sort((a, b) => a - b),
          weeks: weeksN,
          startMin: start,
          plannedMin: planned,
          note
        },
        { undoMessage: t('toast.addedMany', { count }) }
      )
      ok = reply.ok
    } else {
      const reply = await dispatch(
        { t: 'plan.create', nodeId: node, day: date, startMin: start, plannedMin: planned, note },
        { undoMessage: t('toast.added') }
      )
      ok = reply.ok
    }
    setBusy(false)
    if (ok) onClose()
  }

  const toggle = (d: Weekday): void =>
    setWeekdays((cur) => {
      const next = new Set(cur)
      if (next.has(d)) next.delete(d)
      else next.add(d)
      return next
    })

  return (
    <Dialog
      open
      onClose={onClose}
      title={t(existing ? 'editor.titleEdit' : 'editor.titleAdd')}
      testId="plan-editor"
      footer={
        <>
          <Button onClick={onClose}>{t('common:action.cancel')}</Button>
          <Button
            variant="primary"
            data-testid="plan-editor-save"
            disabled={!ready}
            onClick={() => void save()}
          >
            {t('common:action.save')}
          </Button>
        </>
      }
    >
      <div className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto pr-1">
        <ComboBox
          label={t('editor.node')}
          placeholder={t('editor.nodePlaceholder')}
          options={options}
          value={node}
          onChange={setNode}
          testId="plan-node"
        />
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('editor.date')}
            type="date"
            value={date}
            onChange={setDate}
            testId="plan-date"
          />
          <Field
            label={t('editor.start')}
            type="time"
            value={time}
            onChange={setTime}
            testId="plan-start-time"
          />
        </div>
        <DurationField
          label={t('editor.planned')}
          value={planned}
          onChange={setPlanned}
          onCommit={() => void save()}
          minMin={1}
          maxMin={PLAN_MAX_MIN}
          testId="plan-planned"
        />
        <Field
          label={t('editor.note')}
          value={note}
          onChange={setNote}
          onCommit={() => void save()}
          maxLength={PLAN_NOTE_MAX}
          testId="plan-note"
        />
        {overlaps ? (
          <p role="status" data-testid="plan-overlap-warning" className="text-sm text-ink">
            {t('editor.overlap')}
          </p>
        ) : null}
        {existing ? null : (
          <fieldset className="flex flex-col gap-2" data-testid="plan-repeat">
            <legend className="text-sm font-medium">{t('repeat.heading')}</legend>
            <div
              className="pq-plan-weekdays flex flex-wrap gap-2"
              role="group"
              aria-label={t('repeat.weekdays')}
            >
              {WEEKDAYS.map((d) => (
                <Button
                  key={d}
                  size="sm"
                  variant={weekdays.has(d) ? 'primary' : 'secondary'}
                  aria-pressed={weekdays.has(d)}
                  aria-label={t(`weekdayLong.${d}`)}
                  data-testid={`plan-weekday-${d}`}
                  onClick={() => toggle(d)}
                >
                  {t(`weekday.${d}`)}
                </Button>
              ))}
            </div>
            {weekdays.size > 0 ? (
              <>
                <Field
                  label={t('repeat.weeks')}
                  type="number"
                  value={weeks}
                  onChange={setWeeks}
                  testId="plan-weeks"
                />
                {count !== null ? (
                  <p
                    data-testid="plan-repeat-count"
                    aria-live="polite"
                    className="text-sm text-ink-soft"
                  >
                    {t('repeat.count', { count })}
                  </p>
                ) : null}
                {repeatError ? (
                  <p role="alert" data-testid="plan-repeat-error" className="text-sm text-danger">
                    {repeatError}
                  </p>
                ) : null}
              </>
            ) : null}
          </fieldset>
        )}
      </div>
    </Dialog>
  )
}
