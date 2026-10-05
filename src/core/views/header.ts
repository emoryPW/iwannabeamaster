// Header view: chain, Rest Token pips, at-risk hint (PLAN 2.4, 8.1).
import { RULES } from '@shared/constants'
import type { Ctx, DocState } from '@shared/types'
import type { HeaderView } from '@shared/views'
import { todayOf } from '../plan/commands'
import { creditedDays } from '../time/credit'
import { computeStreak } from '../time/streaks'
import type { ViewOpts } from './common'
import type { Id } from '@shared/types'

export function headerView(
  state: DocState,
  ctx: Ctx,
  opts: ViewOpts & { masteryId?: Id } = {}
): HeaderView {
  const rules = opts.rules ?? RULES
  const today = todayOf(state, ctx)
  const days = creditedDays(state, {
    dsh: state.settings.dayStartHour,
    nowMs: ctx.now(),
    ...(opts.masteryId !== undefined ? { masteryId: opts.masteryId } : {}),
    rules
  })
  const streak = computeStreak(days, today, rules)
  const todaySec = days.get(today)?.sec ?? 0
  const out: HeaderView = {
    chain: streak.current,
    best: streak.best,
    atRisk: streak.atRisk,
    practicedToday: todaySec >= rules.practiceDaySec,
    todaySec
  }
  if (rules.restTokens.enabled) {
    const cap = rules.restTokens.cap
    out.tokens = {
      count: streak.tokens,
      cap,
      pips: Array.from({ length: cap }, (_, i) => i < streak.tokens)
    }
  }
  return out
}
