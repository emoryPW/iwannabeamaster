import { useId } from 'react'
import { isComposing } from './ime'

export interface FieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  /** Runs on Enter, never while an IME is composing. */
  onCommit?: (value: string) => void
  hint?: string
  error?: string
  multiline?: boolean
  type?: 'text' | 'search' | 'date' | 'time' | 'number'
  placeholder?: string
  maxLength?: number
  disabled?: boolean
  testId?: string
}

export const FIELD_CLASS =
  'w-full rounded-lg border border-line-strong bg-paper px-3 py-2 text-ink placeholder:text-ink-soft aria-[invalid=true]:border-danger'

export function Field({
  label,
  value,
  onChange,
  onCommit,
  hint,
  error,
  multiline = false,
  type = 'text',
  placeholder,
  maxLength,
  disabled,
  testId
}: FieldProps): React.JSX.Element {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  const common = {
    id,
    value,
    placeholder,
    maxLength,
    disabled,
    'data-ui': 'field',
    'data-testid': testId,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    className: FIELD_CLASS
  }
  const commit = (e: React.KeyboardEvent): void => {
    if (e.key === 'Enter' && !isComposing(e)) onCommit?.(value)
  }
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {multiline ? (
        <textarea
          {...common}
          rows={3}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !isComposing(e)) onCommit?.(value)
          }}
        />
      ) : (
        <input
          {...common}
          type={type}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={commit}
        />
      )}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
