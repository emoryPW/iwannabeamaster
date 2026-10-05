// IME safety (PLAN 8.3): Enter and Escape must not act while an input method is composing.
import { useCallback } from 'react'

interface KeyLike {
  isComposing?: boolean
  keyCode?: number
  nativeEvent?: { isComposing?: boolean; keyCode?: number }
}

/** True while an IME is composing: `isComposing`, or the legacy keyCode 229. */
export function isComposing(e: KeyLike): boolean {
  return (
    e.isComposing === true ||
    e.nativeEvent?.isComposing === true ||
    e.keyCode === 229 ||
    e.nativeEvent?.keyCode === 229
  )
}

/** Numeric text typed with a Chinese or Japanese IME: full-width digits and signs to ASCII (NFKC), trimmed. */
export function normalizeNumeric(text: string): string {
  return text.normalize('NFKC').trim()
}

export interface ImeSafeKeys {
  onEnter?: (e: React.KeyboardEvent) => void
  onEscape?: (e: React.KeyboardEvent) => void
}

/** A keydown handler that runs `onEnter` / `onEscape` only when the event is not part of a composition. */
export function useImeSafeKeys({
  onEnter,
  onEscape
}: ImeSafeKeys): (e: React.KeyboardEvent) => void {
  return useCallback(
    (e: React.KeyboardEvent) => {
      if (isComposing(e)) return
      if (e.key === 'Enter') onEnter?.(e)
      else if (e.key === 'Escape') onEscape?.(e)
    },
    [onEnter, onEscape]
  )
}
