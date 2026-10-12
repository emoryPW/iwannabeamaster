// SkinProvider (SK 4.1): the default skin is synchronous, another skin loads lazily and the
// previous skin's parts keep rendering until it is ready; a failed load falls back to pixel.

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_SKIN, resolveSkin, type Skin } from '@shared/skins'
import type { CosmeticsSelection } from '@shared/cosmetics'
import { baseParts } from './_fallback'
import { startSheen } from './_kit/sheen'
import { SkinContext } from './context'
import { defaultSkinDefinition as pixel, loadSkin } from './registry'
import type { SkinContextValue, SkinDefinition } from './types'

export interface SkinProviderProps {
  skin: Skin
  /** Effective look from the data side; null/undefined means legacy. */
  cosmetics?: CosmeticsSelection | null
  children: ReactNode
}

export function SkinProvider({
  skin,
  cosmetics = null,
  children
}: SkinProviderProps): React.JSX.Element {
  const target = resolveSkin(skin)
  const [loaded, setLoaded] = useState<{ def: SkinDefinition | null; sets: number }>({
    def: target === DEFAULT_SKIN ? pixel : null,
    sets: 0
  })
  const [bumps, setBumps] = useState(0)
  const { def, sets } = loaded

  useEffect(() => {
    let live = true
    const setDef = (d: SkinDefinition): void => setLoaded((l) => ({ def: d, sets: l.sets + 1 }))
    loadSkin(target)
      .then((d) => {
        if (live) setDef(d)
      })
      .catch(() => {
        if (live) setDef(pixel)
      })
    return () => {
      live = false
    }
  }, [target])

  // Flashy outlines: one shared scheduler marks a window with data-sheen (inert unless html[data-flashy]).
  useEffect(() => startSheen(), [])

  // version: bump on every data-skin or data-theme change (and on every new definition, above).
  useEffect(() => {
    const root = document.documentElement
    const mo = new MutationObserver(() => setBumps((n) => n + 1))
    mo.observe(root, { attributes: true, attributeFilter: ['data-skin', 'data-theme'] })
    return () => mo.disconnect()
  }, [])

  const value = useMemo<SkinContextValue | null>(
    () =>
      def && {
        id: def.id,
        def,
        parts: { ...baseParts, ...def.parts },
        version: bumps + sets + 1,
        cosmetics
      },
    [def, bumps, sets, cosmetics]
  )

  if (!value) return <div data-testid="core-loading" aria-busy="true" />
  return <SkinContext.Provider value={value}>{children}</SkinContext.Provider>
}
