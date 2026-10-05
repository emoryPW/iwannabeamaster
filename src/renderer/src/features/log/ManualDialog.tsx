// Manual entry (add) and session edit: local wall time to epoch through `wallToEpoch` and an injected offset.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { hostTzOffsetMin, wallToEpoch } from '@core/time'
import { RULES, type Rules } from '@shared/constants'
import type { Command } from '@shared/contract'
import type { EpochMs, Id } from '@shared/types'
import type { LogRowView } from '@shared/views'
import { useCore, useDispatch, useDoc } from '@renderer/data'
import { Button, Dialog, DurationField, Field } from '@renderer/ui'
import { FormError, GoalPicker, useGoalOptions } from './EntryFields'
import { wallParts } from './wall'

export interface ManualDialogProps {
  open: boolean
  onClose: () => void
  /** Preselected goal (add mode). */
  nodeId?: Id
  /** The session being edited; absent for a new entry. */
  edit?: LogRowView
  rules?: Rules
  /** Minutes east of UTC at an instant; the host zone by default, injectable for tests. */
  offsetAt?: (at: EpochMs) => number
}

/** `null` when no progress-only warning applies; else the hours to show (0 = manual never counts). */
export function manualWarning(endedAt: EpochMs, now: EpochMs, rules: Rules): number | null {
  const w = rules.credit.manualWindowH
  if (w === null) return null
  if (w <= 0) return 0
  return endedAt < now - w * 3_600_000 ? w : null
}

function Form({
  onClose,
  nodeId,
  edit,
  rules = RULES,
  offsetAt = hostTzOffsetMin
}: Omit<ManualDialogProps, 'open'>): React.JSX.Element {
  const { t } = useTranslation(['log', 'errors', 'common'])
  const core = useCore()
  const dispatch = useDispatch()
  const options = useGoalOptions()
  const doc = useDoc()
  const now = core.ctx.now()
  const initial = edit
    ? wallParts(edit.startedAt, offsetAt(edit.startedAt))
    : wallParts(now - 30 * 60_000, offsetAt(now))
  const [goal, setGoal] = useState<Id | null>(edit?.nodeId ?? nodeId ?? options[0]?.value ?? null)
  const [date, setDate] = useState(initial.date)
  const [time, setTime] = useState(initial.time)
  const [minutes, setMinutes] = useState<number | null>(edit ? edit.durationSec / 60 : 30)
  const [note, setNote] = useState(edit?.note ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Core re-stamps an edited start with the current zone, so a changed date or time is read in that zone;
  // an untouched one keeps the session's own instant.
  const hostAt = (at: EpochMs): number => core.ctx.tzOffsetMin(at)
  const startChanged = !!edit && (date !== initial.date || time !== initial.time)
  const startedAt =
    edit && !startChanged
      ? edit.startedAt
      : wallToEpoch(`${date}T${time}`, edit ? hostAt : offsetAt)
  const rezoned = startChanged && offsetAt(startedAt) !== hostAt(startedAt)
  const valid = goal !== null && minutes !== null && Number.isFinite(startedAt)
  const hours = !edit && valid ? manualWarning(startedAt + minutes * 60_000, now, rules) : null

  const save = async (): Promise<void> => {
    if (!valid || busy) return
    const session = edit ? doc.sessions.get(edit.id) : undefined
    let cmd: Command
    if (edit) {
      cmd = { t: 'session.update', id: edit.id, note }
      if (goal !== edit.nodeId) cmd.nodeId = goal
      if (Math.floor(startedAt / 60_000) !== Math.floor(edit.startedAt / 60_000)) {
        cmd.startedAt = startedAt
      }
      if (minutes * 60 !== (session?.durationSec ?? edit.durationSec)) {
        cmd.durationSec = Math.round(minutes * 60)
      }
    } else {
      cmd = {
        t: 'session.addManual',
        nodeId: goal,
        startedAt,
        durationSec: Math.round(minutes * 60),
        ...(note.trim() ? { note: note.trim() } : {})
      }
    }
    setBusy(true)
    const reply = await dispatch(cmd, {
      silent: true,
      undoMessage: t(edit ? 'log:manual.edited' : 'log:manual.added')
    })
    setBusy(false)
    if (reply.ok) onClose()
    else setError(t(`errors:errors.${reply.code}`, { ...reply.detail, defaultValue: reply.code }))
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t(edit ? 'log:manual.editTitle' : 'log:manual.title')}
      testId="manual-entry-dialog"
      footer={
        <>
          <Button onClick={onClose}>{t('log:manual.cancel')}</Button>
          <Button
            variant="primary"
            data-testid="manual-entry-save"
            disabled={!valid || busy}
            onClick={() => void save()}
          >
            {t('log:manual.save')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <GoalPicker
          label={t('log:manual.goal')}
          placeholder={t('log:manual.goalPlaceholder')}
          value={goal}
          onChange={(id) => {
            setGoal(id)
            setError(null)
          }}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('log:manual.date')}
            type="date"
            value={date}
            onChange={(v) => {
              setDate(v)
              setError(null)
            }}
            testId="manual-entry-date"
          />
          <Field
            label={t('log:manual.start')}
            type="time"
            value={time}
            onChange={(v) => {
              setTime(v)
              setError(null)
            }}
            testId="manual-entry-time"
          />
        </div>
        <DurationField
          label={t('log:manual.duration')}
          value={minutes}
          minMin={0}
          onChange={(m) => {
            setMinutes(m)
            setError(null)
          }}
          testId="manual-entry-duration"
        />
        <Field label={t('log:manual.note')} value={note} onChange={setNote} maxLength={500} />
        {rezoned ? (
          <p data-testid="manual-entry-zone-note" className="text-sm text-ink-soft">
            {t('log:manual.zoneNote')}
          </p>
        ) : null}
        {hours !== null ? (
          <p data-testid="manual-entry-warning" className="text-sm text-ink">
            {hours > 0 ? t('log:manual.warnOld', { count: hours }) : t('log:manual.warnTimerOnly')}
          </p>
        ) : null}
        <FormError message={error} />
      </div>
    </Dialog>
  )
}

export function ManualDialog({ open, ...rest }: ManualDialogProps): React.JSX.Element | null {
  return open ? <Form {...rest} /> : null
}
