// Practice motion (skins-v4): one short, event-driven attribute on <html> that the four non-Pixel skins animate in CSS.
// Pure DOM: no react, no data layer, no IPC, no requestAnimationFrame, no idle loop. The host bridge
// (app/PracticeMotionBridge.tsx) decides WHEN an event happened; this module decides whether it may be SHOWN and
// holds the attributes for a fixed time. Skins only style the attributes; this file knows nothing about any skin.
//   html[data-practice-motion='start|pause|resume|saved']  + html[data-practice-motion-token='<n>']
import type { TimerView } from '@shared/contract'
import { reduced } from './sheen'

export type PracticeMotionKind = 'start' | 'pause' | 'resume' | 'saved'

/** The skins that animate practice events. Pixel and the un-skinned frame never set the attributes. */
export const MOTION_SKINS: ReadonlySet<string> = new Set([
  'ukiyoe',
  'danqing',
  'tabletop',
  'card-album'
])

/** How long each attribute stays on <html> (120-350 ms; CSS animations must fit inside it). */
export const MOTION_HOLD_MS: Readonly<Record<PracticeMotionKind, number>> = {
  start: 350,
  pause: 240,
  resume: 240,
  saved: 350
}

export const MOTION_ATTR = 'data-practice-motion'
export const MOTION_TOKEN_ATTR = 'data-practice-motion-token'
/** Saved session ids remembered for de-duplication (oldest dropped first). */
export const SAVED_MEMORY = 256

let sequence = 0

/**
 * What a timer view change means for the player, or null. Ticks (elapsedSec), prompts and a run ending
 * (saving is announced by the SessionCommitted event, not by the timer) are not events.
 * A pause the player did not make (sleep, a time gap) is not an event either; resuming from it is.
 */
export function timerTransition(prev: TimerView, next: TimerView): PracticeMotionKind | null {
  if (next.kind === 'idle') return null
  if (next.kind === 'running') {
    if (prev.kind === 'idle') return 'start'
    if (prev.runId !== next.runId) return 'start'
    return prev.kind === 'paused' ? 'resume' : null
  }
  // next is paused
  if (prev.kind === 'running' && prev.runId === next.runId)
    return next.pausedReason === undefined || next.pausedReason === 'user' ? 'pause' : null
  return null
}

export interface PracticeMotion {
  /** Shows one event now, or silently drops it when a gate is closed. Returns the token set, or null when dropped. */
  emit(kind: PracticeMotionKind): number | null
  /** A saved session; a session id already shown (or seen) never plays twice. */
  emitSaved(sessionId: string): number | null
  /** Remember a session id without showing it (history seen at mount or after a resync). */
  seeSaved(sessionId: string): void
  /** Quiet mode (a preference, not a DOM attribute): while on, nothing is shown. */
  setQuiet(quiet: boolean): void
  /** Removes the attributes, the timer and every listener. */
  dispose(): void
}

export interface PracticeMotionOptions {
  root?: HTMLElement
}

export function createPracticeMotion(opts: PracticeMotionOptions = {}): PracticeMotion {
  const root = opts.root ?? document.documentElement
  const doc = root.ownerDocument
  let quiet = false
  let timer: ReturnType<typeof setTimeout> | null = null
  const seen = new Set<string>()

  const clear = (): void => {
    if (timer !== null) clearTimeout(timer)
    timer = null
    root.removeAttribute(MOTION_ATTR)
    root.removeAttribute(MOTION_TOKEN_ATTR)
  }

  const open = (): boolean =>
    !quiet &&
    MOTION_SKINS.has(root.dataset.skin ?? '') &&
    !doc.hidden &&
    !root.hasAttribute('data-hidden') &&
    !reduced(root)

  // A gate that closes while an event is showing ends it at once.
  const guard = (): void => {
    if (!open()) clear()
  }
  const mo = new MutationObserver(guard)
  mo.observe(root, {
    attributes: true,
    attributeFilter: ['data-skin', 'data-hidden', 'data-reduce-motion']
  })
  doc.addEventListener('visibilitychange', guard)
  const mql =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null
  mql?.addEventListener?.('change', guard)

  const emit = (kind: PracticeMotionKind): number | null => {
    if (!open()) return null
    const restart = root.hasAttribute(MOTION_ATTR)
    clear()
    // A second event while one shows restarts the CSS animation: remove, force a style flush, set.
    if (restart) void root.offsetWidth
    const token = ++sequence
    root.setAttribute(MOTION_ATTR, kind)
    root.setAttribute(MOTION_TOKEN_ATTR, String(token))
    timer = setTimeout(clear, MOTION_HOLD_MS[kind])
    return token
  }

  const seeSaved = (id: string): void => {
    seen.delete(id)
    seen.add(id)
    while (seen.size > SAVED_MEMORY) seen.delete(seen.values().next().value as string)
  }

  return {
    emit,
    emitSaved(id) {
      if (seen.has(id)) return null
      seeSaved(id)
      return emit('saved')
    },
    seeSaved,
    setQuiet(q) {
      quiet = q
      guard()
    },
    dispose() {
      mo.disconnect()
      doc.removeEventListener('visibilitychange', guard)
      mql?.removeEventListener?.('change', guard)
      clear()
    }
  }
}
