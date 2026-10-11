import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { UNDO_MS } from '@shared/constants'

export interface ToastOptions {
  message: string
  tone?: 'info' | 'success' | 'error'
  /** Shows an Undo button that runs `onUndo` once and dismisses the toast. */
  undoLabel?: string
  onUndo?: () => void
  /** Default 5000 ms, UNDO_MS (6000 ms) with an Undo. */
  durationMs?: number
}

interface ToastItem extends ToastOptions {
  id: number
}

interface ToastApi {
  show: (options: ToastOptions) => number
  dismiss: (id: number) => void
}

const NOOP: ToastApi = { show: () => 0, dismiss: () => undefined }
const ToastContext = createContext<ToastApi>(NOOP)

export function useToast(): ToastApi {
  return useContext(ToastContext)
}

function ToastView({
  item,
  onDismiss
}: {
  item: ToastItem
  onDismiss: (id: number) => void
}): React.JSX.Element {
  const { t } = useTranslation('common')
  const ms = item.durationMs ?? (item.onUndo ? UNDO_MS : 5000)
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(item.id), ms)
    return () => clearTimeout(timer)
  }, [item.id, ms, onDismiss])
  return (
    <div
      data-testid="toast"
      data-ui="toast"
      data-tone={item.tone ?? 'info'}
      className="fade-in overlay-shadow flex items-center gap-3 rounded-lg border border-line bg-paper-raised px-4 py-3 text-ink"
    >
      <span className="flex-1">{item.message}</span>
      {item.onUndo ? (
        <button
          type="button"
          data-testid="toast-undo"
          className="font-semibold text-accent underline"
          onClick={() => {
            item.onUndo?.()
            onDismiss(item.id)
          }}
        >
          {item.undoLabel ?? t('action.undo')}
        </button>
      ) : null}
      <button
        type="button"
        aria-label={t('toast.dismiss')}
        data-ui="close"
        className="text-ink-soft"
        onClick={() => onDismiss(item.id)}
      >
        ×
      </button>
    </div>
  )
}

/** Provides `useToast()` and renders the toast region (polite live region, bottom right). */
export function ToastProvider({ children }: { children?: React.ReactNode }): React.JSX.Element {
  const { t } = useTranslation('common')
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)
  const dismiss = useCallback((id: number) => setItems((all) => all.filter((x) => x.id !== id)), [])
  const show = useCallback((options: ToastOptions) => {
    const id = nextId.current++
    setItems((all) => [...all.slice(-3), { ...options, id }])
    return id
  }, [])
  const api = useMemo(() => ({ show, dismiss }), [show, dismiss])
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        role="region"
        aria-label={t('toast.region')}
        aria-live="polite"
        data-testid="toast-region"
        data-ui="toast-region"
        className="pointer-events-none fixed right-4 bottom-4 z-[60] flex max-w-sm flex-col gap-2 [&>*]:pointer-events-auto"
      >
        {items.map((item) => (
          <ToastView key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}
