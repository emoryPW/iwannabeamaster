// Skin context: a React context whose default value is the base (fallback) parts (SK 4.1).

import { createContext, useContext } from 'react'
import { DEFAULT_SKIN } from '@shared/skins'
import { baseParts } from './_fallback'
import type { SkinContextValue, SkinDefinition } from './types'

const emptyDefinition: SkinDefinition = {
  id: DEFAULT_SKIN,
  paletteVars: [],
  parts: {}
}

const defaultValue: SkinContextValue = {
  id: DEFAULT_SKIN,
  def: emptyDefinition,
  parts: baseParts,
  version: 0,
  cosmetics: null
}

export const SkinContext = createContext<SkinContextValue>(defaultValue)
SkinContext.displayName = 'SkinContext'

export const useSkin = (): SkinContextValue => useContext(SkinContext)
