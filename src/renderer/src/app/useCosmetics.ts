// The effective cosmetic look: the stored choice resolved against credits derived from the records.
// Data side only; skin parts receive the neutral CosmeticsSelection and never see credits.
import { useMemo } from 'react'
import { resolveCosmetics, selectFromPrefs, type CosmeticsSelection } from '@shared/cosmetics'
import { cosmeticsView } from '@core/views/cosmetics'
import { useDerived, useMirror } from '@renderer/data'

/** Locked accessories draw as none; the requested choice stays in the prefs untouched. */
export function useEffectiveCosmetics(): CosmeticsSelection {
  const prefs = useMirror((s) => s.prefs)
  const { credits } = useDerived('cosmetics', ({ state, ctx }) => cosmeticsView(state, ctx))
  return useMemo(() => resolveCosmetics(selectFromPrefs(prefs), credits), [prefs, credits])
}
