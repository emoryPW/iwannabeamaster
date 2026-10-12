import { useId, useRef, useState } from 'react'
import { FIELD_CLASS } from '@renderer/ui/Field'
import { isComposing } from '@renderer/ui/ime'

export interface TitleInputProps {
  label: string
  value: string
  maxLength?: number
  inputRef?: React.Ref<HTMLInputElement>
  /** Runs with the trimmed text when it changed (Enter outside an IME composition, or blur). */
  onCommit: (value: string) => Promise<boolean> | void
  /** Runs after Enter or Escape so the caller can hand focus back to the tree. */
  onLeave?: () => void
}

/** A text field that renames on Enter or blur and never acts while an IME is composing; Escape reverts. */
export function TitleInput({
  label,
  value,
  maxLength,
  inputRef,
  onCommit,
  onLeave
}: TitleInputProps): React.JSX.Element {
  const id = useId()
  const [draft, setDraft] = useState(value)
  const [seen, setSeen] = useState(value)
  if (seen !== value) {
    setSeen(value)
    setDraft(value)
  }
  const sent = useRef<string | null>(null)
  const cancelled = useRef(false)
  const commit = async (): Promise<void> => {
    const next = draft.trim()
    if (next === value) {
      setDraft(value)
      return
    }
    if (sent.current === next) return
    sent.current = next
    const result = await onCommit(next)
    if (result === false) setDraft(value)
    sent.current = null
  }
  return (
    <div className="pq-edit-title flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        data-ui="field"
        data-testid="node-title"
        value={draft}
        maxLength={maxLength}
        autoComplete="off"
        className={FIELD_CLASS}
        onFocus={() => {
          cancelled.current = false
        }}
        onChange={(e) => {
          cancelled.current = false
          setDraft(e.target.value)
        }}
        onBlur={() => {
          if (cancelled.current) {
            cancelled.current = false
            return
          }
          void commit()
        }}
        onKeyDown={(e) => {
          if (isComposing(e)) return
          if (e.key === 'Enter') {
            e.preventDefault()
            void commit().then(() => onLeave?.())
          } else if (e.key === 'Escape') {
            cancelled.current = true
            setDraft(value)
            onLeave?.()
          }
        }}
      />
    </div>
  )
}
