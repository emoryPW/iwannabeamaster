// Week pins of the Quest board (scr/plan 2): pure.
import { addDays, weekdayOf } from '@core/plan'
import type { DayKey } from '@shared/types'
import type { PlanStatus, PlanView } from '@shared/views'

export interface WeekPin {
  day: DayKey
  /** ISO weekday, Monday = 1. */
  weekday: number
  dom: number
  shapes: { id: string; status: PlanStatus }[]
  isToday: boolean
}

/** Monday to Sunday of the week that contains `anchorDay`, with one shape per block. */
export function weekPins(plan: PlanView, anchorDay: DayKey): WeekPin[] {
  const monday = addDays(anchorDay, -(weekdayOf(anchorDay) - 1))
  const byDay = new Map(plan.days.map((d) => [d.day, d]))
  const pins: WeekPin[] = []
  for (let i = 0; i < 7; i++) {
    const day = addDays(monday, i)
    const d = byDay.get(day)
    pins.push({
      day,
      weekday: i + 1,
      dom: Number(day.slice(8, 10)),
      shapes: (d?.rows ?? []).map((r) => ({ id: r.id, status: r.status })),
      isToday: day === plan.today
    })
  }
  return pins
}
