// Dev and demo only (never in a release build; the caller folds it away with `__RELEASE__`): `#/achievements?demo=1
// &celebrate=material:<badge>:<n>` pushes one synthetic `materialUp` change into the memory transport after the page
// mounted, so the promotion beat can be shot. The version jumps ahead on purpose: the core announces the events
// of a gap and then resyncs, so the demo world stays consistent.
import type { Core } from '@renderer/data'
import type { BadgeId } from '@shared/materials'

interface Emitter {
  emit: (ev: 'core:change', payload: unknown) => void
}

function hasEmit(t: unknown): t is Emitter {
  return typeof t === 'object' && t !== null && typeof (t as Emitter).emit === 'function'
}

/** Parses `material:<badge>:<n>` (n is the material index 0..10); null for anything else. */
export function parseCelebrate(spec: string | undefined): { badge: BadgeId; to: number } | null {
  const m = /^material:([a-z-]+):(\d{1,2})$/.exec(spec ?? '')
  return m ? { badge: m[1] as BadgeId, to: Number(m[2]) } : null
}

/** Emits the change once; returns false when the transport is not a memory transport. */
export function fireCelebrate(core: Core, spec: string | undefined): boolean {
  const req = parseCelebrate(spec)
  const transport: unknown = core.transport
  if (!req || !hasEmit(transport)) return false
  transport.emit('core:change', {
    version: core.mirror.getState().version + 1000,
    patch: {},
    events: [
      { t: 'materialUp', badge: req.badge, from: Math.max(0, req.to - 1), to: req.to, count: 1 }
    ]
  })
  return true
}
