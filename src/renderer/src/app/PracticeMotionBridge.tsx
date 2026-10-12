// Host bridge for practice motion (skins-v4). Reads the timer view and the domain-event stream, which skin parts
// must never do, and writes html[data-practice-motion] through _kit/practiceMotion. Renders nothing.
// Mounted by the Shell frame, outside every skin part. Contract: docs/design/art-v4/IMPLEMENTATION-CONTRACT.md.
import { useEffect, useRef } from 'react'
import type { DomainEvent } from '@shared/contract'
import { useCore, useDomainEvents, usePrefs } from '@renderer/data'
import {
  createPracticeMotion,
  timerTransition,
  type PracticeMotion
} from '@renderer/skins/_kit/practiceMotion'

export function PracticeMotionBridge(): null {
  const core = useCore()
  const [prefs] = usePrefs()
  const motion = useRef<PracticeMotion | null>(null)

  useEffect(() => {
    const m = createPracticeMotion()
    motion.current = m
    // The first view is the baseline: a run already open at mount, or after a resync, plays nothing.
    let prev = core.mirror.getState().timer
    let epoch = core.mirror.getState().epoch
    const off = core.mirror.subscribe((s) => {
      if (s.epoch !== epoch) {
        epoch = s.epoch
        prev = s.timer
        return
      }
      if (s.timer === prev) return
      const kind = timerTransition(prev, s.timer)
      prev = s.timer
      if (kind) m.emit(kind)
    })
    return () => {
      off()
      m.dispose()
      motion.current = null
    }
  }, [core])

  useEffect(() => motion.current?.setQuiet(prefs.quiet), [prefs.quiet])

  useDomainEvents((events: DomainEvent[]) => {
    for (const e of events) if (e.t === 'SessionCommitted') motion.current?.emitSaved(e.sessionId)
  })
  return null
}
