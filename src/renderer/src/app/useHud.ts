// HUD data of the shell (D7, D19): derived once per document, not on timer ticks.
import type { HudView } from '@shared/questViews'
import { hudView } from '@core/views/questHud'
import { pickHeroMastery } from '@core/views/quest'
import { useDerived, usePrefs, useTimerView } from '@renderer/data'
import { useRoute } from './router'

export function useHud(): HudView {
  const route = useRoute()
  const timer = useTimerView()
  const [prefs] = usePrefs()
  const routeMasteryId = route.name === 'mastery' ? (route.params.id ?? null) : null
  const timerNodeId = timer.kind === 'idle' ? null : timer.nodeId
  const lastNodeId = prefs.lastNodeId
  return useDerived(
    'hud',
    ({ state, ctx }) => {
      const heroId = pickHeroMastery(state, { routeMasteryId, timerNodeId, lastNodeId })
      return hudView(state, ctx, { heroId })
    },
    { deps: [routeMasteryId, timerNodeId, lastNodeId] }
  )
}
