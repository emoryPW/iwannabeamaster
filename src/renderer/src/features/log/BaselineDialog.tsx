// Prior experience: a baseline session that raises rank only.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Id } from '@shared/types'
import type { LogRowView } from '@shared/views'
import { useDispatch } from '@renderer/data'
import { Button, Dialog, DurationField, Field } from '@renderer/ui'
import { FormError, GoalPicker, useGoalOptions } from './EntryFields'

export interface BaselineDialogProps {
  open: boolean
  onClose: () => void
  nodeId?: Id
  /** The baseline session being edited. */
  edit?: LogRowView
}

function Form({ onClose, nodeId, edit }: Omit<BaselineDialogProps, 'open'>): React.JSX.Element {
  const { t } = useTranslation(['log', 'errors'])
  const dispatch = useDispatch()
  const options = useGoalOptions()
  const [goal, setGoal] = useState<Id | null>(edit?.nodeId ?? nodeId ?? options[0]?.value ?? null)
  const [minutes, setMinutes] = useState<number | null>(edit ? edit.durationSec / 60 : null)
  const [note, setNote] = useState(edit?.note ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const valid = goal !== null && minutes !== null

  const save = async (): Promise<void> => {
    if (!valid || busy) return
    setBusy(true)
    const durationSec = Math.round(minutes * 60)
    const reply = await dispatch(
      edit
        ? {
            t: 'session.update',
            id: edit.id,
            note,
            ...(goal !== edit.nodeId ? { nodeId: goal } : {}),
            ...(durationSec !== edit.durationSec ? { durationSec } : {})
          }
        : {
            t: 'session.addBaseline',
            nodeId: goal,
            durationSec,
            ...(note.trim() ? { note: note.trim() } : {})
          },
      { silent: true, undoMessage: t(edit ? 'log:baseline.edited' : 'log:baseline.added') }
    )
    setBusy(false)
    if (reply.ok) onClose()
    else setError(t(`errors:errors.${reply.code}`, { ...reply.detail, defaultValue: reply.code }))
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t(edit ? 'log:baseline.editTitle' : 'log:baseline.title')}
      testId="baseline-dialog"
      footer={
        <>
          <Button onClick={onClose}>{t('log:baseline.cancel')}</Button>
          <Button
            variant="primary"
            data-testid="baseline-save"
            disabled={!valid || busy}
            onClick={() => void save()}
          >
            {t('log:baseline.save')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p data-testid="baseline-caption" className="text-sm text-ink-soft">
          {t('log:baseline.caption')}
        </p>
        <GoalPicker
          label={t('log:baseline.goal')}
          value={goal}
          onChange={(id) => {
            setGoal(id)
            setError(null)
          }}
        />
        <DurationField
          label={t('log:baseline.duration')}
          value={minutes}
          parentTargetMin={600}
          minMin={0}
          onChange={(m) => {
            setMinutes(m)
            setError(null)
          }}
          testId="baseline-duration"
        />
        <Field label={t('log:baseline.note')} value={note} onChange={setNote} maxLength={500} />
        <FormError message={error} />
      </div>
    </Dialog>
  )
}

export function BaselineDialog({ open, ...rest }: BaselineDialogProps): React.JSX.Element | null {
  return open ? <Form {...rest} /> : null
}
