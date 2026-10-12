// Delete dialog (PLAN 2.2): Reassign is the default and keeps every hour; Delete with hours needs the typed title.
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Id } from '@shared/types'
import type { TreeRowView } from '@shared/views'
import { useDispatch } from '@renderer/data'
import { Button } from '@renderer/ui/Button'
import { Dialog } from '@renderer/ui/Dialog'
import { FIELD_CLASS } from '@renderer/ui/Field'
import { isComposing } from '@renderer/ui/ime'
import { useFmt } from './format'

export interface DeleteNodeDialogProps {
  row: TreeRowView
  parentTitle: string | null
  onClose: () => void
  /** Runs after a successful delete with the id of the node that was removed. */
  onDeleted: (id: Id) => void
}

export function DeleteNodeDialog({
  row,
  parentTitle,
  onClose,
  onDeleted
}: DeleteNodeDialogProps): React.JSX.Element {
  const { t } = useTranslation('mastery')
  const fmt = useFmt()
  const dispatch = useDispatch()
  const group = useId()
  const inputId = useId()
  const isRoot = row.parentId === null
  const [mode, setMode] = useState<'reassign' | 'cascade'>(isRoot ? 'cascade' : 'reassign')
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const ok = mode === 'reassign' || typed.trim() === row.title.trim()

  const confirm = async (): Promise<void> => {
    if (!ok || busy) return
    setBusy(true)
    const reply = await dispatch(
      mode === 'reassign'
        ? { t: 'node.delete', id: row.id, mode }
        : { t: 'node.delete', id: row.id, mode, confirmTitle: typed.trim() },
      { undoMessage: t('delete.done', { title: row.title }) }
    )
    setBusy(false)
    if (reply.ok) onDeleted(row.id)
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('delete.title', { title: row.title })}
      testId="delete-dialog"
      footer={
        <>
          <Button onClick={onClose} data-testid="delete-cancel">
            {t('delete.cancel')}
          </Button>
          <Button
            variant="danger"
            disabled={!ok || busy}
            onClick={() => void confirm()}
            data-testid="delete-confirm"
          >
            {t('delete.confirm')}
          </Button>
        </>
      }
    >
      <div className="pq-delete flex flex-col gap-3">
        <p className="text-ink-soft">
          {t(row.hasChildren ? 'delete.summaryTree' : 'delete.summaryLeaf', {
            hours: fmt.hours(row.rolledSec)
          })}
        </p>
        {isRoot ? (
          <p>{t('delete.rootNote')}</p>
        ) : (
          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">{t('delete.mode')}</legend>
            <label className="flex items-start gap-2">
              <input
                type="radio"
                className="pq-radio"
                name={group}
                data-testid="delete-mode-reassign"
                checked={mode === 'reassign'}
                onChange={() => setMode('reassign')}
              />
              <span>
                {t('delete.reassign', { parent: parentTitle ?? '' })}
                <span className="block text-sm text-ink-soft">{t('delete.reassignHint')}</span>
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input
                type="radio"
                className="pq-radio"
                name={group}
                data-testid="delete-mode-cascade"
                checked={mode === 'cascade'}
                onChange={() => setMode('cascade')}
              />
              <span>
                {t('delete.cascade')}
                <span className="block text-sm text-ink-soft">{t('delete.cascadeHint')}</span>
              </span>
            </label>
          </fieldset>
        )}
        {mode === 'cascade' ? (
          <div>
            <label htmlFor={inputId} className="mb-1 block text-sm">
              {t('delete.typeTitle', { title: row.title })}
            </label>
            <input
              id={inputId}
              data-testid="delete-confirm-input"
              data-autofocus
              value={typed}
              autoComplete="off"
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isComposing(e)) {
                  e.preventDefault()
                  void confirm()
                }
              }}
              data-ui="field"
              className={FIELD_CLASS}
            />
          </div>
        ) : null}
      </div>
    </Dialog>
  )
}
