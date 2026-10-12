// settings.update and meta.mark (PLAN 5.9).
import { PROMPT_AFTER_HOURS_MAX, PROMPT_AFTER_HOURS_MIN } from '@shared/constants'
import { err, ok } from '@shared/result'
import type { Handlers } from './handlers'

const isInt = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi

export const settingsHandlers: Pick<Handlers, 'settings.update' | 'meta.mark'> = {
  'settings.update': (c, h) => {
    const cur = h.state.settings
    if (c.dayStartHour !== undefined && !isInt(c.dayStartHour, 0, 6))
      return err('INVALID_INPUT', { field: 'dayStartHour' })
    if (c.dailyTargetMin !== undefined && !isInt(c.dailyTargetMin, 1, 1440))
      return err('INVALID_INPUT', { field: 'dailyTargetMin' })
    if (
      c.promptAfterHours !== undefined &&
      !isInt(c.promptAfterHours, PROMPT_AFTER_HOURS_MIN, PROMPT_AFTER_HOURS_MAX)
    )
      return err('INVALID_INPUT', { field: 'promptAfterHours' })
    const next = {
      ...cur,
      dayStartHour: c.dayStartHour ?? cur.dayStartHour,
      dailyTargetMin: c.dailyTargetMin ?? cur.dailyTargetMin,
      promptAfterHours: c.promptAfterHours ?? cur.promptAfterHours
    }
    if (
      next.dayStartHour === cur.dayStartHour &&
      next.dailyTargetMin === cur.dailyTargetMin &&
      next.promptAfterHours === cur.promptAfterHours
    )
      return ok({ patch: {} })
    return ok({
      patch: {
        settings: {
          ...next,
          updatedAt: Math.max(h.ctx.stamp(), cur.updatedAt + 1),
          updatedBy: h.ctx.deviceId
        }
      }
    })
  },
  'meta.mark': (c, h) => {
    if (
      c.key.length < 1 ||
      c.key.length > 100 ||
      c.key.startsWith('rankCelebrated:') ||
      c.key.startsWith('material:')
    )
      return err('INVALID_INPUT', { field: 'key' })
    if ((h.state.marks[c.key] ?? 0) > 0) return ok({ patch: {} })
    return ok({ patch: { marks: { [c.key]: Math.max(1, h.ctx.now()) } } })
  }
}
