// Practice badges view: the grow-only count of every badge and its material tier.
import { RULES } from '@shared/constants'
import { BADGE_IDS, tierOf } from '@shared/materials'
import type { BadgesView } from '@shared/questViews'
import type { Ctx, DocState } from '@shared/types'
import { badgeCounts, materialMarkKey } from '../progress/materials'
import type { ViewOpts } from './common'

export function badgesView(state: DocState, ctx: Ctx, opts: ViewOpts = {}): BadgesView {
  const derived = badgeCounts(state, ctx.now(), opts.rules ?? RULES)
  return {
    badges: BADGE_IDS.map((id) => {
      const count = Math.max(derived[id], state.marks[materialMarkKey(id)] ?? 0)
      const t = tierOf(count)
      return {
        id,
        count,
        tier: t.index,
        material: t.material,
        next: t.nextAt,
        nextMaterial: t.next,
        remaining: t.remaining,
        progress: t.progress,
        over: t.over
      }
    })
  }
}
