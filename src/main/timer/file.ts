// timer.json read/parse (device-local, never synced).
import { z } from 'zod'
import type { TimerFile } from '@core/timer'

const base = { runId: z.string(), nodeId: z.string(), mode: z.enum(['stopwatch', 'countdown']) }
const target = z.number().nullable()
const timerFile = z.discriminatedUnion('kind', [
  z.object({ v: z.literal(1), kind: z.literal('idle') }),
  z.object({
    v: z.literal(1),
    kind: z.literal('running'),
    ...base,
    segmentId: z.string(),
    targetSec: target,
    startedAt: z.number().finite(),
    elapsedMs: z.number().finite().nonnegative(),
    lastHeartbeatAt: z.number().finite(),
    tzOffsetMin: z.number().finite()
  }),
  z.object({
    v: z.literal(1),
    kind: z.literal('paused'),
    ...base,
    targetSec: target,
    pausedAt: z.number().finite(),
    reason: z.enum(['user', 'sleep', 'gap'])
  })
])

/** The parsed file, or null when the bytes are not a valid timer.json. */
export function parseTimerFile(bytes: Uint8Array): TimerFile | null {
  try {
    const r = timerFile.safeParse(JSON.parse(new TextDecoder().decode(bytes)))
    return r.success ? r.data : null
  } catch {
    return null
  }
}
