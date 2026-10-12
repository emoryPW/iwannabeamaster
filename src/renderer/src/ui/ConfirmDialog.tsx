import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { isComposing, normalizeNumeric } from './ime'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  message?: React.ReactNode
  /** When set, the player must type this word (compared after NFKC and trimming) to enable Confirm. */
  confirmWord?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmWord,
  confirmLabel,
  cancelLabel,
  danger = false,
  onConfirm,
  onCancel
}: ConfirmDialogProps): React.JSX.Element | null {
  const { t } = useTranslation('common')
  const [typed, setTyped] = useState('')
  const inputId = useId()
  const matches =
    confirmWord === undefined ||
    normalizeNumeric(typed).toLowerCase() === normalizeNumeric(confirmWord).toLowerCase()

  const close = (): void => {
    setTyped('')
    onCancel()
  }
  const confirm = (): void => {
    if (!matches) return
    setTyped('')
    onConfirm()
  }

  return (
    <Dialog
      size="sm"
      open={open}
      onClose={close}
      title={title}
      testId="confirm-dialog"
      footer={
        <>
          <Button onClick={close} data-testid="confirm-cancel">
            {cancelLabel ?? t('action.cancel')}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            disabled={!matches}
            onClick={confirm}
            data-testid="confirm-ok"
          >
            {confirmLabel ?? t('action.confirm')}
          </Button>
        </>
      }
    >
      {message ? <p className="mb-3 text-ink-soft">{message}</p> : null}
      {confirmWord !== undefined ? (
        <div>
          <label htmlFor={inputId} className="mb-1 block text-sm">
            {t('dialog.typeToConfirm', { word: confirmWord })}
          </label>
          <input
            id={inputId}
            data-testid="confirm-input"
            data-autofocus
            value={typed}
            autoComplete="off"
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !isComposing(e)) {
                e.preventDefault()
                confirm()
              }
            }}
            className="w-full rounded-lg border border-line-strong bg-paper px-3 py-2"
          />
        </div>
      ) : null}
    </Dialog>
  )
}
