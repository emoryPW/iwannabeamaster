import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { isComposing } from './ime'

export interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  children?: React.ReactNode
  footer?: React.ReactNode
  /** Test id of the dialog element. */
  testId?: string
  /** Width class of the pixel frame (default md). */
  size?: 'sm' | 'md' | 'lg'
  /** `flat` drops the raised window frame in the pixel skin (a form that already has its own panels). */
  variant?: 'default' | 'flat'
}

const SIZE_CLASS = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-2xl' } as const

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)]
}

/** Modal dialog: focus moves in, Tab wraps inside, Esc closes (never while composing), focus returns. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  testId,
  size = 'md',
  variant = 'default'
}: DialogProps): React.JSX.Element | null {
  const { t } = useTranslation('common')
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const node = ref.current
    if (node) {
      const marked = node.querySelector<HTMLElement>('[data-autofocus]')
      ;(marked ?? focusables(node)[0] ?? node).focus()
    }
    return () => previous?.focus()
  }, [open])

  if (!open) return null

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'Escape') {
      if (isComposing(e)) return
      e.stopPropagation()
      onCloseRef.current()
      return
    }
    if (e.key !== 'Tab' || !ref.current) return
    const items = focusables(ref.current)
    if (items.length === 0) {
      e.preventDefault()
      return
    }
    const first = items[0]
    const last = items[items.length - 1]
    const active = document.activeElement
    if (e.shiftKey && (active === first || active === ref.current)) {
      e.preventDefault()
      last?.focus()
    } else if (!e.shiftKey && active === last) {
      e.preventDefault()
      first?.focus()
    }
  }

  return createPortal(
    <div
      data-ui="scrim"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'var(--scrim)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid={testId}
        data-ui="dialog"
        data-size={size}
        data-variant={variant}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={`fade-in overlay-shadow pq-dialog flex max-h-[calc(100%-2rem)] w-full flex-col rounded-xl border border-line bg-paper-raised p-5 text-ink ${SIZE_CLASS[size]}`}
      >
        <div
          data-ui="dialog-title"
          className="mb-3 flex shrink-0 items-start justify-between gap-3"
        >
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            aria-label={t('dialog.close')}
            data-ui="close"
            onClick={onClose}
            className="rounded p-1 text-ink-soft hover:bg-paper-sunken"
          >
            ×
          </button>
        </div>
        <div data-ui="dialog-body" className="min-h-0 flex-1 overflow-y-auto">
          {children}
        </div>
        {footer ? (
          <div data-ui="dialog-footer" className="mt-4 flex shrink-0 justify-end gap-2">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  )
}
